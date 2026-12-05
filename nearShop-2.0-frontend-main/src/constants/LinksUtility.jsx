// export const LINKS = {

//   //API_BASE_URL: "https://nearshop-2-0-backend.onrender.com",
  
//     API_BASE_URL: "https://api.getnearshop.in",

//    //API_BASE_URL: "http://localhost:8081",

//     //API_BASE_URL: "https://192.168.29.8:8081",

//   IMAGE_CDN: "https://cdn.nearshop.com",
//   SUPPORT_PAGE: "/support",
//   TERMS: "/terms",
//   google_client_id : "143802123542-i0pts07f6rc1hp30jad2ial6f85mr4hi.apps.googleusercontent.com"
// };


// export const LINKS = Object.freeze({
//   API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
//  IMAGE_CDN: import.meta.env.VITE_IMAGE_CDN,

//   GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID
// });

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ""
).trim().replace(/\/+$/, "");

export const LINKS = Object.freeze({
  API_BASE_URL: API_BASE_URL,
  BACKEND_URL: API_BASE_URL,

  IMAGE_CDN: import.meta.env.VITE_IMAGE_CDN || "",

  GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
});

console.log("Environment Mode:", import.meta.env.MODE);
console.log("Raw API URL:", import.meta.env.VITE_API_BASE_URL);
console.log("LINKS:", LINKS);