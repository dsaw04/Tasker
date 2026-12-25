import GoogleConnection from "../models/googleConnectionModel.js";
import Task from "../models/taskModel.js";
import { createCalendarApi, forgetAccessToken } from "./calendarApi.js";
import { revokeToken } from "./oauth.js";
import { syncTasks, whenSyncIsIdle } from "./taskSync.js";
import { decryptToken, encryptToken } from "./tokenCipher.js";

//Without a connection, nothing would keep these up to date anymore.
const removeGoogleTasks = (userId) =>
  Task.deleteMany({ user: userId, googleEvent: { $ne: null } });

/**
 * Connects a user, with the tokens from the consent page.
 */
export const connect = async (userId, { accessToken, refreshToken }) => {
  const { items } = await createCalendarApi(accessToken).list(
    "/users/me/calendarList"
  );
  // The main calendar of an account is named after its email address.
  const email = items.find(({ primary }) => primary).id;

  // Or a sync that is still busy would add tasks of the previous account.
  await whenSyncIsIdle(userId, async () => {
    const previous = await GoogleConnection.findOne({ user: userId });
    if (previous && previous.email !== email) await removeGoogleTasks(userId);

    const connection = await GoogleConnection.findOneAndUpdate(
      { user: userId },
      {
        status: "connected",
        email,
        refreshToken: encryptToken(refreshToken),
        isSyncing: true,
        lastSyncedAt: null,
        ...(previous?.email !== email && { calendars: [] }),
      },
      { upsert: true, new: true }
    );
    forgetAccessToken(connection);
  });
  void syncTasks(userId);
};

/**
 * Ends the connection, and takes the tasks that came from Google out of the
 * list. Those that were completed or deleted stay with the past tasks.
 */
export const disconnect = (userId) =>
  // Or a sync that is still busy could add tasks again.
  whenSyncIsIdle(userId, async () => {
    const connection = await GoogleConnection.findOneAndDelete({
      user: userId,
    });
    if (!connection) return;

    await removeGoogleTasks(userId);
    forgetAccessToken(connection);
    let refreshToken;
    try {
      refreshToken = decryptToken(connection.refreshToken);
    } catch {
      // Unreadable, so there is nothing to give back.
      return;
    }
    await revokeToken(refreshToken);
  });

/**
 * Chooses whether the events of a calendar are tasks.
 * @returns {Boolean} - False if the user has no such calendar.
 */
export const setCalendarShown = async (userId, calendarId, isShown) => {
  // Or a sync that is still busy could go on with the previous choice.
  const isFound = await whenSyncIsIdle(userId, async () => {
    const { matchedCount } = await GoogleConnection.updateOne(
      { user: userId, "calendars.id": calendarId },
      { "calendars.$.isShown": isShown }
    );
    if (matchedCount > 0 && !isShown) {
      await Task.deleteMany({
        user: userId,
        "googleEvent.calendarId": calendarId,
      });
    }
    return matchedCount > 0;
  });
  if (isFound) void syncTasks(userId);
  return isFound;
};
