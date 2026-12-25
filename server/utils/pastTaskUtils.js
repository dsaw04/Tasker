import PastTask from "../models/pastTaskModel.js";
import Task from "../models/taskModel.js";
import User from "../models/userModel.js";
import { incrementUserStreak } from "./userMetricUtils.js";

const DAY_MS = 24 * 60 * 60 * 1000;

//How long past tasks are kept for each value of the taskRetention setting.
const RETENTION_MS = {
  week: 7 * DAY_MS,
  month: 30 * DAY_MS,
  quarter: 90 * DAY_MS,
  never: null,
};

/**
 * Moves a task to the past tasks, and adds a point to the streak if it was
 * completed on time.
 *
 * The copy is made first, so a failure halfway can't lose the task. Deleting
 * the original decides which of several simultaneous requests gets to count.
 * @param {Document} task - The open task.
 * @param {"completed" | "deleted"} outcome
 * @returns {Boolean} - False if another request already closed the task.
 */
export const closeTask = async (task, outcome) => {
  const user = await User.findById(task.user, "settings.taskRetention");
  const retentionMs = RETENTION_MS[user?.settings.taskRetention ?? "month"];
  const closedAt = new Date();
  const earnsPoint =
    outcome === "completed" && !task.isOverdue && !task.isCountedInStreak;

  await PastTask.updateOne(
    { _id: task._id },
    {
      $set: {
        description: task.description,
        date: task.date,
        status: task.status,
        user: task.user,
        outcome,
        closedAt,
        isCountedInStreak: earnsPoint || task.isCountedInStreak,
        expiresAt:
          retentionMs === null
            ? null
            : new Date(closedAt.getTime() + retentionMs),
      },
    },
    { upsert: true }
  );

  const { deletedCount } = await Task.deleteOne({ _id: task._id });
  if (deletedCount === 0) return false;

  if (earnsPoint) await incrementUserStreak(task.user);
  return true;
};

/**
 * Applies a new retention to the tasks a user already closed. Those that are
 * too old for it are permanently deleted right away.
 */
export const applyRetention = async (userId, retention) => {
  const retentionMs = RETENTION_MS[retention];

  if (retentionMs === null) {
    await PastTask.updateMany({ user: userId }, { $set: { expiresAt: null } });
    return;
  }

  await PastTask.updateMany({ user: userId }, [
    { $set: { expiresAt: { $add: ["$closedAt", retentionMs] } } },
  ]);
  await PastTask.deleteMany({
    user: userId,
    expiresAt: { $lte: new Date() },
  });
};

/**
 * Filter for the past tasks of a user. MongoDB can take a minute or more to
 * delete an expired task, so those are left out.
 */
export const pastTasksOf = (userId) => ({
  user: userId,
  expiresAt: { $not: { $lte: new Date() } },
});
