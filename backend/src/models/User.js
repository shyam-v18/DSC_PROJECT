import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    role: {
      type: String,
      enum: ["student", "teacher", "admin"],
      default: "student",
    },
    year: { type: String, default: "", trim: true },
    course: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);