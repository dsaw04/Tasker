import { isDeepStrictEqual } from "util";
import ClosedEvent from "../models/closedEventModel.js";
import GoogleConnection from "../models/googleConnectionModel.js";
import Task from "../models/taskModel.js";
import { closeTask } from "../utils/pastTaskUtils.js";
import { eventsPath } from "./calendarApi.js";
import { toNotes } from "./eventNotes.js";
import { getStartOfDay } from "./timeZone.js";

const DUPLICATE_KEY = 11000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** How far ahead events become tasks. */
const DAYS_AHEAD = 42;
/** How far from now changes to events that are tasks already are noticed. */
const MAX_DAYS_BACK = 30;
const MAX_DAYS_AHEAD = 365;
/** How long an invite that was declined in Tasker stays there, to undo it. */
const UNDO_MS = 10 * MINUTE_MS;

const isGone = ({ status }) => status === 404 || status === 410;

const getReply = ({ attendees }) =>
  attendees?.find(({ self }) => self)?.responseStatus ?? null;

const isDeclined = (event) => getReply(event) === "declined";

const isUndoable = (task) =>
  task?.googleEvent.declinedAt > new Date(Date.now() - UNDO_MS);

//An event for all day is due in the last minute of its last day.
const getDeadline = ({ end }, timeZone) =>
  end.dateTime
    ? new Date(end.dateTime)
    : new Date(getStartOfDay(end.date, timeZone).getTime() - MINUTE_MS);

const toTaskFields = ({ event, calendar, timeZone }) => {
  const { organizer } = event;
  const isInvite = Boolean(organizer && !organizer.self);
  return {
    description: event.summary?.trim() || "(No title)",
    notes: toNotes(event.description),
    date: getDeadline(event, timeZone),
    googleEvent: {
      id: event.id,
      calendarId: calendar.id,
      link: event.htmlLink,
      startsAt: event.start.dateTime ? new Date(event.start.dateTime) : null,
      organizer: isInvite
        ? organizer.displayName || organizer.email || null
        : null,
      // Others can share a calendar, but their invites are not the user's.
      reply: isInvite && calendar.isOwn ? getReply(event) : null,
      declinedAt: null,
    },
  };
};

const updateTask = async (task, item) => {
  const { googleEvent, ...fields } = toTaskFields(item);
  if (googleEvent.reply === "declined") {
    googleEvent.declinedAt = task.googleEvent.declinedAt;
  }
  const isMoved = fields.date.getTime() !== task.date.getTime();
  if (
    !isMoved &&
    fields.description === task.description &&
    fields.notes === task.notes &&
    isDeepStrictEqual(googleEvent, task.googleEvent.toObject())
  ) {
    return;
  }
  await Task.updateOne(
    { _id: task._id },
    {
      ...fields,
      googleEvent,
      // Not left to the overdue check, which would reset the streak.
      ...(isMoved && { isOverdue: fields.date < new Date() }),
    }
  );
};

//Without its event, as restoring it then gives a normal task.
const closeDeleted = async ({ _id }) => {
  const task = await Task.findOne({ _id });
  if (!task) return;
  task.googleEvent = null;
  await closeTask(task, "deleted");
};

const getRange = (tasks, now) => {
  const times = [
    now,
    now + DAYS_AHEAD * DAY_MS,
    ...tasks.map(({ date }) => date.getTime()),
  ];
  return {
    from: Math.max(Math.min(...times) - DAY_MS, now - MAX_DAYS_BACK * DAY_MS),
    to: Math.min(Math.max(...times) + DAY_MS, now + MAX_DAYS_AHEAD * DAY_MS),
  };
};

/**
 * Looks up which calendars there are. Those that are new start out as they are
 * in Google, except for public holidays and the like: those start out hidden.
 */
const readCalendars = async (api, connection) => {
  const { items } = await api.list("/users/me/calendarList", {
    minAccessRole: "reader",
  });
  const choices = new Map(
    connection.calendars.map(({ id, isShown }) => [id, isShown])
  );
  const calendars = items
    .map(({ id, summary, summaryOverride, accessRole, selected, primary }) => {
      const canChange = ["owner", "writer"].includes(accessRole);
      return {
        id,
        name: summaryOverride || summary || id,
        isOwn: accessRole === "owner",
        isPrimary: Boolean(primary),
        canChange,
        isShown:
          choices.get(id) ?? (canChange && Boolean(selected || primary)),
      };
    })
    .sort(
      (a, b) =>
        b.isPrimary - a.isPrimary ||
        b.canChange - a.canChange ||
        a.name.localeCompare(b.name)
    );
  await GoogleConnection.updateOne({ _id: connection._id }, { calendars });
  return calendars.filter(({ isShown }) => isShown);
};

