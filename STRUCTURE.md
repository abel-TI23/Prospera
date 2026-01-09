# 📁 Struktur Proyek PROSPERA

```
Prospera/
├── App.js                          # 🎯 Main application file
├── app.json                        # ⚙️ Expo configuration
├── package.json                    # 📦 Dependencies
├── metro.config.js                 # 🚇 Metro bundler config (KRITIKAL!)
├── README.md                       # 📖 Dokumentasi lengkap
├── COMMANDS.md                     # 🚀 Cheatsheet perintah
├── quick-start.sh                  # 🏃 Script setup cepat
│
├── assets/                         # 🖼️ Asset files
│   └── prospera_soil_model (with T4 processed 62% accc).tflite  # 🧠 Model AI
│
├── utils/                          # 🔧 Utility functions
│   ├── imageProcessor.js           # 🖼️ Image to tensor conversion
│   └── imageProcessorAlternative.js # 🔄 Alternatif image processor
│
├── node_modules/                   # 📚 Dependencies (auto-generated)
│
├── android/                        # 🤖 Native Android code (auto-generated)
│   ├── app/
│   │   ├── build/
│   │   │   └── outputs/
│   │   │       └── apk/            # 📱 APK output location
│   │   └── src/
│   └── gradle/
│
└── ios/                            # 🍎 Native iOS code (auto-generated)
```

## 📄 File Penting dan Fungsinya

### App.js
**Fungsi:** Aplikasi utama React Native
**Isi:**
- Permission handling (kamera)
- UI Components (camera, buttons, results)
- Image capture & preview
- Image preprocessing (resize 224x224)
- TensorFlow Lite inference
- Result display dengan rekomendasi

**Dependencies:**
- `expo-camera` → Capture foto
- `expo-image-manipulator` → Resize gambar
- `expo-file-system` → Baca file
- `react-native-fast-tflite` → Run model AI
- `react-native-safe-area-context` → Safe area layout

### metro.config.js ⚠️ KRITIKAL
**Fungsi:** Konfigurasi Metro bundler agar bisa load file .tflite

**Kenapa Penting:**
Tanpa ini, React Native tidak akan mengenali file .tflite sebagai asset dan aplikasi akan crash dengan error "Cannot find module".

**Isi:**
```javascript
config.resolver.assetExts.push('tflite');
```

### app.json
**Fungsi:** Konfigurasi Expo project

**Isi Penting:**
- Package name: `com.prospera.soildetection`
- Permissions: CAMERA, READ/WRITE_EXTERNAL_STORAGE
- Plugins: expo-camera dengan permission message
- Splash screen & icon configuration

### package.json
**Fungsi:** Dependencies dan scripts

**Dependencies Utama:**
- `expo` ~50.0.0
- `react-native-fast-tflite` ^1.1.1 (Native module!)
- `expo-camera` ~14.0.0
- `expo-image-manipulator` ~11.8.0
- `expo-file-system` ~16.0.0

**Scripts:**
- `android`: Run Android development build
- `prebuild`: Generate native code
- `start`: Start Metro bundler

### utils/imageProcessor.js
**Fungsi:** Konversi gambar (URI) ke Float32Array untuk input model

**Proses:**
1. Baca gambar sebagai base64
2. Decode ke binary buffer
3. Ekstrak pixel RGB
4. Normalize (0-255 → 0.0-1.0)
5. Return Float32Array[224×224×3]

**Note:** Ini adalah implementasi JavaScript pure. Jika lambat atau tidak akurat, gunakan alternatif.

### utils/imageProcessorAlternative.js
**Fungsi:** Alternatif image processing dengan pendekatan berbeda

**Metode:**
1. `imageToTensorCanvas()` - Gunakan Canvas API (untuk web/hybrid)
2. `imageToTensorSimple()` - Simplified parsing
3. `imageToTensorTFJS()` - Menggunakan TensorFlow.js (TODO)

## 🧠 Model AI Specification

**File:** `assets/prospera_soil_model (with T4 processed 62% accc).tflite`

**Size:** ~2.8 MB

**Input:**
- Shape: [1, 224, 224, 3]
- Type: Float32
- Range: 0.0 - 1.0 (normalized)
- Format: RGB (bukan BGR!)

