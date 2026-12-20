import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  createBooking,
  getMyBookings,
  cancelBooking,
} from "../controllers/bookingController.js";

const router = express.Router();

router.post("/", protect, allowRoles("student", "teacher"), createBooking);
router.get("/my", protect, allowRoles("student", "teacher"), getMyBookings);
router.delete("/:id", protect, cancelBooking);

export default router;