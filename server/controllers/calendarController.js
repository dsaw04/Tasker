import crypto from "crypto";
import { matchedData } from "express-validator";
import { redisClient } from "../config/redisClient.js";
import {
  connect,
  disconnect,
  setCalendarShown,
} from "../google/connection.js";
import { GoogleAccessError } from "../google/errors.js";
import { exchangeCode, getConsentUrl, revokeToken } from "../google/oauth.js";
import { replyToInvite } from "../google/replyToInvite.js";
import { syncTasks } from "../google/taskSync.js";
import GoogleConnection from "../models/googleConnectionModel.js";
import User from "../models/userModel.js";
import { getCookieOptions } from "../utils/authCookies.js";

const STATE_COOKIE = "calendarState";
const STATE_SECONDS = 10 * 60;
const stateKey = (state) => `calendar-state:${state}`;

//Whether the user is connected, for the settings.
export const getConnection = async (req, res) => {
  try {
    const connection = await GoogleConnection.findOne({ user: req.user });
    if (!connection) {
      return res.status(200).json({ calendar: { state: "off" } });
    }
    const { status, email, isSyncing, lastSyncedAt, calendars } = connection;
    res.status(200).json({
      calendar: {
        state: status === "expired" ? "expired" : "on",
        email,
        isSyncing,
        lastSyncedAt,
        calendars,
      },
    });
  } catch (error) {
    console.error("Error fetching calendar connection:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Start connecting. The client then sends the user to the page at `url`.
export const startConnecting = async (req, res) => {
  try {
    const user = await User.findById(req.user, "role");
    if (!user || user.role === "guest") {
      return res
        .status(403)
        .json({ error: "Create an account to connect Google Calendar." });
    }

    // The cookie ties it to this browser. Without that, someone could send
    // their own link to another person, and get access to that calendar.
    const state = crypto.randomBytes(32).toString("base64url");
    await redisClient.set(stateKey(state), String(req.user), {
      EX: STATE_SECONDS,
    });
    res.cookie(STATE_COOKIE, state, {
      ...getCookieOptions(),
      maxAge: STATE_SECONDS * 1000,
    });
    res.status(200).json({ url: getConsentUrl(state) });
  } catch (error) {
    console.error("Error starting calendar connection:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Google sends the user back here from the consent page.
export const finishConnecting = async (req, res) => {
  const { state, code } = req.query;
  const goBack = (result) =>
    res.redirect(
      `${process.env.FRONTEND_URL}/settings?calendar=${result}#google-calendar`
    );
  res.clearCookie(STATE_COOKIE, getCookieOptions());

  try {
    if (typeof state !== "string" || state !== req.cookies[STATE_COOKIE]) {
      return goBack("failed");
    }
    const userId = await redisClient.get(stateKey(state));
    await redisClient.del(stateKey(state));
    if (!userId) return goBack("failed");
    if (typeof code !== "string") return goBack("denied");

    const tokens = await exchangeCode(code);
    if (!tokens.hasAllScopes || !tokens.refreshToken) {
      await revokeToken(tokens.accessToken);
      return goBack("denied");
    }
    await connect(userId, tokens);
    goBack("connected");
  } catch (error) {
    console.error("Error connecting Google Calendar:", error.message);
    goBack("failed");
  }
};

//Turn syncing off for a while, or on again.
export const updateSyncing = async (req, res) => {
  try {
    const { isSyncing } = matchedData(req);
    const { matchedCount } = await GoogleConnection.updateOne(
      { user: req.user },
      { isSyncing }
    );
    if (matchedCount === 0) {
      return res.status(404).json({ error: "Google Calendar isn't connected." });
    }
    if (isSyncing) void syncTasks(req.user);
    res.status(200).json({ message: "Saved." });
  } catch (error) {
    console.error("Error updating calendar connection:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Choose whether the events of a calendar are tasks.
export const showCalendar = async (req, res) => {
  try {
    const { id, isShown } = matchedData(req);
    if (!(await setCalendarShown(req.user, id, isShown))) {
      return res.status(404).json({ error: "Calendar not found." });
    }
    res.status(200).json({ message: "Saved." });
  } catch (error) {
    console.error("Error updating shown calendars:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//Answer an invite, in Google as well.
export const reply = async (req, res) => {
  try {
    const { taskId, reply } = matchedData(req);
    if (!(await replyToInvite(req.user, taskId, reply))) {
      return res.status(404).json({ error: "Invite not found." });
    }
    res.status(200).json({ message: "Reply sent." });
  } catch (error) {
    console.error("Error replying to invite:", error.message);
    if (error instanceof GoogleAccessError || error.status === 403) {
      return res.status(409).json({
        error:
          "Google didn't allow this. Connect Google Calendar again in the settings, or reply in Google.",
      });
    }
    if (error.status === 404 || error.status === 410) {
      return res.status(404).json({ error: "This event no longer exists." });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

//Disconnect Google Calendar, and give up the access to it.
export const stopConnection = async (req, res) => {
  try {
    await disconnect(req.user);
    res.status(200).json({ message: "Disconnected." });
  } catch (error) {
    console.error("Error disconnecting Google Calendar:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
