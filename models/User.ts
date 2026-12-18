import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

export interface IUser extends Document {
  name: string;
  email: string;
  /** Missing for accounts created with Google. */
  password?: string;
  googleId?: string;
  /** The person proved they own the email, by signing in with Google */
  emailVerified?: boolean;
  /** Missing means the default plan */
  planId?: mongoose.Types.ObjectId;
  planAssignedAt?: Date;
  /** Why an admin gave this plan, e.g. the deal agreed */
  planNote?: string;
  /** SHA-256 of the latest password reset link's token; the token itself is only emailed */
  passwordResetTokenHash?: string;
  passwordResetExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    planId: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
    },
    planAssignedAt: {
      type: Date,
    },
    planNote: {
      type: String,
      trim: true,
    },
    passwordResetTokenHash: {
      type: String,
      index: true,
      sparse: true,
    },
    passwordResetExpires: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const User = defineModel<Model<IUser>>("User", UserSchema);

export default User;

