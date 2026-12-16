let soundEnabled = false;

const sounds = {
  NEW_ORDER: "/sounds/new_order.mp3",
  ORDER_PLACED: "/sounds/new_order.mp3",
  ORDER_REMINDER: "/sounds/new_order.mp3",

  ORDER_ACCEPTED: "/sounds/success.mp3",
  ORDER_DELIVERED: "/sounds/success.mp3",
  SHOP_APPROVED: "/sounds/success.mp3",

  ORDER_REJECTED: "/sounds/warning.mp3",
  ORDER_CANCELLED: "/sounds/warning.mp3",
  LOW_STOCK: "/sounds/warning.mp3",
  SHOP_REJECTED: "/sounds/warning.mp3",

  NEW_CUSTOMER: "/sounds/customer.mp3",
  CUSTOMER_JOINED: "/sounds/customer.mp3",
  ADDED_TO_SHOP: "/sounds/customer.mp3",

  DEFAULT: "/sounds/general.mp3"
};


// ========================================================
// ENABLE NOTIFICATION SOUND
// ========================================================

export const enableNotificationSound = async () => {

  try {

    const audio = new Audio(sounds.DEFAULT);

    audio.volume = 0.5;

    await audio.play();

    soundEnabled = true;

    console.log(
      "[NOTIFICATION SOUND] Sound enabled successfully"
    );

    return true;

  } catch (error) {

    soundEnabled = false;

    console.error(
      "[NOTIFICATION SOUND] Enable failed",
      error
    );

    return false;

  }

};


// ========================================================
// PLAY NOTIFICATION SOUND
// ========================================================

export const playNotificationSound = async (type) => {

  if (!soundEnabled) return false;

  try {

    const soundPath =
      sounds[type] || sounds.DEFAULT;

    const audio = new Audio(soundPath);

    audio.volume = 0.8;

    await audio.play();

    console.log(
      "[NOTIFICATION SOUND] Playing:",
      soundPath
    );

    return true;

  } catch (error) {

    console.error(
      "[NOTIFICATION SOUND] Playback failed",
      error
    );

    return false;

  }

};


// ========================================================
// DISABLE NOTIFICATION SOUND
// ========================================================

export const disableNotificationSound = () => {

  soundEnabled = false;

};


// ========================================================
// CHECK SOUND STATUS
// ========================================================

export const isNotificationSoundEnabled = () => {

  return soundEnabled;

};