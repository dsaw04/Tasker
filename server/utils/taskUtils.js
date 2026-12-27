import PastTask from "../models/pastTaskModel.js";
import Task from "../models/taskModel.js";
import UserMetrics from "../models/userMetricsModel.js";
import { redisClient } from "../config/redisClient.js";

/** How far back a date can be and still mean "now". */
const NOW_GRACE_MS = 60 * 1000;

/**
 * The date to save for one that was just picked. Someone who picks the current
 * time means now, but by the time it gets here that has passed.
 * @param {String} date
 * @returns {Date | null} - Null if the date is in the past, or isn't one.
 */
export const toTaskDate = (date) => {
  const now = new Date();
  const picked = new Date(date);
  if (picked >= now) return picked;
  return now - picked <= NOW_GRACE_MS ? now : null;
};

/**
 * Gives a task a newly picked date, without saving it. An unchanged date is
 * fine, also when it has passed.
 * @returns {Boolean} - False if the date is in the past.
 */
export const pickDate = (task, date) => {
  if (new Date(date).getTime() === task.date.getTime()) return true;
  const taskDate = toTaskDate(date);
  if (!taskDate) return false;
  task.set({ date: taskDate, dateSetAt: new Date(), isOverdue: false });
  return true;
};

/**
 * Checks if a task with the same description exists for the same user on the given date.
 * @param {String} userId - The user's ID.
 * @param {String} description - The task description.
 * @param {Date} date - The date of the task.
 * @returns {Boolean} - Returns true if a duplicate exists, false otherwise.
 */
export const isDuplicateTask = async (userId, description, date) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const taskExist = await Task.findOne({
    description,
    date: { $gte: startOfDay, $lte: endOfDay },
    user: userId,
  });

  return !!taskExist;
};

/**
 * Updates overdue tasks for a specific user and resets their streak if necessary.
 * @param {ObjectId} userId - The user's ID.
 */
export const handleOverdueTasks = async (userId) => {
  const now = new Date();
  // Invites that weren't accepted are no tasks that could have been missed.
  await Task.deleteMany({
    user: userId,
    date: { $lt: now },
    "googleEvent.reply": { $in: ["needsAction", "declined"] },
  });
  const newlyOverdue = { user: userId, date: { $lt: now }, isOverdue: false };
  const setOverdue = { $set: { isOverdue: true } };
  // Tasks for right now are overdue at once, but nobody missed them.
  await Task.updateMany(
    {
      ...newlyOverdue,
      $expr: {
        $lt: [
          "$date",
          { $add: [{ $ifNull: ["$dateSetAt", "$createdAt"] }, NOW_GRACE_MS] },
        ],
      },
    },
    setOverdue
  );
  const missedTasks = await Task.updateMany(newlyOverdue, setOverdue);

  if (missedTasks.modifiedCount > 0) {
    // Points from before the reset can't be taken from the next streak.
    await PastTask.updateMany(
      { user: userId, isCountedInStreak: true },
      { $set: { isCountedInStreak: false } }
    );
    await UserMetrics.updateOne({ user: userId }, { $set: { streak: 0 } });
    await redisClient.del(`streak:${userId}`);
  }
};

