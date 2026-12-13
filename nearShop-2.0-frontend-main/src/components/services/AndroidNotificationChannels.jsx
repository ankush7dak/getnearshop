import { Capacitor } from "@capacitor/core";

import {
  PushNotifications
} from "@capacitor/push-notifications";

export const createAndroidNotificationChannels =
  async () => {

    if (Capacitor.getPlatform() !== "android") {
      return;
    }

    const channels = [

      {
        id: "new_orders_v1",
        name: "New Orders",
        description: "New customer orders and reminders",
        importance: 4
      },

      {
        id: "success_v1",
        name: "Successful Updates",
        description: "Order accepted and delivered",
        importance: 4
      },

      {
        id: "warning_v1",
        name: "Important Alerts",
        description: "Rejected orders and low stock",
        importance: 4
      },

      {
        id: "customers_v1",
        name: "Customer Notifications",
        description: "New customers joining your shop",
        importance: 4
      },

      {
        id: "general_v1",
        name: "General Notifications",
        description: "GetNearShop general notifications",
        importance: 4
      }

    ];

    for (const channel of channels) {

      await PushNotifications.createChannel({

        ...channel,

        visibility: 0,

        vibration: true,

        lights: true,

        lightColor: "#16A34A"

      });

      console.log(
        "[ANDROID PUSH] Channel created:",
        channel.id
      );
    }

    const result =
      await PushNotifications.listChannels();

    console.log(
      "[ANDROID PUSH] Available channels:",
      result.channels
    );
};