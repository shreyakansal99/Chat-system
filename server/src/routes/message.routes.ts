import express from "express";
import { sendMessage, getMessages, clearChat, markMessagesAsRead, deleteMessage } from "../controllers/message.controller";
import { isAuthenticated } from "../middleware/isAuthenticated";
import { upload } from "../middleware/multer";
import { sendMediaMessage } from "../controllers/message.controller";


const router = express.Router();

router.post("/send", isAuthenticated, sendMessage);
router.get("/:conversationId", isAuthenticated, getMessages);
router.delete("/:conversationId/clear", isAuthenticated, clearChat);
router.patch("/:conversationId/mark-read", isAuthenticated, markMessagesAsRead);
router.post("/send-media", isAuthenticated, upload.single("file"), sendMediaMessage);
router.delete("/:messageId", isAuthenticated, deleteMessage);

export default router;