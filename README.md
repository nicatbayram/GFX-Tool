# GFX Tool

GFX Tool is a React Native mobile application designed as a "Zero-Corruption Config Editor." It allows users to safely modify configuration files (such as `config.ini`) for various games and applications, tweaking performance and graphics settings without risking file corruption.

## Features

- **Safe Config Editing**: Modify configuration files without corrupting original data.
- **Predefined Presets**: Easily adjust popular settings such as:
  - **Performance**: FPS, Render Scale
  - **Graphics**: Resolution, Shadow Quality, Anti-Aliasing, Texture Resolution
- **Custom Keys**: Add and modify advanced/custom key-value pairs directly in the app.
- **Smart Validation**: Real-time validation ensures that you only apply valid values to your configuration files.
- **Auto-Backup & Recovery**: A built-in recovery system automatically backs up your original config file and lets you restore it with one tap if something goes wrong.
- **Modern UI**: A sleek, dark-themed, gamer-oriented interface optimized for Android and iOS.

## Prerequisites

Before building or running the project, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or newer)
- npm or Yarn
- [React Native Environment Setup](https://reactnative.dev/docs/environment-setup) (Android Studio / Xcode)

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/nicatbayram/GFX-Tool.git
   cd GFX
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start the Metro Server:**
   ```bash
   npm start
   # or
   yarn start
   ```

4. **Run the Application:**
   Open a new terminal and run:
   ```bash
   # For Android
   npm run android
   # or
   yarn android

   # For iOS
   npm run ios
   # or
   yarn ios
   ```

## Production Build

To generate an APK for Android, run:
```bash
npm run build:release
```
The APK will be available in `android/app/build/outputs/apk/release/`.

## Technologies Used

- **React Native** (v0.73)
- **TypeScript**
- **react-native-document-picker** (for file selection)

## License

This project is licensed under the MIT License.
