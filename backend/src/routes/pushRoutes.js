import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { subscribe, unsubscribe } from "../controllers/pushController.js";

const router = express.Router();

router.post("/subscribe", protect, subscribe);
router.post("/unsubscribe", protect, unsubscribe);

export default router;