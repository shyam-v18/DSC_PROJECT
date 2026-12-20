import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  createShow,
  getShows,
  getShowById,
  updateShow,
  deleteShow,
  updateReservedSeats,
} from "../controllers/showController.js";

const router = express.Router();

router.get("/", protect, getShows);
router.get("/:id", protect, getShowById);
router.post("/", protect, allowRoles("admin"), createShow);
router.put("/:id", protect, allowRoles("admin"), updateShow);
router.delete("/:id", protect, allowRoles("admin"), deleteShow);
router.put("/:id/seats", protect, allowRoles("admin"), updateReservedSeats);

export default router;