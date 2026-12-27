import Task from "../models/taskModel.js";
import { createCalendarApi, eventsPath } from "./calendarApi.js";
import { runWithConnection } from "./taskSync.js";

/**
 * Answers an invite, which is the only thing that Tasker changes in Google.
 * @param {"accepted" | "tentative" | "declined" | "needsAction"} reply - The
 * last one takes an earlier answer back.
 * @returns {Boolean} - False if there is no such invite, or no connection.
 */
export const replyToInvite = async (userId, taskId, reply) => {
  const isDone = await runWithConnection(userId, async (connection) => {
    const task = await Task.findOne({
      _id: taskId,
      user: userId,
      "googleEvent.reply": { $ne: null },
    });
    if (!task) return false;

    const api = createCalendarApi(connection);
    const path = eventsPath(task.googleEvent.calendarId, task.googleEvent.id);
    const { attendees = [] } = await api.get(path);
    const me = attendees.find(({ self }) => self);
    if (!me) return false;

    // Leaving out the other attendees means that only this answer changes.
    await api.patch(path, {
      attendeesOmitted: true,
      attendees: [{ ...me, responseStatus: reply }],
    });
    await Task.updateOne(
      { _id: task._id },
      {
        "googleEvent.reply": reply,
        "googleEvent.declinedAt": reply === "declined" ? new Date() : null,
      }
    );
    return true;
  });
  return Boolean(isDone);
};
