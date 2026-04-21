import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { verifyToken } from "../lib/jwt";
import { Chat } from "../models/Chat";
import { Message } from "../models/Message";

const onlineUsers = new Map<string, string>();

export function createSocketServer(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: "*"
    }
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token as string;
      socket.data.user = verifyToken(token);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const user = socket.data.user as { id: string; name: string };
    onlineUsers.set(user.id, socket.id);

    const chats = await Chat.find({ "members.user": user.id }).select("_id");
    chats.forEach((chat) => socket.join(chat.id));

    io.emit("presence:changed", {
      userId: user.id,
      status: "online"
    });

    socket.on("chat:join", (chatId: string) => {
      socket.join(chatId);
    });

    socket.on("message:send", async ({ chatId, message }) => {
      socket.to(chatId).emit("message:new", message);
      await Chat.findByIdAndUpdate(chatId, { updatedAt: new Date() });
    });

    socket.on("message:delivered", async ({ messageId, chatId }) => {
      await Message.findByIdAndUpdate(messageId, { deliveryStatus: "delivered" });
      socket.to(chatId).emit("message:status", { messageId, status: "delivered" });
    });

    socket.on("message:seen", ({ messageId, chatId, userId }) => {
      socket.to(chatId).emit("message:status", { messageId, status: "seen", userId });
    });

    socket.on("typing:start", ({ chatId }) => {
      socket.to(chatId).emit("typing:update", { chatId, userId: user.id, active: true });
    });

    socket.on("typing:stop", ({ chatId }) => {
      socket.to(chatId).emit("typing:update", { chatId, userId: user.id, active: false });
    });

    socket.on("message:reaction", ({ chatId, message }) => {
      socket.to(chatId).emit("message:updated", message);
    });

    socket.on("message:updated", ({ chatId, message }) => {
      socket.to(chatId).emit("message:updated", message);
    });

    socket.on("disconnect", () => {
      onlineUsers.delete(user.id);
      io.emit("presence:changed", {
        userId: user.id,
        status: "offline"
      });
    });
  });

  return io;
}

