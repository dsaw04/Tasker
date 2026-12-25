import { body } from "express-validator";

export const validateSyncing = [
  body("isSyncing").isBoolean({ strict: true }).withMessage("Sync must be on or off"),
];
