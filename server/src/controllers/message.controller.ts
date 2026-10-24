import { Request, Response } from "express";
import Message from "../models/message.model";
import Conversation from "../models/conversation.model";
import User from "../models/user.model";
import cloudinary from "../config/cloudinary";
import { getIO, getReceiverSocketId } from "../sockets/socket";

export const sendMessage = async (req: Request, res: Response) => {
    try {
        const { conversationId, content, replyTo } = req.body;
        const senderId = req.id;

        if (!conversationId || !content?.trim()) {
            return res.status(400).json({ success: false, message: "conversationId and content are required" });
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Conversation not found" });
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === senderId);
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "Not authorized for this conversation" });
        }

        // Find the other participant
        const receiverId = conversation.participants.find((p) => p.toString() !== senderId);

        const sender = await User.findById(senderId);
        const receiver = await User.findById(receiverId);

        const senderBlockedReceiver = sender?.blockedUsers.some((id) => id.toString() === receiverId?.toString());
        const receiverBlockedSender = receiver?.blockedUsers.some((id) => id.toString() === senderId);

        if (senderBlockedReceiver || receiverBlockedSender) {
            return res.status(403).json({ success: false, message: "You cannot message this user" });
        }

        const message = await Message.create({
            conversationId, senderId, content: content.trim(), type: "text", status: "sent", replyTo: replyTo || null,
        });

        const populatedMessage = await message.populate({
            path: "replyTo",
            select: "content senderId type fileName isDeleted",
        });


        conversation.lastMessage = content.trim();
        conversation.lastMessageAt = new Date();
        await conversation.save();

        return res.status(201).json({ success: true, message: populatedMessage });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getMessages = async (req: Request, res: Response) => {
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

        const messages = await Message.find({
            conversationId,
            deletedFor: { $ne: userId },
        }).populate({ path: "replyTo", select: "content senderId type fileName isDeleted" }).sort({ createdAt: 1 });

        return res.status(200).json({ success: true, messages });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const clearChat = async (req: Request, res: Response) => {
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

        // Hide every message in this conversation from THIS user only —
        // does not delete anything, and does not affect the other participant
        await Message.updateMany(
            { conversationId },
            { $addToSet: { deletedFor: userId } }
        );

        return res.status(200).json({ success: true, message: "Chat cleared for you" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const markMessagesAsRead = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.params;
        const readerId = req.id;

        await Message.updateMany(
            { conversationId, senderId: { $ne: readerId }, readBy: { $ne: readerId } },
            { $addToSet: { readBy: readerId } }
        );

        // For 1-on-1: if the other participant has now read it, flip status to "read"
        // For groups: only flip status to "read" once ALL other participants have read it
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
            const otherParticipants = conversation.participants.filter(
                (p) => p.toString() !== readerId
            );

            const messages = await Message.find({ conversationId, senderId: { $ne: readerId } });

            for (const message of messages) {
                const allOthersRead = otherParticipants.every((p) =>
                    message.readBy.some((r) => r.toString() === p.toString())
                );
                if (allOthersRead && message.status !== "read") {
                    message.status = "read";
                    await message.save();
                }
            }
            const io = getIO();
            if (io) {
                conversation.participants.forEach((p) => {
                    const socketId = getReceiverSocketId(p.toString());
                    if (socketId) {
                        io.to(socketId).emit("messagesReadUpdate", { conversationId });
                    }
                });
            }
        }

        return res.status(200).json({ success: true });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const sendMediaMessage = async (req: Request, res: Response) => {
    try {
        const { conversationId } = req.body;
        const senderId = req.id;

        if (!conversationId || !req.file) {
            return res.status(400).json({ success: false, message: "conversationId and a file are required" });
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Conversation not found" });
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === senderId);
        if (!isParticipant) {
            return res.status(403).json({ success: false, message: "Not authorized for this conversation" });
        }

        const receiverId = conversation.participants.find((p) => p.toString() !== senderId);
        const sender = await User.findById(senderId);
        const receiver = await User.findById(receiverId);

        const blocked =
            sender?.blockedUsers.some((id) => id.toString() === receiverId?.toString()) ||
            receiver?.blockedUsers.some((id) => id.toString() === senderId);

        if (blocked) {
            return res.status(403).json({ success: false, message: "You cannot message this user" });
        }

        const isImage = req.file.mimetype.startsWith("image/");

        const uploadResult = await new Promise<{ url: string }>((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "chat-app/messages",
                    resource_type: isImage ? "image" : "raw",
                },
                (error, result) => {
                    if (error || !result) return reject(error);
                    resolve({ url: result.secure_url });
                }
            );
            uploadStream.end(req.file!.buffer);
        });

        const message = await Message.create({
            conversationId,
            senderId,
            type: isImage ? "image" : "file",
            mediaUrl: uploadResult.url,
            fileName: req.file.originalname,
            status: "sent",
        });

        conversation.lastMessage = isImage ? "Photo" : `File: ${req.file.originalname}`;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        return res.status(201).json({ success: true, message });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const deleteMessage = async (req: Request, res: Response) => {
    try {
        const { messageId } = req.params;
        const userId = req.id;

        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ success: false, message: "Message not found" });
        }

        if (message.senderId.toString() !== userId) {
            return res.status(403).json({ success: false, message: "You can only delete your own messages" });
        }

        // Rule 1: can't delete if already read
        if (message.status === "read" || message.readBy.length > 0) {
            return res.status(403).json({ success: false, message: "Can't delete a message that has already been read" });
        }

        // Rule 2: can only delete if it's among the last 5 messages in the conversation
        const recentMessages = await Message.find({ conversationId: message.conversationId })
            .sort({ createdAt: -1 })
            .limit(5)
            .select("_id");

        const isWithinLastFive = recentMessages.some(
            (m) => m._id.toString() === messageId
        );

        if (!isWithinLastFive) {
            return res.status(403).json({ success: false, message: "You can only delete recent messages" });
        }

        message.content = "This message was deleted";
        message.mediaUrl = undefined;
        message.fileName = undefined;
        message.type = "text";
        message.isDeleted = true;
        await message.save();

        return res.status(200).json({
            success: true,
            messageId,
            conversationId: message.conversationId.toString(),
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};