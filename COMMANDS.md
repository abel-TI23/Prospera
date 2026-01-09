# 🚀 PROSPERA - Command Cheatsheet

## Setup Awal (Sekali Saja)

```bash
cd Prospera
npm install
npx expo prebuild --clean
```

## Build & Run

### Menggunakan Emulator Android
```bash
# 1. Buka Android Studio → AVD Manager → Start Emulator
# 2. Jalankan:
npx expo run:android
```

### Menggunakan HP Fisik (USB Debugging)
```bash
# 1. Sambungkan HP via USB
# 2. Aktifkan USB Debugging di HP
# 3. Verifikasi koneksi:
adb devices

# 4. Run:
npx expo run:android
```

## Development Mode (Setelah Install Pertama Kali)

```bash
# Start Metro Bundler
npx expo start --dev-client

# Di HP/Emulator:
# - Shake device → pilih "Reload" untuk melihat perubahan
# - Atau tekan 'r' di terminal untuk reload
```

## Troubleshooting Commands

### Clear Cache & Rebuild
```bash
# Clear npm cache
npm cache clean --force

# Clear Metro cache
npx expo start --clear

# Clean prebuild
npx expo prebuild --clean
```

### Uninstall & Reinstall
```bash
# Uninstall dari device
adb uninstall com.prospera.soildetection

# Reinstall
npx expo run:android
```

### Cek Device Connection
```bash
# List connected devices
adb devices

# Restart ADB server
adb kill-server
adb start-server
```

### Build APK untuk Testing
```bash
# Build debug APK
cd android
./gradlew assembleDebug

# Hasil di: android/app/build/outputs/apk/debug/app-debug.apk

# Install manual
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Build APK Release
```bash
cd android
./gradlew assembleRelease

# Hasil di: android/app/build/outputs/apk/release/app-release.apk
```

## Monitoring & Debugging

### View Logs
```bash
# Android logs
npx react-native log-android

# Atau dengan adb
adb logcat | grep -i "prospera"
```

### Device Info
```bash
# Cek device
adb shell getprop ro.product.model

# Cek Android version
adb shell getprop ro.build.version.release
```

## Quick Commands

```bash
# Install dependencies
npm install

# Prebuild
npx expo prebuild

# Run Android
npx expo run:android

# Start dev server
npx expo start --dev-client

# Clear & start
npx expo start --clear --dev-client
```

## Emergency Fixes

### "Cannot find module" error
```bash
rm -rf node_modules package-lock.json
npm install
```

### "Metro bundler not responding"
```bash
pkill -f "metro"
npx expo start --clear
```

### "Gradle build failed"
```bash
cd android
./gradlew clean
cd ..
npx expo run:android
```

### Model tidak ter-load
```bash
# Pastikan file ada
ls -lh assets/*.tflite

# Clear cache dan rebuild
npx expo start --clear
npx expo run:android
```

---

## 📝 Notes

- **TIDAK BISA** pakai `expo start` biasa (Expo Go) karena ada native module
- **HARUS** pakai `npx expo run:android` untuk first time build
- Setelah itu bisa pakai `npx expo start --dev-client` untuk development
