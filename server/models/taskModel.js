import mongoose from "mongoose";

const googleEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    calendarId: { type: String, required: true },
    link: String,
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
