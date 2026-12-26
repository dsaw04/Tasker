import { body } from "express-validator";

/** The client sends more than this in several requests. */
const MAX_BULK_TASKS = 100;

export const validateBulkChange = [
  body("action")
    .isIn(["complete", "delete", "move"]).withMessage("Unknown action"),

  body("tasks")
    .isArray({ min: 1, max: MAX_BULK_TASKS })
    .withMessage(`Choose between 1 and ${MAX_BULK_TASKS} tasks`),

  body("tasks.*.id")
    .isString().bail()
    .isMongoId().withMessage("Invalid task ID"),

  // Only for moving. It is per task, as each one keeps its own time.
  body("tasks.*.date")
    .optional()
    .isString().bail()
    .isISO8601().withMessage("Invalid date"),
];
