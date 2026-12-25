import mongoose from "mongoose";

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
