import Task, { MAX_NOTES_LENGTH } from "../models/taskModel.js";
import User from "../models/userModel.js";
import mongoose from "mongoose";
import {
  handleOverdueTasks,
  isDuplicateTask,
  isTodayOrFuture,
} from "../utils/taskUtils.js";
import { syncBeforeReading } from "../google/taskSync.js";
import { closeTask } from "../utils/pastTaskUtils.js";

const areNotesValid = (notes) =>
  notes === undefined ||
  (typeof notes === "string" && notes.length <= MAX_NOTES_LENGTH);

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

    if (!isTodayOrFuture(date)) {
      return res.status(400).json({
        success: false,
        message: "Date cannot be in the past.",
      });
    }

    if (await isDuplicateTask(req.user, description, date)) {
      return res.status(400).json({
        success: false,
        message: "Duplicate task exists.",
      });
    }

    const newTask = new Task({
      description,
      notes,
      date,
      status,
      user: req.user,
    });

    await newTask.save();

    res.status(201).json({
      success: true,
      message: "Task created successfully.",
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

    if (date && new Date(date) > new Date()) {
      task.isOverdue = false;
    }

    // Only these, as the other fields are not up to the client.
    task.set({
      ...(description !== undefined && { description }),
      ...(notes !== undefined && { notes }),
      ...(date !== undefined && { date }),
      ...(status !== undefined && { status }),
    });
    if (
      task.googleEvent &&
      ["description", "notes", "date"].some((field) => task.isModified(field))
    ) {
      // The next sync would undo it.
      return res.status(403).json({
        success: false,
        message: "Change this task in Google Calendar instead.",
      });
    }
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
