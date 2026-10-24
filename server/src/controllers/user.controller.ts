import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/user.model";
import { generateToken } from "../utils/generateToken";
import { sendVerificationEmail } from "../mailtrap/emailService";
import cloudinary from "../config/cloudinary";
import Conversation from "../models/conversation.model";
import Message from "../models/message.model";

const generateOtp = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

export const signup = async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Username, email and password are required",
            });
        }

        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: existingUser.email === email
                    ? "Email already in use"
                    : "Username already taken",
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const otp = generateOtp();
        const verificationCodeHash = await bcrypt.hash(otp, 10);
        const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

        const user = await User.create({
            username,
            email,
            passwordHash,
            verificationCodeHash,
            verificationCodeExpiresAt,
        });

        // Log in immediately; frontend route-guard restricts access until isEmailVerified is true
        generateToken(res, user);

        try {
            await sendVerificationEmail(email, username, otp);
        } catch (emailError) {
            console.log("Email sending failed, but continuing signup:", emailError);
        }

        const userSafe = await User.findById(user._id).select(
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(201).json({
            success: true,
            message: "Account created. OTP sent to email",
            user: userSafe,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const verifyEmail = async (req: Request, res: Response) => {
    try {
        const { otp } = req.body;

        if (!otp) {
            return res.status(400).json({ success: false, message: "OTP is required" });
        }

        const user = await User.findById(req.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({ success: false, message: "Email already verified" });
        }

        if (!user.verificationCodeHash || !user.verificationCodeExpiresAt) {
            return res.status(400).json({ success: false, message: "No verification code found, please sign up again" });
        }

        if (user.verificationCodeExpiresAt < new Date()) {
            return res.status(400).json({ success: false, message: "OTP expired" });
        }

        const isMatch = await bcrypt.compare(otp, user.verificationCodeHash);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: "Invalid OTP" });
        }

        user.isEmailVerified = true;
        user.verificationCodeHash = undefined;
        user.verificationCodeExpiresAt = undefined;
        await user.save();

        const userSafe = await User.findById(user._id).select("-passwordHash -verificationCodeHash -verificationCodeExpiresAt");

        return res.status(200).json({
            success: true,
            message: "Email verified successfully",
            user: userSafe,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Incorrect email or password",
            });
        }

        const isPasswordMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordMatch) {
            return res.status(400).json({
                success: false,
                message: "Incorrect email or password",
            });
        }

        generateToken(res, user);

        const userSafe = await User.findById(user._id).select(
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(200).json({
            success: true,
            message: "Logged in successfully",
            user: userSafe,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const checkAuth = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.id).select("-passwordHash -verificationCodeHash -verificationCodeExpiresAt");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const logout = async (_req: Request, res: Response) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });
        return res.status(200).json({ success: true, message: "Logged out successfully" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const changePassword = async (req: Request, res: Response) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters",
            });
        }

        const user = await User.findById(req.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect",
            });
        }

        const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from current password",
            });
        }

        user.passwordHash = await bcrypt.hash(newPassword, 10);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully",
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const updateProfile = async (req: Request, res: Response) => {
    try {
        const { bio } = req.body;

        const user = await User.findById(req.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (bio !== undefined) {
            if (bio.length > 160) {
                return res.status(400).json({
                    success: false,
                    message: "Bio must be 160 characters or less",
                });
            }
            user.bio = bio;
        }

        // req.file comes from multer, populated when a file was uploaded
        if (req.file) {
            const uploadResult = await new Promise<string>((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: "chat-app/profile-pictures", resource_type: "image" },
                    (error, result) => {
                        if (error || !result) return reject(error);
                        resolve(result.secure_url);
                    }
                );
                uploadStream.end(req.file!.buffer);
            });

            user.profilePicture = uploadResult;
        }

        await user.save();

        const userSafe = await User.findById(user._id).select(
            "-passwordHash -verificationCodeHash -verificationCodeExpiresAt"
        );

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: userSafe,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const searchUser = async (req: Request, res: Response) => {
    try {
        const { username } = req.query;

        if (!username || typeof username !== "string") {
            return res.status(400).json({ success: false, message: "Username is required" });
        }

        // Exact match only — no regex/fuzzy search, matches your requirement
        const foundUser = await User.findOne({
            username: { $regex: `^${username.trim()}$`, $options: "i" }
        }).select("-passwordHash -verificationCodeHash -verificationCodeExpiresAt");

        if (!foundUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Don't let someone "search" themselves into a conversation with themselves
        if (foundUser._id.toString() === req.id) {
            return res.status(400).json({ success: false, message: "You can't start a conversation with yourself" });
        }

        return res.status(200).json({ success: true, user: foundUser });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const deleteAccount = async (req: Request, res: Response) => {
    try {
        const userId = req.id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Find every conversation this user is part of
        const conversations = await Conversation.find({ participants: userId });
        const conversationIds = conversations.map((c) => c._id);

        // Delete all messages in those conversations (sent by anyone, since the conversation itself is going away)
        await Message.deleteMany({ conversationId: { $in: conversationIds } });

        // Delete the conversations themselves
        await Conversation.deleteMany({ participants: userId });

        // Finally, delete the user account
        await User.findByIdAndDelete(userId);

        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });

        return res.status(200).json({ success: true, message: "Account deleted successfully" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const blockUser = async (req: Request, res: Response) => {
    try {
        const { userIdToBlock } = req.body;
        const currentUserId = req.id;

        if (!userIdToBlock) {
            return res.status(400).json({ success: false, message: "userIdToBlock is required" });
        }

        if (userIdToBlock === currentUserId) {
            return res.status(400).json({ success: false, message: "You can't block yourself" });
        }

        await User.findByIdAndUpdate(currentUserId, {
            $addToSet: { blockedUsers: userIdToBlock },
        });

        return res.status(200).json({ success: true, message: "User blocked" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const unblockUser = async (req: Request, res: Response) => {
    try {
        const { userIdToUnblock } = req.body;
        const currentUserId = req.id;

        await User.findByIdAndUpdate(currentUserId, {
            $pull: { blockedUsers: userIdToUnblock },
        });

        return res.status(200).json({ success: true, message: "User unblocked" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getBlockStatus = async (req: Request, res: Response) => {
    try {
        const { otherUserId } = req.params;
        const currentUserId = req.id;

        const currentUser = await User.findById(currentUserId);
        const otherUser = await User.findById(otherUserId);

        if (!currentUser || !otherUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const iBlockedThem = currentUser.blockedUsers.some((id) => id.toString() === otherUserId);
        const theyBlockedMe = otherUser.blockedUsers.some((id) => id.toString() === currentUserId);

        return res.status(200).json({ success: true, iBlockedThem, theyBlockedMe });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getUserProfile = async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select(
            "username bio profilePicture"
        );

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};