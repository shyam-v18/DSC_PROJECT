import mongoose from "mongoose";

const pushSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    subscription: {
      endpoint: { type: String, required: true },
      keys: {
        p256dh: { type: String, required: true },
        auth: { type: String, required: true },
      },
    },
  },
  { timestamps: true }
);

// One user can have multiple devices/browsers
pushSubscriptionSchema.index({ user: 1, "subscription.endpoint": 1 }, { unique: true });

export default mongoose.model("PushSubscription", pushSubscriptionSchema);