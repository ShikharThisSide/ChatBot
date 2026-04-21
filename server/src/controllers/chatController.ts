import type { Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Chat } from "../models/Chat";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { generateAiReply, generateSmartReplies } from "../services/aiService";
import type { AuthenticatedRequest } from "../types/express";

const createChatSchema = z.object({
  type: z.enum(["direct", "group", "ai"]),
  memberIds: z.array(z.string()).default([]),
  title: z.string().optional(),
  personality: z.enum(["supportive", "fun", "serious"]).optional()
});

const messageSchema = z.object({
  body: z.string().min(1).max(4000),
  kind: z.enum(["text", "image", "file", "audio"]).default("text"),
  encryptedPayload: z.string().optional(),
  attachment: z
    .object({
      url: z.string(),
      name: z.string(),
      mimeType: z.string()
    })
    .optional()
});

export async function listChats(req: AuthenticatedRequest, res: Response) {
  const chats = await Chat.find({ "members.user": req.user?.id })
    .populate("lastMessageId")
    .populate("members.user", "name email avatar lastSeenAt statusMessage")
    .sort({ updatedAt: -1 });

  res.json(chats);
}

export async function createChat(req: AuthenticatedRequest, res: Response) {
  const { type, memberIds, title, personality } = createChatSchema.parse(req.body);
  const uniqueMembers = Array.from(new Set([req.user!.id, ...memberIds]));
  const members = uniqueMembers.map((id, index) => ({
    user: id,
    role: index === 0 ? "owner" : "member"
  }));

  const chat = await Chat.create({
    type,
    title:
      type === "ai"
        ? "Nova AI"
        : title || (type === "group" ? "New Circle" : undefined),
    members,
    aiConfig: {
      enabled: type === "ai",
      personality: personality || "supportive"
    }
  });

  const hydrated = await Chat.findById(chat.id).populate(
    "members.user",
    "name email avatar lastSeenAt statusMessage"
  );

  res.status(201).json(hydrated);
}

export async function getMessages(req: AuthenticatedRequest, res: Response) {
  const { chatId } = req.params;
  const cursor = req.query.cursor as string | undefined;
  const limit = Number(req.query.limit || 30);

  const query = {
    chat: chatId,
    ...(cursor ? { createdAt: { $lt: new Date(cursor) } } : {})
  };

  const messages = await Message.find(query)
    .populate("sender", "name avatar email")
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json(messages.reverse());
}

export async function sendMessage(req: AuthenticatedRequest, res: Response) {
  const { chatId } = req.params;
  const payload = messageSchema.parse(req.body);

  const message = await Message.create({
    chat: chatId,
    sender: req.user!.id,
    ...payload,
    readBy: [{ user: req.user!.id, seenAt: new Date() }]
  });

  await Chat.findByIdAndUpdate(chatId, { lastMessageId: message.id, updatedAt: new Date() });
  const hydrated = await Message.findById(message.id).populate("sender", "name avatar email");

  res.status(201).json(hydrated);
}

export async function editMessage(req: AuthenticatedRequest, res: Response) {
  const { messageId } = req.params;
  const { body } = z.object({ body: z.string().min(1).max(4000) }).parse(req.body);
  const message = await Message.findOneAndUpdate(
    { _id: messageId, sender: req.user!.id },
    { body, editedAt: new Date() },
    { new: true }
  ).populate("sender", "name avatar email");

  res.json(message);
}

export async function deleteMessage(req: AuthenticatedRequest, res: Response) {
  const { messageId } = req.params;
  await Message.findOneAndUpdate(
    { _id: messageId, sender: req.user!.id },
    { body: "Message deleted", deletedAt: new Date() }
  );
  res.status(204).send();
}

export async function addReaction(req: AuthenticatedRequest, res: Response) {
  const { messageId } = req.params;
  const { emoji } = z.object({ emoji: z.string().min(1).max(6) }).parse(req.body);
  const message = await Message.findById(messageId);

  if (!message) {
    return res.status(404).json({ message: "Message not found." });
  }

  const existing = message.reactions.find(
    (entry) => String(entry.user) === req.user!.id && entry.emoji === emoji
  );

  if (existing) {
    message.set(
      "reactions",
      message.reactions.filter(
        (entry) => !(String(entry.user) === req.user!.id && entry.emoji === emoji)
      )
    );
  } else {
    message.reactions.push({
      emoji,
      user: new mongoose.Types.ObjectId(req.user!.id)
    });
  }

  await message.save();
  const hydrated = await Message.findById(message.id).populate("sender", "name avatar email");
  res.json(hydrated);
}

export async function markSeen(req: AuthenticatedRequest, res: Response) {
  const { messageId } = req.params;
  const message = await Message.findById(messageId);

  if (!message) {
    return res.status(404).json({ message: "Message not found." });
  }

  if (!message.readBy.some((entry) => String(entry.user) === req.user!.id)) {
    message.readBy.push({
      user: new mongoose.Types.ObjectId(req.user!.id),
      seenAt: new Date()
    });
    message.deliveryStatus = "seen";
    await message.save();
  }

  const hydrated = await Message.findById(message.id).populate("sender", "name avatar email");
  res.json(hydrated);
}

export async function searchMessages(req: AuthenticatedRequest, res: Response) {
  const query = String(req.query.q || "");
  const results = await Message.find({
    $text: { $search: query }
  })
    .populate("sender", "name avatar email")
    .sort({ createdAt: -1 })
    .limit(20);

  res.json(results);
}

export async function uploadAttachment(req: AuthenticatedRequest, res: Response) {
  const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;

  if (!file) {
    return res.status(400).json({ message: "No file uploaded." });
  }

  res.json({
    url: `/uploads/${file.filename}`,
    name: file.originalname,
    mimeType: file.mimetype
  });
}

export async function aiReply(req: AuthenticatedRequest, res: Response) {
  const { chatId } = req.params;
  const { message } = z.object({ message: z.string().min(1) }).parse(req.body);

  const chat = await Chat.findById(chatId);

  if (!chat?.aiConfig?.enabled) {
    return res.status(400).json({ message: "This chat is not AI-enabled." });
  }

  const recentMessages = await Message.find({ chat: chatId }).sort({ createdAt: -1 }).limit(10);
  const history = recentMessages.reverse().map((item) => ({
    role: item.kind === "ai" ? ("assistant" as const) : ("user" as const),
    content: item.body
  }));

  const reply = await generateAiReply({
    message,
    history,
    personality: chat.aiConfig.personality
  });

  const aiUser = await ensureAiSystemUser();
  const stored = await Message.create({
    chat: chatId,
    sender: aiUser._id,
    body: reply,
    kind: "ai",
    deliveryStatus: "seen"
  });

  await Chat.findByIdAndUpdate(chatId, { lastMessageId: stored.id, updatedAt: new Date() });
  const hydrated = await Message.findById(stored.id).populate("sender", "name avatar email");

  res.json(hydrated);
}

export async function smartReplies(req: AuthenticatedRequest, res: Response) {
  const { text } = z.object({ text: z.string().min(1) }).parse(req.body);
  const replies = await generateSmartReplies(text);
  res.json(replies);
}

async function ensureAiSystemUser() {
  const existing = await User.findOne({ email: "nova@pulsechat.ai" });
  if (existing) return existing;

  return User.create({
    name: "Nova AI",
    email: "nova@pulsechat.ai",
    passwordHash: "ai-system-user",
    avatar: "https://api.dicebear.com/9.x/bottts/svg?seed=Nova",
    statusMessage: "Emotionally aware AI companion"
  });
}
