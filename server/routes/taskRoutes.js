import express from "express";
import {
  changeTasks,
  create,
  deleteTask,
  getAllTasks,
  searchTasks,
  updateTask,
  markDone,
} from "../controllers/taskController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { validateBulkChange } from "../validators/taskValidators.js";

const router = express.Router();

router.post("/task", authenticateToken, create);
router.get("/tasks", authenticateToken, getAllTasks);
router.get("/search", authenticateToken, searchTasks);
router.put("/task/:id", authenticateToken, updateTask);
router.put("/tasks/:id/mark-done", authenticateToken, markDone);
router.post(
  "/tasks/bulk",
  authenticateToken,
  validateRequest(validateBulkChange),
  changeTasks
);
router.delete("/task/:id", authenticateToken, deleteTask);

export default router;
