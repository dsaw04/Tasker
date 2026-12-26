import express from "express";
import {
  finishConnecting,
  getConnection,
  reply,
  showCalendar,
  startConnecting,
  stopConnection,
  updateSyncing,
} from "../controllers/calendarController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  validateCalendar,
  validateReply,
  validateSyncing,
} from "../validators/calendarValidators.js";

const router = express.Router();

// Google opens this one, possibly after the access token has expired.
router.get("/callback", finishConnecting);

router.use(authenticateToken);

router.get("/", getConnection);
router.patch("/", validateRequest(validateSyncing), updateSyncing);
router.delete("/", stopConnection);
router.patch(
  "/calendars",
  validateRequest(validateCalendar),
  showCalendar
);
router.put("/replies/:taskId", validateRequest(validateReply), reply);
router.post("/connect", startConnecting);

export default router;
