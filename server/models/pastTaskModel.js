import mongoose from "mongoose";

const googleEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    calendarId: { type: String, required: true },
    link: String,
    // Null for events that take all day.
    startsAt: { type: Date, default: null },
    // Who the invite is from, and the answer to it. Null for other events.
    organizer: { type: String, default: null },
    reply: {
      type: String,
      enum: [null, "needsAction", "accepted", "tentative", "declined"],
      default: null,
    },
    // Set when it was declined in Tasker, where that can be undone for a while.
    declinedAt: { type: Date, default: null },
  },
  { _id: false }
);

/**
 * A completed or deleted task. It keeps the _id it had as a task, and lives in
 * its own collection so that anything reading tasks only sees open ones.
 */
const pastTaskSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true,
  },
  notes: {
    type: String,
    default: "",
  },
  date: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ["to-do", "check-in"],
    default: "to-do",
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  outcome: {
    type: String,
    enum: ["completed", "deleted"],
    required: true,
  },
  closedAt: {
    type: Date,
    required: true,
  },
  // Whether it earned a point that is still part of the current streak.
  isCountedInStreak: {
    type: Boolean,
    default: false,
  },
  // The Google Calendar event that the task was made from, and follows.
  googleEvent: {
    type: googleEventSchema,
    default: null,
  },
  // Null means that it is kept until the user deletes it.
  expiresAt: {
    type: Date,
    default: null,
  },
});

pastTaskSchema.index({ user: 1, closedAt: -1 });
// MongoDB permanently deletes the task by itself once expiresAt has passed.
pastTaskSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("PastTask", pastTaskSchema);
