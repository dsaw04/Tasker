import express from "express";
import {
  changePassword,
  deleteAccount,
  getAccount,
  loadAccount,
  updateProfile,
  updateSettings,
} from "../controllers/accountController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  validatePasswordChange,
  validateProfile,
  validateSettings,
} from "../validators/accountValidators.js";

const router = express.Router();

router.use(authenticateToken, loadAccount);

router.get("/", getAccount);
router.patch("/", validateRequest(validateProfile), updateProfile);
router.delete("/", deleteAccount);
router.patch("/settings", validateRequest(validateSettings), updateSettings);
router.put(
  "/password",
  validateRequest(validatePasswordChange),
  changePassword
);

export default router;
