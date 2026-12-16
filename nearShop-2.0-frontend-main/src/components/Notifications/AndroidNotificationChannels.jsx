import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

const channels = [
  { id: "new_orders_v1", name: "New Orders", description: "New orders and reminders", sound: "new_order.mp3" },
  { id: "success_v1", name: "Successful Updates", description: "Accepted and delivered orders", sound: "success.mp3" },
  { id: "warning_v1", name: "Important Alerts", description: "Rejected orders and warnings", sound: "warning.mp3" },
  { id: "customers_v1", name: "Customer Notifications", description: "New customers joining your shop", sound: "customer.mp3" },
  { id: "general_v1", name: "General Notifications", description: "Other GetNearShop updates", sound: "general.mp3" }
];

let creationPromise;

export const createAndroidNotificationChannels = async () => {
  if (Capacitor.getPlatform() !== "android") return;
  if (!creationPromise) {
    creationPromise = (async () => {
      for (const channel of channels) {
        await PushNotifications.createChannel({
          ...channel, importance: 4, visibility: 0,
          vibration: true, lights: true, lightColor: "#16A34A"
        });
      }
      console.log("[ANDROID PUSH] Channels:", (await PushNotifications.listChannels()).channels);
    })().catch(error => {
      creationPromise = undefined;
      throw error;
    });
  }
  return creationPromise;
};
