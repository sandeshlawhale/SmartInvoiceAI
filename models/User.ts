import { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

export interface IUser extends Document {
  name: string;
  email: string;
  /** Missing for accounts created with Google. */
  password?: string;
  googleId?: string;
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
  },
  {
    timestamps: true,
  }
);

const User = defineModel<Model<IUser>>("User", UserSchema);

export default User;

