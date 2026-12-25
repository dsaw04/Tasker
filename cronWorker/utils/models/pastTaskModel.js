import mongoose from "mongoose";

const googleEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    calendarId: { type: String, required: true },
    link: String,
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
