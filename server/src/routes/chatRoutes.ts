import { Router } from "express";
import multer from "multer";
import {
  addReaction,
  aiReply,
  createChat,
  deleteMessage,
  editMessage,
  getMessages,
  listChats,
  markSeen,
  searchMessages,
  sendMessage,
  smartReplies,
  uploadAttachment
} from "../controllers/chatController";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const upload = multer({ dest: "uploads/" });

router.use(requireAuth);
router.get("/", asyncHandler(listChats));
router.post("/", asyncHandler(createChat));
router.get("/search", asyncHandler(searchMessages));
router.post("/upload", upload.single("file"), asyncHandler(uploadAttachment));
router.get("/:chatId/messages", asyncHandler(getMessages));
router.post("/:chatId/messages", asyncHandler(sendMessage));
router.post("/:chatId/ai-reply", asyncHandler(aiReply));
router.post("/smart-replies", asyncHandler(smartReplies));
router.patch("/messages/:messageId", asyncHandler(editMessage));
router.delete("/messages/:messageId", asyncHandler(deleteMessage));
router.post("/messages/:messageId/reactions", asyncHandler(addReaction));
router.post("/messages/:messageId/seen", asyncHandler(markSeen));

export default router;

