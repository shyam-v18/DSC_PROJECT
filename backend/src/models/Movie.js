import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    posterUrl: { type: String, default: "" },
    trailerUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Movie", movieSchema);