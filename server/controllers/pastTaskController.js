import mongoose from "mongoose";
import PastTask from "../models/pastTaskModel.js";
import Task from "../models/taskModel.js";
import { pastTasksOf } from "../utils/pastTaskUtils.js";
import { isDuplicateTask } from "../utils/taskUtils.js";

const DUPLICATE_KEY = 11000;

const sendServerError = (res, action, err) => {
  console.error(`Error ${action}:`, err.message);
  return res.status(500).json({
    success: false,
    message: "Server error occurred.",
    error: err.message,
  });
};

const sendNotFound = (res) =>
  res.status(404).json({ success: false, message: "Task not found." });

//Fetch a user's completed and deleted tasks, most recently closed first.
export const getPastTasks = async (req, res) => {
  try {
    const pastTasks = await PastTask.find(pastTasksOf(req.user)).sort({
      closedAt: -1,
    });

    res.status(200).json({
      success: true,
      data: pastTasks.map(
        ({ id, description, status, outcome, closedAt }) => ({
          id,
          description,
          status,
          outcome,
          closedAt,
        })
      ),
    });
  } catch (err) {
    sendServerError(res, "fetching past tasks", err);
  }
};

//Put a completed or deleted task back in the list.
export const restorePastTask = async (req, res) => {
  const sendDuplicate = () =>
    res.status(409).json({
      success: false,
      message: "You already have this task on that day.",
    });

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return sendNotFound(res);

    const pastTask = await PastTask.findOne({
      ...pastTasksOf(req.user),
      _id: id,
    });
    if (!pastTask) return sendNotFound(res);

    const { description, date, status, isCountedInStreak } = pastTask;
    if (await isDuplicateTask(req.user, description, date)) {
      return sendDuplicate();
    }

    await Task.create({
      _id: pastTask._id,
      description,
      date,
      status,
      user: req.user,
      // Or the next fetch would see it as newly overdue and reset the streak.
      isOverdue: date < new Date(),
      isCountedInStreak,
    });
    await pastTask.deleteOne();

    res
      .status(200)
      .json({ success: true, message: "Task restored successfully." });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) return sendDuplicate();
    sendServerError(res, "restoring task", err);
  }
};

//Permanently delete a completed or deleted task.
export const deletePastTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return sendNotFound(res);

    const { deletedCount } = await PastTask.deleteOne({
      _id: id,
      user: req.user,
    });
    if (deletedCount === 0) return sendNotFound(res);

    res
      .status(200)
      .json({ success: true, message: "Task permanently deleted." });
  } catch (err) {
    sendServerError(res, "deleting past task", err);
  }
};
