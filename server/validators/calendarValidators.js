import { body, param } from "express-validator";

export const validateSyncing = [
  body("isSyncing").isBoolean({ strict: true }).withMessage("Sync must be on or off"),
];

export const validateCalendar = [
  body("id").isString().notEmpty().withMessage("Calendar is required"),
  body("isShown").isBoolean({ strict: true }).withMessage("A calendar must be shown or hidden"),
];

export const validateReply = [
  param("taskId").isMongoId().withMessage("Invalid task ID"),
  body("reply")
    .isIn(["accepted", "tentative", "declined", "needsAction"])
    .withMessage("Invalid reply"),
];
