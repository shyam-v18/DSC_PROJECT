import mongoose from "mongoose";

const showSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },

    /* ---- audience targeting (multi) ---- */
    audiences: {
      type: [String],
      enum: ["boys", "girls", "teachers", "students"], // "students" kept for legacy
      default: [],
    },
    years: { type: [String], default: [] },
    courses: { type: [String], default: [] },

    /* ---- legacy single field (read-only support) ---- */
    audience: { type: String, default: "" },

    reservedSeats: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Show", showSchema);