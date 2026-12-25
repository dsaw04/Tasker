import mongoose from "mongoose";

const calendarSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    // Whether its events become tasks.
    isShown: { type: Boolean, required: true },
  },
  { _id: false }
);

const googleConnectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    // Expired means that the user has to connect again.
    status: {
      type: String,
      enum: ["connected", "expired"],
      required: true,
    },
    // The Google account, which can differ from the one used for Tasker.
    email: {
      type: String,
      required: true,
    },
    // Encrypted, see google/tokenCipher.js.
    refreshToken: {
      type: String,
      required: true,
    },
    // Those in the Google account, as of the last sync.
    calendars: [calendarSchema],
    isSyncing: {
      type: Boolean,
      default: true,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("GoogleConnection", googleConnectionSchema);
