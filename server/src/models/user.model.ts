import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  username: string;
  email: string;
  passwordHash: string;
  isEmailVerified: boolean;
  verificationCodeHash?: string;
  verificationCodeExpiresAt?: Date;
  bio?: string;
  profilePicture?: string;
  blockedUsers: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
    username: {type: String, required: true, unique: true, index: true, trim: true},
    email: {type: String, required: true, unique: true, index: true, lowercase: true, trim: true},
    passwordHash: {type: String, required: true },
    isEmailVerified: {type: Boolean, default: false},
    verificationCodeHash: {type: String, default: null},
    verificationCodeExpiresAt: {type: Date, default: null},
    bio: {type: String, default: "", maxlength: 160},
    profilePicture: {type: String, default: ""},
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],
  }, {timestamps: true}
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;