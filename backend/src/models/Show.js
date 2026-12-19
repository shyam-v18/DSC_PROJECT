import mongoose from "mongoose";

const showSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    batch: { type: String, required: true },
    reservedSeats: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Show", showSchema);