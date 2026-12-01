import mongoose from "mongoose";

// A staff member who can sign in to the admin panel.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    // Always saved in lowercase, and unique: MongoDB refuses a second account with the same email.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    // Never the real password: only its scrypt hash (see utils/auth.js → hashPassword).
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const User = mongoose.models.User || mongoose.model("User", userSchema);
