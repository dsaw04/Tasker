import bcrypt from "bcrypt";
import { matchedData } from "express-validator";
import { redisClient } from "../config/redisClient.js";
import { disconnect } from "../google/connection.js";
import ClosedEvent from "../models/closedEventModel.js";
import PastTask from "../models/pastTaskModel.js";
import Task from "../models/taskModel.js";
import User from "../models/userModel.js";
import UserMetrics from "../models/userMetricsModel.js";
import { clearAuthCookies, setAuthCookies } from "../utils/authCookies.js";
import { applyRetention } from "../utils/pastTaskUtils.js";
import { generateAccessToken, generateRefreshToken } from "../utils/tokenUtils.js";

const toAccount = (user) => ({
  name: user.username,
  // GitHub users can hide their email address.
  email: user.email ?? null,
  memberSince: user.createdAt,
  role: user.role,
  hasPassword: Boolean(user.password),
  providers: [user.googleId && "google", user.githubId && "github"].filter(
    Boolean
  ),
  settings: {
    taskRetention: user.settings.taskRetention,
    dailyEmail: {
      isEnabled: user.settings.dailyEmail.isEnabled,
      time: user.settings.dailyEmail.time,
      // Null until the user picks one: UTC is used, and the client can suggest
      // the time zone of the device.
      timeZone: user.settings.dailyEmail.timeZone,
    },
  },
});

//Loads the logged in user. An access token can outlive its account for a while.
export const loadAccount = async (req, res, next) => {
  try {
    const account = await User.findById(req.user);
    if (!account) {
      return res.status(401).json({ error: "Account not found" });
    }
    req.account = account;
    next();
  } catch (error) {
    console.error("Error loading account:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Fetch the profile and settings of the logged in user.
export const getAccount = (req, res) => {
  res.status(200).json({ user: toAccount(req.account) });
};

//Change the name of the logged in user.
export const updateProfile = async (req, res) => {
  try {
    const { account } = req;
    account.username = matchedData(req).name;
    await account.save();
    res.status(200).json({ user: toAccount(account) });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Change the settings that are in the request, and leave the others as they are.
export const updateSettings = async (req, res) => {
  try {
    const { account } = req;
    const { taskRetention, dailyEmail } = matchedData(req);

    if (taskRetention) account.settings.taskRetention = taskRetention;
    if (dailyEmail) {
      Object.assign(account.settings.dailyEmail, dailyEmail);
      // Starts with the next send time, not with one that has just passed.
      account.dailyEmailHandledAt = new Date();
    }
    await account.save();
    if (taskRetention) await applyRetention(account._id, taskRetention);

    res.status(200).json({ user: toAccount(account) });
  } catch (error) {
    console.error("Error updating settings:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Change the password, or set a first one after logging in with Google or GitHub.
export const changePassword = async (req, res) => {
  try {
    const { account } = req;
    const { currentPassword = "", password } = matchedData(req);

    if (account.role === "guest") {
      return res.status(403).json({ error: "Guests can't have a password." });
    }
    if (
      account.password &&
      !(await bcrypt.compare(currentPassword, account.password))
    ) {
      return res.status(400).json({ error: "Current password is incorrect." });
    }

    // A new session for this device, which ends the one on any other device.
    const accessToken = generateAccessToken(account._id);
    const refreshToken = generateRefreshToken(account._id);
    account.password = await bcrypt.hash(password, 10);
    account.refreshToken = refreshToken;
    await account.save();

    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ message: "Password saved." });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Permanently delete the logged in user and everything they own.
export const deleteAccount = async (req, res) => {
  try {
    const { account } = req;
    const owned = { user: account._id };

    await disconnect(account._id);
    await Promise.all([
      Task.deleteMany(owned),
      PastTask.deleteMany(owned),
      ClosedEvent.deleteMany(owned),
      UserMetrics.deleteMany(owned),
    ]);
    // Last, so that the user can log in and try again if something failed.
    await account.deleteOne();
    await redisClient.del(`streak:${account._id}`);

    clearAuthCookies(res);
    res.status(200).json({ message: "Account deleted." });
  } catch (error) {
    console.error("Error deleting account:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
