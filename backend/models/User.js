// backend/models/User.js
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['STUDENT', 'TEACHER', 'ADMIN'],
      required: true,
    },
    gender: {
      type: String,
      enum: ['MALE', 'FEMALE', null],
      default: null,
    },
    branch: { type: String, default: null, uppercase: true, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---- instance methods ----------------------------------------------- */

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    gender: this.gender,
    branch: this.branch,
    createdAt: this.createdAt,
  };
};

/* ---- static helpers ------------------------------------------------- */

userSchema.statics.hashPassword = async function (plain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
};

export default mongoose.model('User', userSchema);