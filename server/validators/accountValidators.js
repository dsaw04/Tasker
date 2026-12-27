import { body } from "express-validator";
import { passwordRules } from "./authValidators.js";

const isTimeZone = (value) => {
  // Newer Node versions also accept offsets such as "+13:00", older ones don't.
  if (typeof value !== "string" || !/^[A-Za-z]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const validateProfile = [
  body("name")
    .isString().withMessage("Name is required").bail()
    .trim()
    .isLength({ min: 3, max: 20 }).withMessage("Name must be between 3-20 characters"),
];

export const validatePasswordChange = [
  // Left out by users who only have a Google or GitHub login so far.
  body("currentPassword")
    .optional()
    .isString().withMessage("Enter your current password"),

  passwordRules(
    body("password").isString().withMessage("Password is required").bail()
  ),
];

//Every setting is optional, so that they can be saved one at a time.
export const validateSettings = [
  body("taskRetention")
    .optional()
    .isString().bail()
    .isIn(["week", "month", "quarter", "never"]).withMessage("Unknown retention"),

  body("dailyEmail.isEnabled")
    .optional()
    .isBoolean({ strict: true }).withMessage("Daily email must be on or off"),

  body("dailyEmail.time")
    .optional()
    .isString().bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage("Time must look like 08:00"),

  body("dailyEmail.timeZone")
    .optional()
    .custom(isTimeZone).withMessage("Unknown time zone"),
];
