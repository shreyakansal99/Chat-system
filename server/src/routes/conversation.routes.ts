import express from "express";
import { findOrCreateConversation, getMyConversations, removeConversation, createGroup, 
    leaveGroup, updateGroup, addMembers, removeMember } from "../controllers/conversation.controller";
import { isAuthenticated } from "../middleware/isAuthenticated";
import { upload } from "../middleware/multer";

const router = express.Router();

router.post("/find-or-create", isAuthenticated, findOrCreateConversation);
router.get("/my-conversations", isAuthenticated, getMyConversations);
router.delete("/:conversationId/remove", isAuthenticated, removeConversation);
router.post("/create-group", isAuthenticated, upload.single("groupPicture"), createGroup);
router.post("/:conversationId/leave", isAuthenticated, leaveGroup);
router.put("/:conversationId/update-group", isAuthenticated, upload.single("groupPicture"), updateGroup);
router.post("/:conversationId/add-members", isAuthenticated, addMembers);
router.post("/:conversationId/remove-member", isAuthenticated, removeMember);

export default router;