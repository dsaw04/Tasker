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
  const result = await inTurn(userId, () =>
    run().catch((error) => {
      failure = error;
    })
  );
  if (failure) throw failure;
  return result;
};

//Remembers it when the access turns out to be gone. Still throws then.
const useConnection = async (connection, run) => {
  try {
    return await run(connection);
  } catch (error) {
    if (error instanceof GoogleAccessError) {
      forgetAccessToken(connection);
      await GoogleConnection.updateOne(
        { _id: connection._id },
        { status: "expired" }
      );
    }
    throw error;
  }
};

/**
 * Does something in Google for a user, in between two syncs. Returns undefined
 * without doing it if there is no working connection.
 */
export const runWithConnection = (userId, run) =>
  whenSyncIsIdle(userId, async () => {
    const connection = await GoogleConnection.findOne({
      user: userId,
      status: "connected",
    });
    return connection ? useConnection(connection, run) : undefined;
  });

const findSyncing = (userId) =>
  GoogleConnection.findOne({
    user: userId,
    status: "connected",
    isSyncing: true,
  });

const sync = async (userId) => {
  const connection = await findSyncing(userId);
  if (!connection) return;

  await useConnection(connection, () =>
    pullEvents(createCalendarApi(connection), connection)
  );
  await GoogleConnection.updateOne(
    { _id: connection._id },
    { lastSyncedAt: new Date() }
  );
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
  const isRecent = Date.now() - (lastTries.get(key) ?? 0) < SYNC_INTERVAL_MS;
  // One that is busy now can be about a calendar that was just ticked.
  if (isRecent && !running.has(key)) return;
  if (!(await findSyncing(userId))) return;

  if (!isRecent) lastTries.set(key, Date.now());
  let timer;
  await Promise.race([
    isRecent ? running.get(key) : syncTasks(userId),
    new Promise((resolve) => {
      timer = setTimeout(resolve, MAX_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);
};
