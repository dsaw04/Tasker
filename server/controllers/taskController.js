import Task, { MAX_NOTES_LENGTH } from "../models/taskModel.js";
import User from "../models/userModel.js";
import { matchedData } from "express-validator";
import mongoose from "mongoose";
import {
  handleOverdueTasks,
  isDuplicateTask,
  pickDate,
  toTaskDate,
} from "../utils/taskUtils.js";
import { syncBeforeReading } from "../google/taskSync.js";
import { closeTask } from "../utils/pastTaskUtils.js";

const areNotesValid = (notes) =>
  notes === undefined ||
  (typeof notes === "string" && notes.length <= MAX_NOTES_LENGTH);

const sendPastDate = (res) =>
  res.status(400).json({
    success: false,
    message: "Date cannot be in the past.",
  });

//Create a new task for a given user. Ensures the task is a valid task for the future.
export const create = async (req, res) => {
  try {
    const { description, notes, date, status } = req.body;

    if (!description || !date) {
      return res.status(400).json({
        success: false,
        message: "Description and date are required.",
      });
    }

    if (!areNotesValid(notes)) {
      return res.status(400).json({
        success: false,
        message: `Notes can be up to ${MAX_NOTES_LENGTH} characters.`,
      });
    }

    const taskDate = toTaskDate(date);
    if (!taskDate) return sendPastDate(res);

    if (await isDuplicateTask(req.user, description, taskDate)) {
      return res.status(400).json({
        success: false,
        message: "Duplicate task exists.",
      });
    }

    const newTask = new Task({
      description,
      notes,
      date: taskDate,
      status,
      user: req.user,
    });

    await newTask.save();

    res.status(201).json({
      success: true,
      message: "Task created successfully.",
      data: newTask,
    });
  } catch (err) {
    console.error("Error creating task:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//Fetch all of a given user's tasks.
export const getAllTasks = async (req, res) => {
  try {
    // First, as a task can have been moved to a later time in Google.
    await syncBeforeReading(req.user);
    await handleOverdueTasks(req.user);
    const tasks = await Task.find({ user: req.user });

    if (!tasks.length) {
      return res.status(200).json({
        success: true,
        message: "No tasks found.",
        data: [],
      });
    }

    res.status(200).json({
      success: true,
      message: "Tasks retrieved successfully.",
      data: tasks,
    });
  } catch (err) {
    console.error("Error fetching tasks:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//Search for tasks based on the users query. Returns an empty array if no matches were found.
export const searchTasks = async (req, res) => {
  try {
    const { description } = req.query;

    const searchCriteria = { user: req.user };
    if (description) {
      searchCriteria.description = {
        $regex: `^${description}`,
        $options: "i",
      };
    }

    const taskData = await Task.find(searchCriteria);

    if (!taskData.length) {
      return res.status(200).json({
        success: true,
        message: "No tasks match the criteria.",
        data: [],
      });
    }

    res.status(200).json({
      success: true,
      message: "Matching tasks retrieved successfully.",
      data: taskData,
    });
  } catch (err) {
    console.error("Error in searchTasks:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//Update a given user task. Validates any modified tasks (i.e. ignores if they were overdue in the past).
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { description, notes, date, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    if (!areNotesValid(notes)) {
      return res.status(400).json({
        success: false,
        message: `Notes can be up to ${MAX_NOTES_LENGTH} characters.`,
      });
    }

    // Only these, as the other fields are not up to the client.
    task.set({
      ...(description !== undefined && { description }),
      ...(notes !== undefined && { notes }),
      ...(status !== undefined && { status }),
    });
    const isMoved =
      date !== undefined && new Date(date).getTime() !== task.date.getTime();
    if (
      task.googleEvent &&
      (isMoved ||
        ["description", "notes"].some((field) => task.isModified(field)))
    ) {
      // The next sync would undo it.
      return res.status(403).json({
        success: false,
        message: "Change this task in Google Calendar instead.",
      });
    }
    if (isMoved && !pickDate(task, date)) return sendPastDate(res);
    await task.save();

    res.status(200).json({
      success: true,
      message: "Task updated successfully.",
    });
  } catch (err) {
    console.error("Error updating task:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//Delete a given user task. It can be restored until its retention is over.
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user });

    if (!task || !(await closeTask(task, "deleted"))) {
      return res.status(404).json({
        success: false,
        message: "Task not found or unauthorized access.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully.",
      data: task,
    });
  } catch (err) {
    console.error("Error deleting task:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//Marks a task as done. This adds to the streak if the task is not overdue.
export const markDone = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user });
    if (!task || !(await closeTask(task, "completed"))) {
      return res.status(404).json({
        success: false,
        message: "Task not found or unauthorized access.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task marked as done and streak updated successfully!",
    });
  } catch (err) {
    console.error("Error marking task as done:", err.message);
    return res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};

//What can be done with several tasks at once. Each returns whether it worked.
const BULK_ACTIONS = {
  complete: (task) => closeTask(task, "completed"),
  delete: (task) => closeTask(task, "deleted"),
  move: async (task, { date }) => {
    // The next sync would undo it.
    if (task.googleEvent || !date || !pickDate(task, date)) return false;
    await task.save();
    return true;
  },
};

//Do the same with several tasks. Answers which ones it worked for, as one that
//can't be changed doesn't stop the others.
export const changeTasks = async (req, res) => {
  try {
    const { action, tasks: items } = matchedData(req);
    const itemsById = new Map(items.map((item) => [item.id, item]));
    const tasks = await Task.find({
      _id: { $in: [...itemsById.keys()] },
      user: req.user,
    });

    const results = await Promise.all(
      tasks.map(async (task) => {
        try {
          return await BULK_ACTIONS[action](task, itemsById.get(task.id));
        } catch (err) {
          console.error(`Error in bulk ${action}:`, err.message);
          return false;
        }
      })
    );

    res.status(200).json({
      success: true,
      data: { changedIds: tasks.filter((_, i) => results[i]).map(({ id }) => id) },
    });
  } catch (err) {
    console.error("Error changing tasks:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error occurred.",
      error: err.message,
    });
  }
};
