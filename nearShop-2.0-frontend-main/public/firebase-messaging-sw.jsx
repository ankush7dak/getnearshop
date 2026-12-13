importScripts(
  "https://www.gstatic.com/firebasejs/12.6.0/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging-compat.js"
);

firebase.initializeApp({

  apiKey: "AIzaSyB8UiySObZ7RXsMQrxHrvv3u54Uw6x2Jzg",

  authDomain: "getnearshop.firebaseapp.com",

  projectId: "getnearshop",

  storageBucket: "getnearshop.firebasestorage.app",

  messagingSenderId: "45618088928",

  appId: "1:45618088928:web:e1cef29f14f1df4f7bf985"

});

const messaging = firebase.messaging();

console.log("[GETNEARSHOP SW] Firebase initialized");

messaging.onBackgroundMessage((payload) => {

  console.log(
    "[GETNEARSHOP SW] Background notification:",
    payload
  );

});