// import { PushNotifications } from
//   "@capacitor/push-notifications";

// import { registerDevice } from
//   "./NotificationService";

//   import {
//   createAndroidNotificationChannels
// } from "./AndroidNotificationChannels";

// const channels = [

//   {
//     id: "new_orders_v1",
//     name: "New Orders",
//     description: "New order and pending order alerts",
//     sound: "new_order.mp3",
//     importance: 4
//   },

//   {
//     id: "success_v1",
//     name: "Successful Activities",
//     sound: "success.mp3",
//     importance: 3
//   },

//   {
//     id: "warning_v1",
//     name: "Important Alerts",
//     sound: "warning.mp3",
//     importance: 4
//   },

//   {
//     id: "customers_v1",
//     name: "Customer Activities",
//     sound: "customer.mp3",
//     importance: 3
//   },

//   {
//     id: "general_v1",
//     name: "General Notifications",
//     sound: "general.mp3",
//     importance: 3
//   }

// ];

// export const createAndroidChannels = async () => {

//   for (const channel of channels) {

//     await PushNotifications.createChannel({

//       ...channel,

//       vibration: true,

//       visibility: 0

//     });
//   }
// };

// export const initializeAndroidNotifications = async (
//   onReceived,
//   onClicked
// ) => {

//   await createAndroidChannels();

//   const listeners = [];

//   listeners.push(

//     await PushNotifications.addListener(
//       "registration",

//       async (token) => {

//         try {

//           await registerDevice(
//             token.value,
//             "ANDROID"
//           );

//         } catch (error) {

//           console.error(
//             "Device registration failed",
//             error
//           );
//         }
//       }
//     )
//   );

//   listeners.push(

//     await PushNotifications.addListener(
//       "registrationError",

//       (error) => {
//         console.error(
//           "Push registration error",
//           error
//         );
//       }
//     )
//   );

//   listeners.push(

//     await PushNotifications.addListener(
//       "pushNotificationReceived",

//       (notification) => {

//         onReceived?.({

//           title: notification.title,

//           message: notification.body,

//           ...notification.data

//         });
//       }
//     )
//   );

//   listeners.push(

//     await PushNotifications.addListener(
//       "pushNotificationActionPerformed",

//       (action) => {

//         onClicked?.(
//           action.notification.data
//         );
//       }
//     )
//   );

//   return async () => {

//     for (const listener of listeners) {
//       await listener.remove();
//     }
//   };
// };

// export const enableAndroidNotifications = async (
//   requestPermission = true
// ) => {

//   let permission =
//     await PushNotifications.checkPermissions();

//   if (
//     requestPermission &&
//     permission.receive !== "granted" &&
//     permission.receive !== "denied"
//   ) {

//     permission =
//       await PushNotifications.requestPermissions();
//   }

//   if (permission.receive !== "granted") {

//     return false;
//   }

//   await createAndroidChannels();

//   await PushNotifications.register();

//   return true;
// };

import { Capacitor } from "@capacitor/core";

import { PushNotifications } from
  "@capacitor/push-notifications";

import { registerDevice } from
  "./NotificationService";


// ========================================================
// NOTIFICATION CHANNELS
// ========================================================

const channels = [

  {
    id: "new_orders_v1",
    name: "New Orders",
    description: "New order and pending order alerts",
    sound: "new_order.mp3",
    importance: 4
  },

  {
    id: "success_v1",
    name: "Successful Activities",
    description: "Order accepted and delivered",
    sound: "success.mp3",
    importance: 4
  },

  {
    id: "warning_v1",
    name: "Important Alerts",
    description: "Rejected orders and important warnings",
    sound: "warning.mp3",
    importance: 4
  },

  {
    id: "customers_v1",
    name: "Customer Activities",
    description: "New customers joining your shop",
    sound: "customer.mp3",
    importance: 4
  },

  {
    id: "general_v1",
    name: "General Notifications",
    description: "General GetNearShop notifications",
    sound: "general.mp3",
    importance: 4
  }

];

let channelCreationPromise = null;

let pendingRegistration = null;


// ========================================================
// CHECK ANDROID PLATFORM
// ========================================================

const isAndroid = () => {

  return Capacitor.getPlatform() === "android";

};


// ========================================================
// CREATE ANDROID NOTIFICATION CHANNELS
// ========================================================

