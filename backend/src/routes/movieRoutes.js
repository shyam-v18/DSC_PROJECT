import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  createMovie,
  getMovies,
  updateMovie,
  deleteMovie,
} from "../controllers/movieController.js";

const router = express.Router();

router.get("/", protect, getMovies);
router.post("/", protect, allowRoles("admin"), createMovie);
router.put("/:id", protect, allowRoles("admin"), updateMovie);
router.delete("/:id", protect, allowRoles("admin"), deleteMovie);

export default router;