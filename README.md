# 🌱 PROSPERA - Aplikasi Deteksi Jenis Tanah dengan AI

Aplikasi Android berbasis React Native + Expo untuk mendeteksi 5 jenis tanah menggunakan TensorFlow Lite secara offline.

## 📋 Persyaratan

- Node.js 18+ 
- Android Studio (untuk emulator) atau HP Android dengan USB Debugging
- Model file: `prospera_soil_model.tflite` (harus ada di folder `assets/`)

## 🚀 Cara Setup & Menjalankan

### 1. Clone/Setup Proyek

Jika belum membuat proyek, jalankan:

```bash
# Buat proyek baru
npx create-expo-app@latest Prospera --template blank

cd Prospera

# Install dependencies
npx expo install expo-camera expo-image-manipulator expo-file-system expo-asset react-native-safe-area-context

npm install react-native-fast-tflite
```

### 2. Copy Model File

Pastikan file model TensorFlow Lite ada di lokasi yang benar:

```bash
# Buat folder assets jika belum ada
mkdir -p assets

# Copy model file Anda
cp /path/to/prospera_soil_model.tflite assets/
```

**PENTING:** Nama file di `App.js` harus sesuai:
```javascript
const model = useTensorflowModel(require('./assets/prospera_soil_model.tflite'));
```

Jika nama file Anda berbeda (misalnya dengan tanda kurung), ubah di `App.js`:
```javascript
// Contoh jika nama file: "prospera_soil_model (with T4 processed 62% accc).tflite"
const model = useTensorflowModel(
  require('./assets/prospera_soil_model (with T4 processed 62% accc).tflite')
);
```

### 3. Prebuild (Generate Native Code)

Karena menggunakan `react-native-fast-tflite` (native module), kita tidak bisa pakai Expo Go biasa. Harus prebuild:

```bash
# Generate folder android/ dan ios/
npx expo prebuild
```

Jika ada error atau ingin fresh start:
```bash
npx expo prebuild --clean
```

### 4. Jalankan di Android

#### Opsi A: Menggunakan Emulator Android Studio

1. Buka Android Studio
2. Start emulator (AVD Manager)
3. Jalankan:

```bash
npx expo run:android
```

#### Opsi B: Menggunakan HP Fisik (USB Debugging)

1. **Aktifkan USB Debugging di HP:**
   - Masuk Settings → About Phone
   - Tap "Build Number" 7x hingga Developer Mode aktif
   - Kembali ke Settings → Developer Options
   - Aktifkan "USB Debugging"

2. **Hubungkan HP ke komputer via USB**

3. **Verifikasi koneksi:**
   ```bash
   adb devices
   ```
   Harus muncul device ID HP Anda.

4. **Jalankan aplikasi:**
   ```bash
   npx expo run:android
   ```

### 5. Development Mode

Untuk development dengan hot reload:

```bash
# Terminal 1: Start Metro bundler
npx expo start --dev-client

# Terminal 2: Build & install (sekali saja)
npx expo run:android
```

Setelah terinstall, Anda bisa reload dengan:
- Shake HP → pilih "Reload"
- Atau tekan `r` di terminal Metro

## 🎯 Cara Menggunakan Aplikasi

1. **Berikan Izin Kamera** saat pertama kali membuka aplikasi
2. **Tekan "Ambil Foto"** untuk membuka kamera
3. **Foto sampel tanah** dengan jelas
4. **Tekan "Analisis Tanah"** untuk mendeteksi jenis tanah
5. **Lihat Hasil:**
   - Jenis tanah terdeteksi
   - Tingkat keyakinan (confidence %)
   - Rekomendasi tanaman yang cocok
   - Detail probabilitas semua kelas

## 📊 Jenis Tanah yang Bisa Dideteksi

1. **Tanah Gambut** → Rekomendasi: Nanas, Sawit
2. **Tanah Liat** → Rekomendasi: Padi, Genjer
3. **Tanah Merah Kuning** → Rekomendasi: Jagung, Singkong + Kapur
4. **Tanah Pasir** → Rekomendasi: Kelapa, Umbi
5. **Tanah Subur Humus** → Rekomendasi: Cabai, Tomat

## 🔧 Troubleshooting

### Error: "Cannot find module './assets/prospera_soil_model.tflite'"

**Solusi:**
- Pastikan file model ada di folder `assets/`
- Pastikan nama file di `require()` sesuai persis dengan nama file asli
- Jalankan `npx expo start --clear` untuk clear cache

### Error: "Model loading failed" atau "Model is undefined"

**Solusi:**
- Cek `metro.config.js` sudah include ekstensi `.tflite`
- Restart Metro bundler: `npx expo start --clear`
- Rebuild aplikasi: `npx expo run:android`

### Error: "INSTALL_FAILED" saat run:android

**Solusi:**
```bash
# Uninstall aplikasi lama
adb uninstall com.prospera.soildetection

# Rebuild
npx expo run:android
```

### Image Processing Error / Inference Failed

**Solusi:**
- Pastikan gambar tidak terlalu besar (max 5MB)
- Cek format gambar adalah JPEG/PNG
- Lihat console log untuk detail error
- Coba foto dengan pencahayaan yang baik

### Aplikasi Crash saat Analisis

**Solusi:**
- Pastikan model file tidak corrupt
- Cek input shape model (harus 224x224x3)
- Verifikasi model format adalah TFLite v3
- Test dengan gambar yang lebih sederhana

## 📱 Build APK untuk Produksi

Untuk membuat APK yang bisa didistribusikan:

```bash
# Build APK
eas build --platform android --profile preview

# Atau build lokal (butuh Android Studio)
cd android
./gradlew assembleRelease

# APK hasil ada di:
# android/app/build/outputs/apk/release/app-release.apk
```

## 🔬 Spesifikasi Model

- **Input Shape:** [1, 224, 224, 3]
- **Input Type:** Float32
- **Normalization:** Pixel values / 255.0
- **Output Shape:** [1, 5]
- **Output Type:** Float32 (probabilities)

## 📝 Catatan Penting

1. **Tidak bisa pakai Expo Go** karena ada native module (`react-native-fast-tflite`)
2. **Harus prebuild** setiap kali ada perubahan native dependencies
3. **Model berjalan offline** setelah diinstall
4. **Ukuran APK** sekitar 50-80MB tergantung ukuran model

## 🤝 Kontribusi

Untuk meningkatkan akurasi:
- Tambahkan lebih banyak data training
- Gunakan model yang lebih besar (MobileNetV3, EfficientNet)
- Implementasi pre-processing yang lebih baik

## 📄 Lisensi

MIT License

---

**Developed with ❤️ for Indonesian Farmers**
