# ✅ PROSPERA - QUICK START GUIDE

## 🚀 Mulai Dalam 5 Menit

### Langkah 1: Masuk ke Folder Proyek
```bash
cd "/home/marwhal/Prospera App_Merdeka Pangan/Prospera"
```

### Langkah 2: Install Dependencies
```bash
npm install
```

### Langkah 3: Generate Native Code
```bash
npx expo prebuild --clean
```

### Langkah 4: Siapkan Device

**Opsi A - Emulator:**
- Buka Android Studio
- AVD Manager → Start Emulator

**Opsi B - HP Fisik (Recommended):**
- Aktifkan USB Debugging di HP
- Sambungkan via USB
- Verifikasi: `adb devices`

### Langkah 5: Build & Run
```bash
npx expo run:android
```

**⏱️ Waktu:** ~15-20 menit pertama kali

---

## 📋 Checklist File Penting

✅ Model file ada di: `assets/prospera_soil_model (with T4 processed 62% accc).tflite`  
✅ Metro config: `metro.config.js` (sudah include .tflite)  
✅ App.js: sudah update nama model file  
✅ package.json: dependencies lengkap  
✅ app.json: permissions configured  

---

## 🎯 Testing Aplikasi

Setelah aplikasi terbuka di HP/Emulator:

1. ✅ **Izinkan akses kamera** saat prompt muncul
2. ✅ **Tunggu** hingga "Model: ✅ Siap" muncul
3. ✅ **Tekan "Ambil Foto"** → kamera terbuka
4. ✅ **Foto sample tanah** → preview muncul
5. ✅ **Tekan "Analisis Tanah"** → hasil muncul
6. ✅ **Verifikasi** hasil menampilkan:
   - Nama jenis tanah
   - Tingkat keyakinan
   - Rekomendasi tanaman
   - Bar probabilitas

---

## 🔧 Development Mode (Setelah Install Pertama)

Untuk hot reload saat development:

```bash
# Terminal 1: Start Metro Bundler
npx expo start --dev-client

# Di HP/Emulator:
# Shake device → pilih "Reload"
# Atau tekan 'r' di terminal
```

---

## 📱 Build APK untuk Distribusi

```bash
cd android
./gradlew assembleRelease

# APK ada di:
# android/app/build/outputs/apk/release/app-release.apk
```

---

## ⚠️ Troubleshooting Cepat

### Model tidak load?
```bash
npx expo start --clear
npx expo run:android
```

### Device tidak terdeteksi?
```bash
adb kill-server
adb start-server
adb devices
```

### Build error?
```bash
cd android
./gradlew clean
cd ..
npx expo run:android
```

### Reinstall app?
```bash
adb uninstall com.prospera.soildetection
npx expo run:android
```

---

## 📚 Dokumentasi Lengkap

- **README.md** - Overview dan instalasi
- **PANDUAN.md** - Panduan lengkap bahasa Indonesia
- **COMMANDS.md** - Cheatsheet perintah terminal
- **STRUCTURE.md** - Struktur proyek dan penjelasan file

---

## 🎉 Selesai!

Aplikasi PROSPERA siap digunakan untuk deteksi jenis tanah!

**Features:**
- ✅ Offline AI detection
- ✅ 5 soil types
- ✅ Plant recommendations
- ✅ Beautiful UI
- ✅ Indonesian language

---

**Next Steps:**
1. Test dengan berbagai foto tanah
2. Collect feedback dari petani
3. Improve model accuracy dengan data lebih banyak
4. Add more features (history, GPS location, etc.)

🌱 **Happy Farming!**
