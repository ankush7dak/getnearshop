        const sounds = {

  NEW_ORDER: "new_order.mp3",

  ORDER_REMINDER: "new_order.mp3",

  ORDER_ACCEPTED: "success.mp3",

  ORDER_DELIVERED: "success.mp3",

  SHOP_APPROVED: "success.mp3",

  ORDER_REJECTED: "warning.mp3",

  ORDER_CANCELLED: "warning.mp3",

  SHOP_REJECTED: "warning.mp3",

  LOW_STOCK: "warning.mp3",

  NEW_CUSTOMER: "customer.mp3",

  ADDED_TO_SHOP: "customer.mp3"

};

let audio;
let enabled = false;

export const enableNotificationSound = async () => {

  try {

    audio = audio || new Audio();

    audio.src = "/sounds/new_order.mp3";

    await audio.play();

    enabled = true;

    return true;

  } catch (error) {

    enabled = false;

    console.error(
      "Browser blocked notification sound",
      error
    );

    return false;
  }
};

export const playNotificationSound = async (type) => {

  if (!enabled || !audio) {
    return;
  }

  try {

    const file =
      sounds[type] || "general.mp3";

    audio.pause();

    audio.src = `/sounds/${file}`;

    audio.currentTime = 0;

    await audio.play();

  } catch (error) {

    console.warn(
      "Notification sound could not play",
      error
    );
  }
};