//Reads the events of a calendar, or returns null if it's gone.
const readEvents = async (api, calendar, allTasks, now) => {
  const tasks = allTasks.filter(
    ({ googleEvent }) => googleEvent.calendarId === calendar.id
  );
  const range = getRange(tasks, now);
  try {
    const { items: events, timeZone = "UTC" } = await api.list(
      eventsPath(calendar.id),
      {
        // Each occurrence of a repeating event on its own.
        singleEvents: true,
        timeMin: new Date(range.from).toISOString(),
        timeMax: new Date(range.to).toISOString(),
        maxResults: 2500,
      }
    );
    return { calendar, tasks, range, events, timeZone };
  } catch (error) {
    if (!isGone(error)) throw error;
    return null;
  }
};

const canBecomeTask = ({ event, calendar, timeZone }, now) => {
  // Focus time and such are no tasks. Birthdays are in the main calendar as
  // well, but only wanted from the one that is just for them.
  const type = event.eventType ?? "default";
  const isBirthday = type === "birthday" && !calendar.isPrimary;
  if (type !== "default" && !isBirthday) return false;
  // Earlier versions of Tasker added its tasks to Google as events.
  if (event.extendedProperties?.private?.taskerId) return false;
  const start = Date.parse(event.start.dateTime ?? event.start.date);
  return (
    getDeadline(event, timeZone) > now && start < now + DAYS_AHEAD * DAY_MS
  );
};

//Events that weren't in the list were deleted, or moved out of its range.
const checkMissing = async (
  api,
  { calendar, tasks, range, timeZone },
  found
) => {
  for (const task of tasks) {
    const eventId = task.googleEvent.id;
    const time = task.date.getTime();
    if (found.has(eventId) || time <= range.from || time >= range.to) continue;

    let event = null;
    try {
      event = await api.get(eventsPath(calendar.id, eventId));
    } catch (error) {
      if (!isGone(error)) throw error;
    }
    if (!event || event.status === "cancelled" || isDeclined(event)) {
      await closeDeleted(task);
    } else {
      await updateTask(task, { event, calendar, timeZone });
    }
  }
};

/**
 * Makes the tasks match the events in Google: new events become tasks, and
 * tasks follow the events that were changed or deleted. Changes nothing there.
 */
export const pullEvents = async (api, connection) => {
  const now = Date.now();
  const userId = connection.user;
  const shown = await readCalendars(api, connection);
  await Task.deleteMany({
    user: userId,
    googleEvent: { $ne: null },
    "googleEvent.calendarId": { $nin: shown.map(({ id }) => id) },
  });

  const tasks = await Task.find({ user: userId, googleEvent: { $ne: null } });
  const tasksById = new Map(tasks.map((task) => [task.googleEvent.id, task]));
  const sources = (
    await Promise.all(
      shown.map((calendar) => readEvents(api, calendar, tasks, now))
    )
  ).filter(Boolean);

  // An event can be in several calendars, but is one task.
  const found = new Map();
  for (const { calendar, events, timeZone } of sources) {
    for (const event of events) {
      const task = tasksById.get(event.id);
      if (event.status === "cancelled") continue;
      if (isDeclined(event) && !isUndoable(task)) continue;
      const isTasksCalendar = task?.googleEvent.calendarId === calendar.id;
      if (!found.has(event.id) || isTasksCalendar) {
        found.set(event.id, { event, calendar, timeZone });
      }
    }
  }

  const closedEvents = await ClosedEvent.find({
    user: userId,
    eventId: { $in: [...found.keys()] },
  });
  const closedIds = new Set(closedEvents.map(({ eventId }) => eventId));

  for (const [eventId, item] of found) {
    try {
      const task = tasksById.get(eventId);
      if (task) {
        await updateTask(task, item);
      } else if (!closedIds.has(eventId) && canBecomeTask(item, now)) {
        await Task.create({ ...toTaskFields(item), user: userId });
      }
    } catch (error) {
      // The same task exists already at that time.
      if (error.code !== DUPLICATE_KEY) throw error;
    }
  }
  for (const source of sources) await checkMissing(api, source, found);
};
