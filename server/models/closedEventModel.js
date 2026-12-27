import mongoose from "mongoose";

/**
 * A Google Calendar event whose task was completed or deleted in Tasker. The
 * event itself stays in Google, and must not become a new task again.
 */
const closedEventSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  eventId: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
});

closedEventSchema.index({ user: 1, eventId: 1 }, { unique: true });
closedEventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("ClosedEvent", closedEventSchema);
