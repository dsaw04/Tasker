import { redisClient } from "../config/redisClient.js";
import UserMetrics from "../models/userMetricsModel.js";

/**
 * Retrieves user streak, using Redis cache first.
 */
export const getUserStreak = async (userId) => {
  const cacheKey = `streak:${userId}`;
  let streak = await redisClient.get(cacheKey);
  if (streak !== null) {
    return parseInt(streak, 10);
  }

  const userMetrics = await UserMetrics.findOne({ user: userId }, "streak");
  if (!userMetrics) throw new Error("User metrics not found");

  streak = userMetrics.streak;

  await redisClient.set(cacheKey, streak, { EX: 86400 });

  return streak;
};

/**
 * Adds one point to the user's streak. Atomic, so points of tasks that are
 * finished at the same moment all count.
 */
export const incrementUserStreak = async (userId) => {
  await UserMetrics.updateOne({ user: userId }, { $inc: { streak: 1 } });
  // The next read fills it again. Writing it here could store an older number.
  await redisClient.del(`streak:${userId}`);
};

/**
 * Takes one point off the user's streak, which never goes below 0.
 */
export const decrementUserStreak = async (userId) => {
  await UserMetrics.updateOne(
    { user: userId, streak: { $gt: 0 } },
    { $inc: { streak: -1 } }
  );
  await redisClient.del(`streak:${userId}`);
};

/*
 * Creates user metrics
 */
export const createUserMetrics = async (userId, role) => {
  const userMetrics = new UserMetrics({
    user: userId,
    role: role,
  });

  await userMetrics.save();

  return userMetrics;
};
