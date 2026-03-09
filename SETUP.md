# GFX Tool — Setup Guide

## Prerequisites

- **Node.js** ≥ 18
- **JDK** 17 (e.g., Azul Zulu, OpenJDK)
- **Android Studio** with Android SDK 34
- **Android NDK** 25.x (installed via SDK Manager)
- An Android device or emulator running Android 10+ (API 29+)

## Quick Start

### 1. Install Dependencies

```bash
cd GFX
npm install
```

### 2. Start Metro Bundler

```bash
npm start
```

### 3. Run on Android Device

In a separate terminal:

```bash
npm run android
```

Or connect a device with USB debugging enabled and run the same command.

## Release Build

### Generate Release APK

```bash
cd android
./gradlew assembleRelease
```

APKs will be at `android/app/build/outputs/apk/release/`:
- `app-arm64-v8a-release.apk` — for modern 64-bit devices
- `app-armeabi-v7a-release.apk` — for older 32-bit devices
- `app-x86_64-release.apk` — for x86 emulators

### Verify APK Size

```bash
cd android
./gradlew checkApkSize
```

This will fail the build if any APK exceeds 5MB.

### Run Unit Tests

```bash
cd android
./gradlew test
```

## Signing for Production

Before publishing to Google Play:

1. Generate a keystore:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore release.keystore -alias gfxtool -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Configure in `android/gradle.properties`:
   ```properties
   MYAPP_UPLOAD_STORE_FILE=release.keystore
   MYAPP_UPLOAD_KEY_ALIAS=gfxtool
   MYAPP_UPLOAD_STORE_PASSWORD=***
   MYAPP_UPLOAD_KEY_PASSWORD=***
   ```

3. Update `android/app/build.gradle` release signing config to use the new keystore.

## Troubleshooting

- **Build fails with SDK errors**: Ensure `ANDROID_HOME` environment variable is set to your SDK path.
- **Metro bundler port conflict**: Kill process on port 8081 or use `npx react-native start --port 8082`.
- **Gradle sync issues**: Run `cd android && ./gradlew clean` then rebuild.
