// Your code

import axios from "axios";

import { LINKS } from
  "../../constants/LinksUtility";

const API =
  `${LINKS.API_BASE_URL.replace(/\/+$/, "")}/api/notifications`;

const config = {
  withCredentials: true
};


// ========================================================
// INSTALLATION ID
// ========================================================

export const getInstallationId = () => {

  let id = localStorage.getItem(
    "gns_notification_installation"
  );

  if (!id) {

    id = crypto.randomUUID();

    localStorage.setItem(
      "gns_notification_installation",
      id
    );

    console.log(
      "[DEVICE REGISTRATION] Installation ID created"
    );
  }

  return id;
};


// ========================================================
// REGISTER DEVICE
// ========================================================

export const registerDevice = async (
  token,
  platform
) => {

  console.log(
    "[DEVICE REGISTRATION] IN"
  );

  try {

    if (!token || !platform) {

      throw new Error(
        "Token or platform is missing"
      );
    }

    const installationId =
      getInstallationId();

    const payload = {

      installationId,

      token,

      platform

    };

    console.log(
      "[DEVICE REGISTRATION] Request information",
      {
        url: `${API}/register-device`,
        platform,
        tokenLength: token.length,
        installationIdLength: installationId.length
      }
    );

    const response = await axios.post(

      `${API}/register-device`,

      payload,

      config

    );

    console.log(
      "[DEVICE REGISTRATION] SUCCESS",
      response.status
    );

    return response;

  } catch (error) {

    console.error(
      "[DEVICE REGISTRATION] FAILED",
      {
        status: error.response?.status,
        message: error.message,
        code: error.code
      }
    );

    throw error;

  } finally {

    console.log(
      "[DEVICE REGISTRATION] OUT"
    );
  }
};


// ========================================================
// UNREGISTER DEVICE
// ========================================================

export const unregisterDevice = async () => {

  return axios.post(

    `${API}/unregister-device`,

    {
      installationId: getInstallationId()
    },

    config
  );
};


// ========================================================
// GET NOTIFICATIONS
// ========================================================

export const getNotifications = async (
  page,
  size 
) => {

  const response = await axios.get(

    API,

    {
      ...config,
      params: { page : page, size : size }
    }
  );

  return response.data;
};


// ========================================================
// GET UNREAD COUNT
// ========================================================

export const getUnreadCount = async () => {

  const response = await axios.get(

    `${API}/unread-count`,

    config
  );

  return response.data.count;
};


// ========================================================
// MARK SINGLE NOTIFICATION AS READ
// ========================================================

export const markNotificationAsRead = async (id) => {

  return axios.patch(

    `${API}/${id}/read`,

    null,

    config
  );
};


// ========================================================
// MARK ALL NOTIFICATIONS AS READ
// ========================================================

export const markAllNotificationsAsRead = async () => {

  return axios.patch(

    `${API}/read-all`,

    null,

    config
  );
};
