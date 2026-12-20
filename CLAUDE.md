# Pulse — rules for AI agents

This is an Expo (React Native) app, built and shipped entirely in the cloud with EAS.
Nobody runs it on a local machine. The owner works from a phone.

## Hard rules
- Use React Native components and Expo libraries only. No HTML elements (`div`, `span`, `button`), no DOM APIs, no CSS files.
- Add packages with `EXPO_OFFLINE=1 npx expo install <pkg>` (or plain `npx expo install` if api.expo.dev is reachable). Never `npm install <pkg>` directly.
- Never create or edit `ios/` or `android/`. Configure native behavior in `app.json` and config plugins.
- Animations use `react-native-reanimated`. Keep per-frame math in worklets (`useAnimatedStyle`, `useFrameCallback`), not React state.
- Before pushing: `npx tsc --noEmit` and `EXPO_OFFLINE=1 npx expo export --platform ios` must both pass.

## How changes reach the phone
- Push to `main` → `.eas/workflows/update.yml` publishes an over-the-air update. The installed app gets it on next launch.
- If the push touches `package.json`, `app.json`, `eas.json` or `assets/`, `.eas/workflows/build.yml` also builds a new binary and sends it to TestFlight.
- Adding a library with native code needs that new build. Say so in your summary.

## Expo changes fast
Don't trust memory for Expo/EAS APIs. Check the `expo` major version in package.json and read https://docs.expo.dev/llms.txt.
