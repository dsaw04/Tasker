import express from "express";
import {
  deletePastTask,
  getPastTasks,
  restorePastTask,
} from "../controllers/pastTaskController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/", getPastTasks);
router.post("/:id/restore", restorePastTask);
router.delete("/:id", deletePastTask);

export default router;
