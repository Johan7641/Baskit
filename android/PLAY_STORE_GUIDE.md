# Baskit Android — Google Play Store Guide

This `android/` folder is a Play Store–ready Kotlin/Gradle project (`applicationId = "com.baskit.app"`, `minSdk = 26`, `targetSdk = 35`, edge-to-edge display, Android 13+ `POST_NOTIFICATIONS`, and native WhatsApp `Intent.ACTION_SEND` sharing).

> Note: Signed `.aab` binaries cannot be compiled inside the browser editor container. Open this folder in **Android Studio** or run Gradle on your laptop/CI machine to produce the Play Store upload bundle.

## 1. Point the App at Your Live Baskit URL
Update `BASKIT_WEB_URL` in `android/app/build.gradle.kts` with your published HTTPS URL (or replace the WebView with bundled static assets via `android/app/src/main/assets/`).

## 2. Add Adaptive Launcher Icon
Use `public/assets/aistudio/Gemini_Generated_Image_1b7591d1242f3cc8_998b36fd.png` in Android Studio:
1. Right-click `app/src/main/res` → **New → Image Asset**.
2. Set **Icon Type** to `Launcher Icons (Adaptive and Legacy)`.
3. Select the Baskit PNG as the foreground and set background color to `#2563EB`.

## 3. Generate a Release Keystore & Signed `.aab`
```bash
keytool -genkey -v -keystore baskit-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias baskit
cd android
./gradlew bundleRelease
```
Upload the resulting `android/app/build/outputs/bundle/release/app-release.aab` to the **Google Play Console**.
Never commit `*.jks` or `*.keystore` files (already excluded in `.gitignore`).

## 4. Update the Web App's Play Store Link
Once your listing is live, verify `PLAY_STORE_URL` in `src/components/ProfileMenu.tsx` matches your published package ID (`https://play.google.com/store/apps/details?id=com.baskit.app`).
