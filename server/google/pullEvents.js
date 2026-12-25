import ClosedEvent from "../models/closedEventModel.js";
import Task from "../models/taskModel.js";
import { closeTask } from "../utils/pastTaskUtils.js";
import { eventsPath } from "./calendarApi.js";
import { getStartOfDay } from "./timeZone.js";

const DUPLICATE_KEY = 11000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** How far ahead events become tasks. */
const DAYS_AHEAD = 42;
/** How far from now changes to events that are tasks already are noticed. */
const MAX_DAYS_BACK = 30;
const MAX_DAYS_AHEAD = 365;

const isGone = ({ status }) => status === 404 || status === 410;

const isDeclined = ({ attendees }) =>
  attendees?.some(
    ({ self, responseStatus }) => self && responseStatus === "declined"
  ) ?? false;

//An event for all day is due in the last minute of its last day.
const getDeadline = ({ end }, timeZone) =>
  end.dateTime
    ? new Date(end.dateTime)
    : new Date(getStartOfDay(end.date, timeZone).getTime() - MINUTE_MS);

const toTaskFields = ({ event, calendarId, timeZone }) => ({
  description: event.summary?.trim() || "(No title)",
  date: getDeadline(event, timeZone),
  googleEvent: { id: event.id, calendarId, link: event.htmlLink },
});

const updateTask = async (task, item) => {
  const { description, date, googleEvent } = toTaskFields(item);
  const isMoved = date.getTime() !== task.date.getTime();
  if (
    !isMoved &&
    description === task.description &&
    googleEvent.calendarId === task.googleEvent.calendarId
  ) {
    return;
  }
  await Task.updateOne(
    { _id: task._id },
    {
      description,
      date,
      googleEvent,
      // Not left to the overdue check, which would reset the streak.
      ...(isMoved && { isOverdue: date < new Date() }),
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
 * Reads the calendars that the user has ticked in Google and can change. That
 * leaves out public holidays and the like.
 */
const readCalendars = async (api, tasks, now) => {
  const { items } = await api.list("/users/me/calendarList", {
    minAccessRole: "writer",
  });

  const calendars = await Promise.all(
    items.map(async ({ id, selected, primary }) => {
      const canCreate = Boolean(selected || primary);
      const own = tasks.filter(({ googleEvent }) => googleEvent.calendarId === id);
      if (!canCreate && own.length === 0) return null;

      const range = getRange(own, now);
      try {
        const { items: events, timeZone = "UTC" } = await api.list(
          eventsPath(id),
          {
            // Each occurrence of a repeating event on its own.
            singleEvents: true,
            timeMin: new Date(range.from).toISOString(),
            timeMax: new Date(range.to).toISOString(),
            maxResults: 2500,
          }
        );
        return { id, canCreate, tasks: own, range, events, timeZone };
      } catch (error) {
        if (!isGone(error)) throw error;
        return null;
      }
    })
  );
  return calendars.filter(Boolean);
};

//Birthdays, focus time and such are no tasks.
const canBecomeTask = ({ event, canCreate, timeZone }, now) => {
  if (!canCreate || (event.eventType ?? "default") !== "default") return false;
  // Earlier versions of Tasker added its tasks to Google as events.
  if (event.extendedProperties?.private?.taskerId) return false;
  const start = Date.parse(event.start.dateTime ?? event.start.date);
  return (
    getDeadline(event, timeZone) > now && start < now + DAYS_AHEAD * DAY_MS
  );
};

//Events that weren't in the list were deleted, or moved out of its range.
const checkMissing = async (api, { id, tasks, range, timeZone }, found) => {
  for (const task of tasks) {
    const eventId = task.googleEvent.id;
    const time = task.date.getTime();
    if (found.has(eventId) || time <= range.from || time >= range.to) continue;

    let event = null;
    try {
      event = await api.get(eventsPath(id, eventId));
    } catch (error) {
      if (!isGone(error)) throw error;
    }
    if (!event || event.status === "cancelled" || isDeclined(event)) {
      await closeDeleted(task);
    } else {
      await updateTask(task, { event, calendarId: id, timeZone });
    }
  }
};

/**
 * Makes the tasks match the events in Google: new events become tasks, and
 * tasks follow the events that were changed or deleted. Changes nothing there.
 */
export const pullEvents = async (api, userId) => {
  const now = Date.now();
  const tasks = await Task.find({ user: userId, googleEvent: { $ne: null } });
  const tasksById = new Map(tasks.map((task) => [task.googleEvent.id, task]));
  const calendars = await readCalendars(api, tasks, now);

  // An event can be in several calendars, but is one task.
  const found = new Map();
  for (const { id, canCreate, events, timeZone } of calendars) {
    for (const event of events) {
      if (event.status === "cancelled" || isDeclined(event)) continue;
      const isTasksCalendar =
        tasksById.get(event.id)?.googleEvent.calendarId === id;
      if (!found.has(event.id) || isTasksCalendar) {
        found.set(event.id, { event, calendarId: id, canCreate, timeZone });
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
  for (const calendar of calendars) await checkMissing(api, calendar, found);
};
