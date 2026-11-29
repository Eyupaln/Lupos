# Lupos

Interactive Turkish-language operating-systems lessons and labs. The original browser app is in the project root; `mobile/` contains the Expo Go and Android APK project.
https://eyupaln.github.io/Lupos/
## Run on Expo Go

```powershell
cd mobile
npm install
npm start
```

Scan the terminal QR code with Expo Go. `npm start` syncs the root web app and its runtime assets into the mobile bundle.

## Build an Android APK

Log in to Expo and configure the project once, then run:

```powershell
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npm run build:apk
```

The APK is built remotely by EAS using the `preview` profile.
