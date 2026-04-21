import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: "" },
    statusMessage: { type: String, default: "Available for good conversations" },
    personality: {
      type: String,
      enum: ["supportive", "fun", "serious"],
      default: "supportive"
    },
    lastSeenAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const User = model("User", userSchema);

