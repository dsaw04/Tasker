import express from "express";
import {
  finishConnecting,
  getConnection,
  startConnecting,
  stopConnection,
  updateSyncing,
} from "../controllers/calendarController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { validateSyncing } from "../validators/calendarValidators.js";

const router = express.Router();

// Google opens this one, possibly after the access token has expired.
router.get("/callback", finishConnecting);

router.use(authenticateToken);

router.get("/", getConnection);
router.patch("/", validateRequest(validateSyncing), updateSyncing);
router.delete("/", stopConnection);
router.post("/connect", startConnecting);

export default router;
