import mongoose, { Document, Schema } from "mongoose";

export interface IConversation extends Document {
  participants: mongoose.Types.ObjectId[];
  lastMessage?: string;
  lastMessageAt?: Date;
  hiddenFor: mongoose.Types.ObjectId[];
  isGroup: boolean;
  groupName?: string;
  groupDescription?: string;
  groupPicture?: string;
  groupAdmin?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: [{type: Schema.Types.ObjectId, ref: "User", required: true}],
    lastMessage: {type: String, default: null},
    lastMessageAt: {type: Date, default: null},
    hiddenFor: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],
    isGroup: { type: Boolean, default: false },
    groupName: { type: String, default: null },
    groupDescription: { type: String, default: "", maxlength: 160 },
    groupPicture: { type: String, default: null },
    groupAdmin: { type: Schema.Types.ObjectId, ref: "User", default: null },
  }, {timestamps: true}
);

const Conversation = mongoose.model<IConversation>(
  "Conversation",
  conversationSchema
);

export default Conversation;