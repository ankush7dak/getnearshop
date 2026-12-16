// import { PushNotifications } from
//   "@capacitor/push-notifications";

// import { Capacitor } from "@capacitor/core";
// import axios from "axios";
// import { LINKS } from "../constants/LinksUtility";

// export const initializePushNotifications = async () => {

//   if (!Capacitor.isNativePlatform()) return;

//   let permission =
//     await PushNotifications.checkPermissions();

//   if (permission.receive === "prompt") {
//     permission =
//       await PushNotifications.requestPermissions();
//   }

//   if (permission.receive !== "granted") return;

//   if (Capacitor.getPlatform() === "android") {

//     await PushNotifications.createChannel({
//       id: "new_orders_v1",
//       name: "New Order Alerts",
//       description: "GetNearShop new order notifications",
//       importance: 5,
//       visibility: 0,
//       sound: "new_order.mp3",
//       vibration: true
//     });

//   }

//   await PushNotifications.addListener(
//     "registration",
//     async (token) => {

//       await axios.post(
//         `${LINKS.API_BASE_URL}/api/notifications/register-device`,
//         {
//           token: token.value,
//           platform: Capacitor.getPlatform()
//         },
//         {
//           withCredentials: true
//         }
//       );

//     }
//   );

//   await PushNotifications.register();
// };

import { Capacitor } from "@capacitor/core";
import { enableAndroidNotifications } from "./AndroidPushService";

// Optional legacy wrapper. NotificationContext owns listener setup and cleanup.
export const initializePushNotifications = async (requestPermission = true) => {
  if (Capacitor.getPlatform() !== "android") return false;
  return enableAndroidNotifications(requestPermission);
};
