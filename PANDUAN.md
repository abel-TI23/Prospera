# 🌱 PANDUAN LENGKAP PROSPERA

## Daftar Isi
1. [Pendahuluan](#pendahuluan)
2. [Persiapan Awal](#persiapan-awal)
3. [Instalasi Step-by-Step](#instalasi-step-by-step)
4. [Cara Menggunakan Aplikasi](#cara-menggunakan-aplikasi)
5. [Troubleshooting](#troubleshooting)
6. [FAQ](#faq)

---

## Pendahuluan

### Apa itu Prospera?
Prospera adalah aplikasi mobile berbasis AI untuk mendeteksi jenis tanah menggunakan foto. Aplikasi ini dapat membantu petani mengetahui jenis tanah mereka dan mendapatkan rekomendasi tanaman yang cocok.

### Fitur Utama
✅ Deteksi 5 jenis tanah (Gambut, Liat, Merah Kuning, Pasir, Subur Humus)  
✅ Rekomendasi tanaman untuk setiap jenis tanah  
✅ Bekerja 100% offline (tidak perlu internet setelah install)  
✅ Interface bahasa Indonesia  
✅ Tingkat akurasi hingga 62%  

### Spesifikasi Teknis
- Platform: Android (minimum Android 5.0 / Lollipop)
- Ukuran APK: ~50-80 MB
- Izin yang diperlukan: Kamera, Penyimpanan
- Model AI: TensorFlow Lite (2.8 MB)

---

## Persiapan Awal

### Kebutuhan Hardware
- **Komputer/Laptop:**
  - OS: Windows 10+, macOS, atau Linux
  - RAM: Minimal 8 GB (recommended 16 GB)
  - Storage: Minimal 10 GB free space
  - Processor: Intel i5 atau setara

- **Smartphone Android:**
  - OS: Android 5.0 (Lollipop) atau lebih baru
  - RAM: Minimal 2 GB
  - Storage: Minimal 500 MB free space
  - Kamera: Minimal 5 MP

### Kebutuhan Software

#### 1. Node.js
```bash
# Cek apakah sudah terinstall
node --version  # harus >= 18.x

# Jika belum, download dari: https://nodejs.org/
```

#### 2. Android Studio (untuk Emulator atau Development)
Download: https://developer.android.com/studio

**Setup:**
1. Install Android Studio
2. Buka SDK Manager
3. Install:
   - Android SDK Platform 33
   - Android SDK Build-Tools
   - Android Emulator
4. Setup AVD (Android Virtual Device)

#### 3. ADB (Android Debug Bridge)
Biasanya otomatis terinstall dengan Android Studio.

```bash
# Cek ADB
adb version
```

---

## Instalasi Step-by-Step

### Langkah 1: Clone/Download Proyek

```bash
# Jika sudah punya kode
cd "/home/marwhal/Prospera App_Merdeka Pangan/Prospera"

# Atau download dari repository
```

### Langkah 2: Install Dependencies

```bash
cd Prospera
npm install
```

**Output yang diharapkan:**
```
added 1234 packages in 2m
```

**Jika ada error:**
```bash
# Clear cache dan install ulang
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Langkah 3: Verifikasi Model File

```bash
# Cek apakah model ada
ls -lh assets/*.tflite
```

**Harus muncul:**
```
-rw-rw-r-- 2.8M prospera_soil_model (with T4 processed 62% accc).tflite
```

**Jika tidak ada:**
Copy file model dari lokasi asli ke folder `assets/`

### Langkah 4: Generate Native Code (Prebuild)

```bash
npx expo prebuild --clean
```

**Proses ini akan:**
- Generate folder `android/` dan `ios/`
- Install native dependencies
- Configure native modules (react-native-fast-tflite)

**Waktu proses:** ~5-10 menit pertama kali

**Output:**
```
✔ Created native directories | /android, /ios
✔ Updated package.json
✔ Config synced
```

### Langkah 5A: Setup Emulator Android (Opsional)

**Jika ingin testing di emulator:**

1. Buka Android Studio
2. Tools → AVD Manager
3. Create Virtual Device
4. Pilih device (contoh: Pixel 5)
5. Pilih system image (API 33 - Android 13)
6. Finish
7. Start emulator

**Verifikasi:**
```bash
adb devices
# Harus muncul: emulator-5554   device
```

### Langkah 5B: Setup HP Fisik (Recommended)

**Untuk testing di HP Android:**

1. **Aktifkan Developer Mode:**
   - Buka Settings → About Phone
   - Ketuk "Build Number" 7 kali
   - Akan muncul "You are now a developer!"

2. **Aktifkan USB Debugging:**
   - Kembali ke Settings → System → Developer Options
   - Scroll ke bawah, aktifkan "USB Debugging"

3. **Hubungkan HP ke Laptop:**
   - Pakai kabel USB
   - Di HP, izinkan "USB Debugging" saat pop-up muncul
   - Centang "Always allow from this computer"

4. **Verifikasi Koneksi:**
   ```bash
   adb devices
   # Harus muncul: 1234567890ABCDEF   device
   ```

**Jika tidak terdeteksi:**
```bash
# Restart ADB
adb kill-server
adb start-server
adb devices

# Atau coba ganti kabel USB / USB port
```

### Langkah 6: Build & Install Aplikasi

```bash
npx expo run:android
```

**Proses ini akan:**
1. Download Gradle dependencies (~5-10 menit pertama kali)
2. Build APK
3. Install ke device/emulator
4. Launch aplikasi

**Waktu total:** ~15-20 menit pertama kali

**Output sukses:**
```
✔ Built the app successfully
✔ Installed the app on the device
▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
█ ▄▄▄▄▄ █▄▀ ▄█ ▀  █ ▄▄▄▄▄ █
...Metro Bundler Running...
```

---

## Cara Menggunakan Aplikasi

### 1. Pertama Kali Membuka Aplikasi

**Layar Permission:**
- Aplikasi akan meminta izin kamera
- Tekan **"Izinkan Kamera"**
- Di popup Android, pilih **"Allow"**

### 2. Mengambil Foto Tanah

**Tips Foto yang Baik:**
- ✅ Foto tanah secara close-up (jarak 20-50 cm)
- ✅ Pastikan pencahayaan cukup (hindari bayangan)
- ✅ Tanah dalam kondisi kering atau sedikit lembab
- ✅ Fokus pada tekstur dan warna tanah
- ❌ Hindari foto dengan rumput/tanaman
- ❌ Hindari foto terlalu jauh
- ❌ Hindari foto blur atau gelap

**Langkah:**
1. Tekan tombol **"📷 Ambil Foto"**
2. Kamera akan terbuka
3. Arahkan kamera ke tanah
4. Tekan tombol bulat putih untuk capture
5. Jika tidak puas, tekan **"Batal"** dan foto ulang

### 3. Menganalisis Foto

1. Setelah foto diambil, akan muncul preview
2. Tunggu hingga status model menunjukkan **"✅ Siap"**
3. Tekan tombol **"🔬 Analisis Tanah"**
4. Tunggu proses analisis (~2-5 detik)

**Indikator Loading:**
- Tombol akan menampilkan spinner
- Layar tidak boleh di-minimize selama proses

### 4. Membaca Hasil

**Hasil analisis menampilkan:**

**A. Kartu Hasil Utama:**
- **Nama Jenis Tanah** (contoh: Tanah Subur Humus)
- **Tingkat Keyakinan** (contoh: 85.3%)
- **Deskripsi** singkat karakteristik tanah
- **Rekomendasi Tanaman** yang cocok

**B. Detail Probabilitas:**
- Bar chart untuk semua 5 kelas tanah
- Menunjukkan seberapa yakin model untuk setiap jenis

**Contoh Output:**
```
🌱 Tanah Subur Humus
Tingkat Keyakinan: 85.3%

Tanah ideal untuk pertanian dengan nutrisi tinggi

🌾 Rekomendasi Tanaman:
• Cabai
• Tomat

Detail Probabilitas:
Tanah Gambut         ▓░░░░░░░░░  5.2%
Tanah Liat           ▓░░░░░░░░░  3.1%
Tanah Merah Kuning   ▓▓░░░░░░░░  6.4%
Tanah Pasir          ▓░░░░░░░░░  0.0%
Tanah Subur Humus    ▓▓▓▓▓▓▓▓▓▓ 85.3%
```

### 5. Menganalisis Foto Lain

- Scroll ke atas
- Tekan **"Ambil Foto"** lagi
- Ulangi proses

---

## Troubleshooting

### ❌ Error: "Cannot find module './assets/prospera_soil_model.tflite'"

**Penyebab:** File model tidak ditemukan

**Solusi:**
```bash
# 1. Cek apakah file ada
ls assets/*.tflite

# 2. Jika tidak ada, copy dari lokasi asli
cp "/path/to/model.tflite" assets/

# 3. Pastikan nama file di App.js sama persis
# Buka App.js, cari baris:
# useTensorflowModel(require('./assets/...'))

# 4. Clear cache dan rebuild
npx expo start --clear
npx expo run:android
```

### ❌ Error: "Model loading failed"

**Penyebab:** Metro bundler tidak mengenali .tflite

**Solusi:**
```bash
# 1. Cek metro.config.js ada dan correct
cat metro.config.js

# Harus ada: config.resolver.assetExts.push('tflite');

# 2. Restart Metro dengan clear cache
npx expo start --clear

# 3. Rebuild
npx expo run:android
```

### ❌ Aplikasi Crash saat Analisis

**Penyebab:** Memory issue atau input format salah

**Solusi:**
1. **Coba foto dengan ukuran lebih kecil**
2. **Pastikan format JPEG/PNG**
3. **Cek Android logs:**
   ```bash
   adb logcat | grep -i "prospera\|error"
   ```
4. **Reinstall aplikasi:**
   ```bash
   adb uninstall com.prospera.soildetection
   npx expo run:android
   ```

### ❌ Device Tidak Terdeteksi (adb devices kosong)

**Solusi:**

**Windows:**
```bash
# 1. Install USB driver HP (dari website manufacturer)
# 2. Restart ADB
adb kill-server
adb start-server

# 3. Coba ganti USB port atau kabel
```

**Linux:**
```bash
# 1. Tambahkan udev rules
sudo usermod -aG plugdev $USER

# 2. Restart ADB
adb kill-server
adb start-server

# 3. Logout dan login ulang
```

**macOS:**
```bash
# Biasanya langsung terdeteksi
# Jika tidak, install Android Platform Tools
brew install android-platform-tools
```

### ❌ Gradle Build Failed

**Penyebab:** Dependency conflict atau cache corrupt

**Solusi:**
```bash
# 1. Clean Gradle
cd android
./gradlew clean
cd ..

# 2. Clear Gradle cache
rm -rf android/.gradle
rm -rf ~/.gradle/caches/

# 3. Rebuild
npx expo run:android
```

### ❌ "Expo Go is not compatible"

**Penyebab:** Mencoba pakai Expo Go untuk native module

**Solusi:**
- **JANGAN** pakai `expo start` dan scan QR di Expo Go
- **HARUS** pakai `npx expo run:android`
- Aplikasi akan ter-build sebagai standalone app

### ❌ Kamera Tidak Muncul

**Penyebab:** Permission tidak diberikan

**Solusi:**
1. **Uninstall aplikasi**
2. **Reinstall:**
   ```bash
   npx expo run:android
   ```
3. **Saat prompt permission muncul, pilih "Allow"**
4. **Atau setting manual:**
   - Settings → Apps → Prospera → Permissions
   - Aktifkan Camera & Storage

### ❌ Hasil Deteksi Tidak Akurat

**Penyebab:** Foto kurang optimal atau model limitations

**Tips:**
- ✅ Ambil foto di siang hari dengan cahaya alami
- ✅ Foto jarak dekat (20-40 cm)
- ✅ Fokus pada tekstur tanah
- ✅ Hindari bayangan atau refleksi
- ✅ Tanah dalam kondisi kering
- ✅ Ambil beberapa foto dari angle berbeda

**Model Limitations:**
- Akurasi ~62% (masih bisa ditingkatkan dengan data lebih banyak)
- Kadang kesulitan membedakan tanah dengan warna mirip
- Perlu improvement dengan model yang lebih besar

---

## FAQ

### Q: Apakah aplikasi ini perlu internet?
**A:** Tidak. Setelah terinstall, aplikasi bekerja 100% offline.

### Q: Berapa ukuran aplikasi?
**A:** APK sekitar 50-80 MB (termasuk model AI 2.8 MB).

### Q: Apakah bisa untuk iOS (iPhone)?
**A:** Secara teknis bisa, tapi belum di-setup untuk iOS. Perlu Mac untuk build iOS.

### Q: Apakah data foto tersimpan?
**A:** Tidak. Foto hanya diproses di memory dan tidak disimpan ke storage.

### Q: Bisakah menambah jenis tanah lain?
**A:** Ya, tapi perlu training model ulang dengan data baru.

### Q: Mengapa tidak bisa pakai Expo Go?
**A:** Karena aplikasi menggunakan native module (react-native-fast-tflite) yang tidak didukung Expo Go standar.

### Q: Bagaimana cara update aplikasi?
**A:**
1. Pull code terbaru
2. `npm install` (jika ada dependency baru)
3. `npx expo run:android`

### Q: Bagaimana cara distribusi ke petani?
**A:** Build APK release:
```bash
cd android
./gradlew assembleRelease
# APK ada di: android/app/build/outputs/apk/release/
# Share file APK via USB/Bluetooth/WhatsApp
```

### Q: Apakah perlu Google Play Store?
**A:** Tidak wajib. Bisa install langsung via APK (sideload).

### Q: Bagaimana cara meningkatkan akurasi?
**A:**
1. Kumpulkan lebih banyak foto tanah dengan label yang benar
2. Retrain model dengan dataset lebih besar
3. Gunakan model yang lebih kompleks (EfficientNet, MobileNetV3)
4. Improve preprocessing (color correction, augmentation)

---

## Support & Kontak

Jika ada pertanyaan atau issue:
1. Cek dokumentasi di folder proyek
2. Lihat Android logs: `adb logcat`
3. Buka issue di repository (jika ada)

---

**🌾 Selamat Menggunakan PROSPERA!**

*Aplikasi ini dibuat untuk membantu petani Indonesia mengenal tanah mereka dan meningkatkan hasil panen.*

---

**Terakhir Update:** 21 Desember 2025
