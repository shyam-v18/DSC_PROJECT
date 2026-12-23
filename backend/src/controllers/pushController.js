import * as webpush from "web-push";
import PushSubscription from "../models/PushSubscription.js";
import User from "../models/User.js";

/* ---- Lazy VAPID setup: called right before we send ---- */
let vapidConfigured = false;

function ensureVapidConfigured() {
  if (vapidConfigured) return;

  const subject = process.env.VAPID_SUBJECT;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;

  if (!subject || !pub || !priv) {
    throw new Error(
      "Missing VAPID env vars. Add VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY to backend/.env"
    );
  }

  webpush.setVapidDetails(subject, pub, priv);
  vapidConfigured = true;
}

/* ========================================================
   Save subscription for the logged-in user
   POST /api/push/subscribe
   ======================================================== */
export const subscribe = async (req, res) => {
  try {
    const { subscription } = req.body;

    if (
      !subscription ||
      !subscription.endpoint ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return res.status(400).json({ message: "Invalid subscription payload" });
    }

    await PushSubscription.findOneAndUpdate(
      { user: req.user.id, "subscription.endpoint": subscription.endpoint },
      { user: req.user.id, subscription },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: "Subscribed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/* ========================================================
   Remove subscription
   POST /api/push/unsubscribe
   ======================================================== */
export const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({ message: "Endpoint is required" });
    }

    await PushSubscription.deleteOne({
      user: req.user.id,
      "subscription.endpoint": endpoint,
    });

    res.json({ message: "Unsubscribed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/* ========================================================
   Send push notification to users matching show audience
   Called from showController.createShow
   ======================================================== */
export const sendShowNotification = async (show, movieTitle) => {
  try {
    /* ---- Lazy VAPID init here so dotenv has already loaded ---- */
    ensureVapidConfigured();

    const audiences = Array.isArray(show.audiences) ? show.audiences : [];
    const years = Array.isArray(show.years) ? show.years : [];
    const courses = Array.isArray(show.courses) ? show.courses : [];

    if (audiences.length === 0) return;

    /* ---- 1. Find target users by audience ---- */
    const allUsers = await User.find({ role: { $in: ["student", "teacher"] } });

    const targetUsers = allUsers.filter((user) => {
      if (audiences.includes("girls") && user.gender === "female") return true;

      if (audiences.includes("boys") && user.gender === "male") {
        if (years.includes(user.year) && courses.includes(user.course)) return true;
      }

      if (audiences.includes("teachers") && user.role === "teacher") return true;

      if (audiences.includes("students")) {
        if (years.includes(user.year) && courses.includes(user.course)) return true;
      }

      return false;
    });

    if (targetUsers.length === 0) return;

    /* ---- 2. Get push subscriptions for those users ---- */
    const userIds = targetUsers.map((u) => u._id);
    const subscriptions = await PushSubscription.find({ user: { $in: userIds } });

    if (subscriptions.length === 0) return;

    /* ---- 3. Build payload ---- */
    const payload = JSON.stringify({
      title: "🎬 New Show Added!",
      body: `${movieTitle} on ${new Date(show.date).toLocaleDateString()} at ${show.time}`,
      icon: "/notification-icon.png",
      url: `/booking/${show._id}`,
    });

    /* ---- 4. Send to every subscription ---- */
    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(sub.subscription, payload);
        } catch (error) {
          const code = error?.statusCode;
          if (code === 410 || code === 404) {
            await PushSubscription.deleteOne({ _id: sub._id });
          } else {
            console.error("Push send error:", code, error?.body || error?.message);
          }
        }
      })
    );
  } catch (error) {
    console.error("Error in sendShowNotification:", error);
  }
};