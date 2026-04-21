import { Schema, Types, model } from "mongoose";

const messageSchema = new Schema(
  {
    chat: { type: Types.ObjectId, ref: "Chat", required: true, index: true },
    sender: { type: Types.ObjectId, ref: "User", required: true },
    body: { type: String, default: "" },
    kind: {
      type: String,
      enum: ["text", "image", "file", "audio", "system", "ai"],
      default: "text"
    },
    deliveryStatus: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent"
    },
    encryptedPayload: { type: String, default: "" },
    attachment: {
      url: { type: String, default: "" },
      name: { type: String, default: "" },
      mimeType: { type: String, default: "" }
    },
    reactions: {
      type: [
        {
          emoji: { type: String, required: true },
          user: { type: Types.ObjectId, ref: "User", required: true }
        }
      ],
      default: []
    },
    readBy: {
      type: [
        {
          user: { type: Types.ObjectId, ref: "User", required: true },
          seenAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    editedAt: Date,
    deletedAt: Date
  },
  { timestamps: true }
);

messageSchema.index({ body: "text" });

export const Message = model("Message", messageSchema);

