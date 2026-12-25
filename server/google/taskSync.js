import GoogleConnection from "../models/googleConnectionModel.js";
import { createCalendarApi, forgetAccessToken } from "./calendarApi.js";
import { GoogleAccessError } from "./errors.js";
import { pullEvents } from "./pullEvents.js";

/** How often fetching the tasks looks for changes in Google. */
const SYNC_INTERVAL_MS = 30_000;
/** How long fetching the tasks waits for that. */
const MAX_WAIT_MS = 2_500;

/** The last sync of each user, to run them one after the other. */
const running = new Map();

const inTurn = (userId, run) => {
  const key = String(userId);
  const turn = (running.get(key) ?? Promise.resolve()).then(run);
  running.set(key, turn);
  void turn.finally(() => {
    if (running.get(key) === turn) running.delete(key);
  });
  return turn;
};

/**
 * Runs something once a user's sync is not busy, and before the next one.
 */
export const whenSyncIsIdle = async (userId, run) => {
  let failure;
  await inTurn(userId, () =>
    run().catch((error) => {
      failure = error;
    })
  );
  if (failure) throw failure;
};

const findSyncing = (userId) =>
  GoogleConnection.findOne({
    user: userId,
    status: "connected",
    isSyncing: true,
  });

const sync = async (userId) => {
  const connection = await findSyncing(userId);
  if (!connection) return;

  try {
    await pullEvents(createCalendarApi(connection), userId);
    await GoogleConnection.updateOne(
      { _id: connection._id },
      { lastSyncedAt: new Date() }
    );
  } catch (error) {
    if (!(error instanceof GoogleAccessError)) throw error;
    forgetAccessToken(connection);
    await GoogleConnection.updateOne(
      { _id: connection._id },
      { status: "expired" }
    );
  }
};

/**
 * Brings the tasks up to date with Google Calendar. Does nothing for users
 * without a connection. Never throws.
 */
export const syncTasks = (userId) =>
  inTurn(userId, () =>
    sync(userId).catch((error) =>
      console.error("Error syncing with Google Calendar:", error.message)
    )
  );

/** When each user's tasks were last synced, or at least tried to be. */
const lastTries = new Map();

/**
 * Reads recent changes from Google, but doesn't wait long for a slow answer.
 */
export const syncBeforeReading = async (userId) => {
  const key = String(userId);
  if (Date.now() - (lastTries.get(key) ?? 0) < SYNC_INTERVAL_MS) return;
  if (!(await findSyncing(userId))) return;

  lastTries.set(key, Date.now());
  let timer;
  await Promise.race([
    syncTasks(userId),
    new Promise((resolve) => {
      timer = setTimeout(resolve, MAX_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);
};
