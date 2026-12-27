import express from "express";
import {
  deletePastTask,
  getPastTasks,
  restorePastTask,
} from "../controllers/pastTaskController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { enforceGuestLimit } from "../middlewares/enforceGuestLimit.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/", getPastTasks);
router.post("/:id/restore", enforceGuestLimit("create"), restorePastTask);
router.delete("/:id", deletePastTask);

export default router;
