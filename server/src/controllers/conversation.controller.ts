import { Request, Response } from "express";
import Conversation from "../models/conversation.model";
import cloudinary from "../config/cloudinary";
import Message from "../models/message.model";

export const findOrCreateConversation = async (req: Request, res: Response) => {
    try {
        const { otherUserId } = req.body;
        const currentUserId = req.id;

        if (!otherUserId) {
            return res.status(400).json({ success: false, message: "otherUserId is required" });
        }

        let conversation = await Conversation.findOne({
            participants: { $all: [currentUserId, otherUserId], $size: 2 },
        }).populate("participants", "-passwordHash -verificationCodeHash -verificationCodeExpiresAt");

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [currentUserId, otherUserId],
            });
            conversation = await conversation.populate(
                "participants",
                "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
            );
        } else if (conversation.hiddenFor.some((id) => id.toString() === currentUserId)) {
            // Was previously removed by this user — un-hide it
            await Conversation.findByIdAndUpdate(conversation._id, {
                $pull: { hiddenFor: currentUserId },
            });
        }

        return res.status(200).json({ success: true, conversation });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getMyConversations = async (req: Request, res: Response) => {
    try {
        const userId = req.id;

        const conversations = await Conversation.find({
            participants: userId,
            hiddenFor: { $ne: userId },
        })
            .populate("participants", "-passwordHash -verificationCodeHash -verificationCodeExpiresAt")
            .sort({ lastMessageAt: -1, createdAt: -1 });

        // For each conversation, count unread messages (sent by the OTHER person, not yet read by me)
        const conversationsWithUnread = await Promise.all(
            conversations.map(async (conv) => {
                const unreadCount = await Message.countDocuments({
                    conversationId: conv._id,
                    senderId: { $ne: userId },
                    readBy: { $ne: userId },
                    deletedFor: { $ne: userId },
                });

                return {
                    ...conv.toObject(),
                    unreadCount,
                };
            })
        );

        return res.status(200).json({ success: true, conversations: conversationsWithUnread });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const removeConversation = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const userId = req.id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Conversation not found" });
        }

        const isParticipant = conversation.participants.some(
            (p) => p.toString() === userId
        );
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "Not authorized for this conversation" });
        }

        await Conversation.findByIdAndUpdate(conversationId, {
            $addToSet: { hiddenFor: userId },
        });

        return res.status(200).json({ success: true, message: "Conversation removed" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const createGroup = async (req: Request, res: Response) => {
    try {
        const { groupName, groupDescription, memberIds } = req.body;
        const currentUserId = req.id;

        if (!groupName?.trim()) {
            return res.status(400).json({ success: false, message: "Group name is required" });
        }

        const parsedMemberIds = typeof memberIds === "string" ? JSON.parse(memberIds) : memberIds;

        if (!Array.isArray(parsedMemberIds) || parsedMemberIds.length < 1) {
            return res.status(400).json({ success: false, message: "Select at least one member" });
        }

        const participants = [...new Set([currentUserId, ...parsedMemberIds])];

        let groupPicture: string | undefined;

        if (req.file) {
            const uploadResult = await new Promise<string>((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: "chat-app/group-pictures", resource_type: "image" },
                    (error, result) => {
                        if (error || !result) return reject(error);
                        resolve(result.secure_url);
                    }
                );
                uploadStream.end(req.file!.buffer);
            });
            groupPicture = uploadResult;
        }

        const conversation = await Conversation.create({
            participants,
            isGroup: true,
            groupName: groupName.trim(),
            groupDescription: groupDescription?.trim() || "",
            groupPicture,
            groupAdmin: currentUserId,
        });

        const populated = await conversation.populate(
            "participants",
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(201).json({ success: true, conversation: populated });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const leaveGroup = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const userId = req.id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (!conversation.isGroup) {
            return res.status(400).json({ success: false, message: "This is not a group conversation" });
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "You are not part of this group" });
        }

        conversation.participants = conversation.participants.filter(
            (p) => p.toString() !== userId
        );

        // If the admin leaves, hand admin rights to the next remaining member (if any)
        if (conversation.groupAdmin?.toString() === userId && conversation.participants.length > 0) {
            conversation.groupAdmin = conversation.participants[0];
        }

        await conversation.save();

        return res.status(200).json({ success: true, message: "You left the group" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const updateGroup = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const { groupName, groupDescription } = req.body;
        const userId = req.id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (!conversation.isGroup) {
            return res.status(400).json({ success: false, message: "This is not a group conversation" });
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "You are not part of this group" });
        }

        if (groupName !== undefined) {
            if (!groupName.trim()) {
                return res.status(400).json({ success: false, message: "Group name cannot be empty" });
            }
            conversation.groupName = groupName.trim();
        }

        if (groupDescription !== undefined) {
            if (groupDescription.length > 160) {
                return res.status(400).json({ success: false, message: "Description must be 160 characters or less" });
            }
            conversation.groupDescription = groupDescription.trim();
        }

        if (req.file) {
            const uploadResult = await new Promise<string>((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: "chat-app/group-pictures", resource_type: "image" },
                    (error, result) => {
                        if (error || !result) return reject(error);
                        resolve(result.secure_url);
                    }
                );
                uploadStream.end(req.file!.buffer);
            });
            conversation.groupPicture = uploadResult;
        }

        await conversation.save();

        const populated = await conversation.populate(
            "participants",
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(200).json({ success: true, message: "Group updated", conversation: populated });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const addMembers = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const { memberIds } = req.body;
        const userId = req.id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (!conversation.isGroup) {
            return res.status(400).json({ success: false, message: "This is not a group conversation" });
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "You are not part of this group" });
        }

        if (!Array.isArray(memberIds) || memberIds.length === 0) {
            return res.status(400).json({ success: false, message: "Select at least one member to add" });
        }

        const newParticipants = memberIds.filter(
            (id: string) => !conversation.participants.some((p) => p.toString() === id)
        );

        conversation.participants.push(...newParticipants);
        await conversation.save();

        const populated = await conversation.populate(
            "participants",
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(200).json({ success: true, message: "Members added", conversation: populated });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const removeMember = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const { memberId } = req.body;
        const userId = req.id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (!conversation.isGroup) {
            return res.status(400).json({ success: false, message: "This is not a group conversation" });
        }

        if (conversation.groupAdmin?.toString() !== userId) {
            return res.status(403).json({ success: false, message: "Only the group admin can remove members" });
        }

        if (memberId === conversation.groupAdmin.toString()) {
            return res.status(400).json({ success: false, message: "Admin cannot remove themselves this way — use Exit Group instead" });
        }

        conversation.participants = conversation.participants.filter(
            (p) => p.toString() !== memberId
        );
        await conversation.save();

        const populated = await conversation.populate(
            "participants",
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(200).json({ success: true, message: "Member removed", conversation: populated });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};