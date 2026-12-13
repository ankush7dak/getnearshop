// import type { CapacitorConfig } from '@capacitor/cli';

// const config: CapacitorConfig = {

//   appId: 'com.nearshop.app',

//   appName: 'GetNearShop',

//   webDir: 'dist',

//   plugins: {

//     PushNotifications: {

//       presentationOptions: [
//         "sound",
//         "alert"
//       ]

//     }

//   }

// };

// export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {

  appId: 'com.nearshop.app',

  appName: 'GetNearShop',

  webDir: 'dist',

  plugins: {

    PushNotifications: {

      presentationOptions: [
        "badge",
        "sound",
        "alert",
        "banner",
        "list"
      ]

    }

  }

};

export default config;