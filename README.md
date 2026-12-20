# Pulse

A toy animation playground: orbiting dots you control with buttons and sliders.
Expo SDK 58, React Native, Reanimated 4.

## Phone-only setup (one time)

1. **GitHub**: create a repo and push this code (or have Claude do it once GitHub is connected).
2. **Expo**: on expo.dev, create a project named `pulse`. Copy its project ID, then in `app.json` add
   `"extra": { "eas": { "projectId": "<ID>" } }` and `"updates": { "url": "https://u.expo.dev/<ID>" }`.
   In the project's settings, connect the GitHub repo so the workflows in `.eas/workflows/` run.
3. **Apple**: in App Store Connect, create an app with bundle ID `io.chippie.pulse`
   (change it in `app.json` first if you want a different one). Create an App Store Connect API key
   (Users and Access → Integrations) and add it on expo.dev under Credentials, so builds sign without a 2FA prompt.
4. Run the **Build iOS and send to TestFlight** workflow from expo.dev. Install from TestFlight.

After that, every push to `main` sends an update to the app, with no rebuild.
