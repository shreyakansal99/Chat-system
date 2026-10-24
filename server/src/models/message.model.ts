import mongoose, { Document, Schema } from "mongoose";

export type MessageStatus = "sent" | "delivered" | "read";
export type MessageType = "text" | "image" | "file";

export interface IMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  content: string;
  type: MessageType;
  status: MessageStatus;
  readBy: mongoose.Types.ObjectId[];
  mediaUrl?: string;
  fileName?: string;
  isDeleted: boolean;
  replyTo?: mongoose.Types.ObjectId;
  deletedFor: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true},
    senderId: {type: Schema.Types.ObjectId, ref: "User", required: true, index: true},
    content: {type: String, trim: true, default: ""},
    type: {type: String, enum: ["text", "image", "file"], default: "text", required: true},
    status: {type: String, enum: ["sent", "delivered", "read"], default: "sent", required: true},
    readBy: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],
    mediaUrl: {type: String, default: null},
    fileName: {type: String, default: null},
    isDeleted: { type: Boolean, default: false },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message", default: null },
    deletedFor: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],
  }, {timestamps: true}
);

const Message = mongoose.model<IMessage>("Message", messageSchema);

export default Message;