import Task from "./models/taskModel.js";
import User from "./models/userModel.js";
import { getDailyEmailWindow } from "./dailyEmailWindow.js";

/**
 * Fetches the users whose daily email should go out now, with their tasks for
 * the 24 hours after it. Guests never get one.
 * @returns {Array} - Users can have no tasks, in which case there is no email.
 */
export const getDueDailyEmails = async (now = new Date()) => {
  // Lean, as defaults such as createdAt would hide that a value is missing.
  const users = await User.find(
    {
      role: { $ne: "guest" },
      email: { $type: "string" },
      "settings.dailyEmail.isEnabled": { $ne: false },
    },
    "email username createdAt settings.dailyEmail dailyEmailHandledAt"
  ).lean();

  const emails = [];
  for (const user of users) {
    try {
      const window = getDailyEmailWindow(user, now);
      if (!window) continue;

      const tasks = await Task.find({
        user: user._id,
        date: { $gte: window.start, $lt: window.end },
        // Invites that weren't accepted are no tasks.
        "googleEvent.reply": { $nin: ["needsAction", "declined"] },
      })
        .sort({ date: 1 })
        .lean();

      emails.push({
        userId: user._id,
        email: user.email,
        username: user.username,
        timeZone: user.settings?.dailyEmail?.timeZone ?? "UTC",
        tasks: tasks.map(({ _id, description, date, status }) => ({
          id: _id,
          description,
          date,
          status,
        })),
      });
    } catch (error) {
      // One user's settings shouldn't keep everyone else from their email.
      console.error(`Error preparing daily email of user ${user._id}:`, error);
    }
  }
  return emails;
};

/**
 * Remembers that the email was taken care of, so the next run doesn't repeat it.
 */
export const markDailyEmailHandled = (userId, now) =>
  User.updateOne({ _id: userId }, { $set: { dailyEmailHandledAt: now } });
