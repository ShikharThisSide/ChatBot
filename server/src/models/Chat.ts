import { Schema, model, Types } from "mongoose";

const memberSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "member"], default: "member" },
    joinedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const chatSchema = new Schema(
  {
    type: { type: String, enum: ["direct", "group", "ai"], required: true },
    title: { type: String, trim: true },
    description: { type: String, default: "" },
    avatar: { type: String, default: "" },
    members: { type: [memberSchema], default: [] },
    lastMessageId: { type: Types.ObjectId, ref: "Message" },
    aiConfig: {
      enabled: { type: Boolean, default: false },
      personality: {
        type: String,
        enum: ["supportive", "fun", "serious"],
        default: "supportive"
      }
    }
  },
  { timestamps: true }
);

export const Chat = model("Chat", chatSchema);