**Output:**
- Shape: [1, 5]
- Type: Float32 (probabilities)
- Range: 0.0 - 1.0 (sum = 1.0)

**Classes (Index):**
0. Tanah_Gambut
1. Tanah_Liat
2. Tanah_Merah_Kuning
3. Tanah_Pasir
4. Tanah_Subur_Humus

## 🔄 Flow Aplikasi

```
1. Open App
   ↓
2. Request Camera Permission
   ↓
3. User taps "Ambil Foto"
   ↓
4. Camera opens (CameraView)
   ↓
5. User takes photo → capturedImage (URI)
   ↓
6. User taps "Analisis Tanah"
   ↓
7. Preprocessing:
   - Resize to 224x224 (expo-image-manipulator)
   - Convert to Float32Array (imageProcessor)
   - Normalize pixels (÷ 255.0)
   ↓
8. Inference:
   - model.runSync([tensorBuffer])
   - Get output probabilities[5]
   ↓
9. Post-processing:
   - Find max probability → index
   - Map index to SOIL_CLASSES
   - Display result + recommendations
   ↓
10. Show Result Card with UI
```

## 🔐 Permissions (Android)

Didefinisikan di `app.json`:

```json
"permissions": [
  "android.permission.CAMERA",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE"
]
```

Runtime permission handling di `App.js` menggunakan:
```javascript
const [permission, requestPermission] = useCameraPermissions();
```

## 🏗️ Build Process

### Development Build Flow:
```
1. npx expo prebuild
   → Generate android/ and ios/ folders
   → Install native dependencies
   → Configure native modules

2. npx expo run:android
   → Build Android APK
   → Install to device/emulator
   → Start Metro bundler
   → Launch app

3. npx expo start --dev-client
   → Start Metro bundler
   → Enable hot reload
   → Connect to already-installed app
```

### Why Prebuild Required?
Karena `react-native-fast-tflite` adalah **native module** (bukan pure JS), maka:
- ❌ Tidak bisa pakai Expo Go biasa
- ✅ Harus generate native code via prebuild
- ✅ Build sebagai native Android app

## 🐛 Common Issues & Solutions

### Issue: "Cannot find module './assets/prospera_soil_model.tflite'"
**Penyebab:** File tidak ada atau nama salah
**Solusi:**
- Cek `ls assets/*.tflite`
- Update `require()` di App.js sesuai nama file exact
- Restart Metro: `npx expo start --clear`

### Issue: "Model loading failed"
**Penyebab:** Metro tidak recognize .tflite extension
**Solusi:**
- Pastikan `metro.config.js` ada dan correct
- Rebuild: `npx expo run:android`

### Issue: "Inference error" / "Invalid input"
**Penyebab:** Tensor shape atau format salah
**Solusi:**
- Cek input shape = 224×224×3
- Verifikasi normalisasi (0-1)
- Debug dengan console.log tensorBuffer

### Issue: Aplikasi crash saat analisis
**Penyebab:** Memory issue atau model corrupt
**Solusi:**
- Test dengan gambar lebih kecil
- Verifikasi model file integrity
- Check Android logs: `adb logcat`

## 📱 Testing Checklist

- [ ] Permission dialog muncul
- [ ] Kamera bisa dibuka
- [ ] Foto bisa diambil
- [ ] Preview foto muncul
- [ ] Model ter-load (check status)
- [ ] Analisis berjalan tanpa error
- [ ] Hasil deteksi ditampilkan
- [ ] Rekomendasi muncul
- [ ] Probabilitas semua kelas tampil
- [ ] Bisa analisis foto kedua (reset state)

## 🎨 UI Components

**Screens:**
1. Permission Screen - Request camera access
2. Main Screen - Photo preview + buttons
3. Camera Screen - Full screen camera
4. Result Screen - Analysis results

**Main Components:**
- Header (Logo + title)
- Image Preview Container
- Action Buttons (Ambil Foto, Analisis)
- Result Card (Soil type + recommendations)
- Probability Bars (Visual breakdown)

**Color Scheme:**
- Primary: #4CAF50 (Green - Agriculture theme)
- Secondary: #2196F3 (Blue)
- Background: #f5f5f5 (Light gray)
- Cards: #FFFFFF (White)

---

**Last Updated:** 21 Desember 2025
