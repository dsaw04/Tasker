import mongoose from "mongoose";

export const MAX_NOTES_LENGTH = 5000;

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

const taskSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, "Task description is required"],
      trim: true,
    },
    // Plain text. For tasks from Google, the description of the event.
    notes: {
      type: String,
      default: "",
      maxlength: MAX_NOTES_LENGTH,
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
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
      index: true,
    },
    isOverdue: {
      type: Boolean,
      default: false,
    },
    // Restored after it was completed: finishing it again adds no second point.
    isCountedInStreak: {
      type: Boolean,
      default: false,
    },
    // The Google Calendar event that the task was made from, and follows.
    googleEvent: {
      type: googleEventSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index(
  { user: 1, description: 1, date: 1 },
  { unique: true, partialFilterExpression: { date: { $exists: true } } }
);

export default mongoose.model("Task", taskSchema);