export const createAndroidChannels = async () => {

  if (!isAndroid()) return;

  if (!channelCreationPromise) {

    channelCreationPromise = (async () => {

      console.log(
        "[ANDROID PUSH] Creating notification channels"
      );

      for (const channel of channels) {

        await PushNotifications.createChannel({

          ...channel,

          vibration: true,

          visibility: 0,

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
        JSON.stringify(result.channels)
      );

    })().catch((error) => {

      channelCreationPromise = null;

      console.error(
        "[ANDROID PUSH] Channel creation failed",
        error
      );

      throw error;
    });
  }

  return channelCreationPromise;
};


// ========================================================
// COMPLETE PENDING REGISTRATION
// ========================================================

const completeRegistration = (success) => {

  if (!pendingRegistration) return;

  const registration = pendingRegistration;

  pendingRegistration = null;

  clearTimeout(registration.timeout);

  registration.resolve(success);
};


// ========================================================
// INITIALIZE ANDROID NOTIFICATION LISTENERS
// ========================================================

export const initializeAndroidNotifications = async (

  onReceived,

  onClicked

) => {

  if (!isAndroid()) {

    return async () => {};

  }

  console.log(
    "[ANDROID PUSH] Initialization started"
  );

  const listeners = [];

  try {

    await createAndroidChannels();


    // ====================================================
    // FCM TOKEN REGISTRATION
    // ====================================================

    listeners.push(

      await PushNotifications.addListener(

        "registration",

        async (token) => {

          console.log(
            "[ANDROID PUSH] FCM token received"
          );

          try {

            if (!token?.value) {

              throw new Error("Empty FCM token");

            }

            await registerDevice(

              token.value,

              "ANDROID"

            );

            console.log(
              "[ANDROID PUSH] Device registered successfully in backend"
            );

            completeRegistration(true);

          } catch (error) {

            console.error(
              "[ANDROID PUSH] Device registration failed",
              error
            );

            completeRegistration(false);

          }
        }
      )
    );


    // ====================================================
    // FCM REGISTRATION ERROR
    // ====================================================

    listeners.push(

      await PushNotifications.addListener(

        "registrationError",

        (error) => {

          console.error(
            "[ANDROID PUSH] Firebase registration error",
            error
          );

          completeRegistration(false);

        }
      )
    );


    // ====================================================
    // NOTIFICATION RECEIVED IN FOREGROUND
    // ====================================================

    listeners.push(

      await PushNotifications.addListener(

        "pushNotificationReceived",

        (notification) => {

          console.log(
            "[ANDROID PUSH] Notification received",
            notification
          );

          const data = {

            ...notification.data,

            title: notification.title
              || notification.data?.title
              || "GetNearShop",

            message: notification.body
              || notification.data?.message
              || "You have a new notification"

          };

          // Update bell icon and in-app toast.

          onReceived?.(data);

        }
      )
    );


    // ====================================================
    // USER CLICKED ANDROID NOTIFICATION
    // ====================================================

    listeners.push(

      await PushNotifications.addListener(

        "pushNotificationActionPerformed",

        (action) => {

          console.log(
            "[ANDROID PUSH] Notification clicked"
          );

          const data = {

            ...action.notification.data,

            title: action.notification.title,

            message: action.notification.body

          };

          onClicked?.(data);

        }
      )
    );

    console.log(
      "[ANDROID PUSH] Initialization completed"
    );


    // ====================================================
    // CLEANUP LISTENERS
    // ====================================================

    return async () => {

      console.log(
        "[ANDROID PUSH] Removing listeners"
      );

      completeRegistration(false);

      for (const listener of listeners) {

        await listener.remove();

      }
    };

  } catch (error) {

    console.error(
      "[ANDROID PUSH] Initialization failed",
      error
    );

    for (const listener of listeners) {

      await listener.remove();

    }

    throw error;
  }
};


// ========================================================
// ENABLE ANDROID PUSH NOTIFICATIONS
// ========================================================

export const enableAndroidNotifications = async (

  requestPermission = true

) => {

  if (!isAndroid()) {

    return false;

  }

  try {

    console.log(
      "[ANDROID PUSH] Checking notification permission"
    );

    let permission =
      await PushNotifications.checkPermissions();

    console.log(
      "[ANDROID PUSH] Current permission:",
      permission.receive
    );


    // ====================================================
    // REQUEST PERMISSION
    // ====================================================

    if (

      requestPermission &&

      (
        permission.receive === "prompt" ||

        permission.receive === "prompt-with-rationale"
      )

    ) {

      permission =
        await PushNotifications.requestPermissions();

    }


    // ====================================================
    // CHECK PERMISSION RESULT
    // ====================================================

    if (permission.receive !== "granted") {

      console.warn(
        "[ANDROID PUSH] Notification permission not granted"
      );

      return false;

    }

    console.log(
      "[ANDROID PUSH] Notification permission granted"
    );


    // ====================================================
    // ENSURE CHANNELS EXIST
    // ====================================================

    await createAndroidChannels();


    // ====================================================
    // PREVENT DUPLICATE REGISTRATION
    // ====================================================

    if (pendingRegistration) {

      return pendingRegistration.promise;

    }


    // ====================================================
    // WAIT FOR FCM AND BACKEND REGISTRATION
    // ====================================================

    let resolveRegistration;

    const registrationPromise = new Promise(

      (resolve) => {

        resolveRegistration = resolve;

      }
    );

    pendingRegistration = {

      promise: registrationPromise,

      resolve: resolveRegistration,

      timeout: setTimeout(() => {

        console.error(
          "[ANDROID PUSH] Device registration timed out"
        );

        completeRegistration(false);

      }, 30000)

    };

    try {

      console.log(
        "[ANDROID PUSH] Registering with Firebase"
      );

      await PushNotifications.register();

    } catch (error) {

      console.error(
        "[ANDROID PUSH] Firebase register failed",
        error
      );

      completeRegistration(false);

    }

    return await registrationPromise;

  } catch (error) {

    console.error(
      "[ANDROID PUSH] Enable notifications failed",
      error
    );

    return false;
  }
};