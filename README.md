# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Payments: native Razorpay Checkout (development build)

Mall, saved-card and Rewards payments all go through `src/components/RazorpayModal.tsx`:

- **iOS / Android development or store build:** native Razorpay Checkout
  (`react-native-razorpay` 3.x, new-architecture TurboModule, autolinked; no config plugin needed).
  Checkout gets the buyer's Razorpay `customer_id` with `save: 1`, so saved cards are listed and
  new cards can be saved inside Checkout.
- **Expo Go, or a binary built before the package was added:** the native module is missing, so the
  app falls back to checkout.js inside a WebView (detected safely in `src/services/nativeRazorpay.native.ts`).
- **Web:** checkout.js in the page.

Every payment is verified with the backend afterwards; prices always come from `POST /api/mall/quote`.

Make a development build (needs `expo-dev-client`, already a dependency):

```bash
# Local native projects (android/ and ios/ are git-ignored; do not commit them)
npx expo prebuild --clean
npx expo run:android --device     # or: npx expo run:ios --device
npx expo start --dev-client

# Or in the cloud with EAS
eas build --profile development --platform android   # installable APK
eas build --profile development --platform ios       # registered devices
eas build --profile development-simulator --platform ios
```

Re-run `prebuild` / rebuild the dev client whenever a native dependency changes. UPI intent apps on
iOS are declared in `app.json` (`ios.infoPlist.LSApplicationQueriesSchemes`).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
