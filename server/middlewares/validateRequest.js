import { validationResult } from "express-validator";

//Runs validators, and only continues if the request passes all of them.
export const validateRequest = (validators) => [
  ...validators,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];
