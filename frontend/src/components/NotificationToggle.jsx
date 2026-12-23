import { useEffect, useState } from "react";
import { subscribeToPush, unsubscribeFromPush } from "../utils/pushNotifications";

const NotificationToggle = () => {
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    // Check current subscription status on mount
    navigator.serviceWorker?.getRegistration().then(async (reg) => {
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        setSubscribed(!!sub);
      }
      setLoading(false);
    });
  }, []);

  const handleToggle = async () => {
    setLoading(true);
    if (subscribed) {
      await unsubscribeFromPush(token);
      setSubscribed(false);
    } else {
      const ok = await subscribeToPush(token);
      if (ok) setSubscribed(true);
    }
    setLoading(false);
  };

  if (loading) return null;

  return (
    <button
      onClick={handleToggle}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
        subscribed
          ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
          : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
      }`}
    >
      {subscribed ? "🔕 Disable Show Notifications" : "🔔 Enable Show Notifications"}
    </button>
  );
};

export default NotificationToggle;