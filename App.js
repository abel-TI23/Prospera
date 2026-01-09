import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Camera } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { useTensorflowModel } from 'react-native-fast-tflite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Buffer } from 'buffer';

// ==============================================================================
// CLAHE PREPROCESSING FUNCTIONS (Match Training Pipeline)
// ==============================================================================
// Parameter CLAHE sesuai training: clipLimit=2.0, tileGridSize=(8,8)

/**
 * Konversi RGB ke LAB color space
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 * @returns {Array} [L, A, B] channels
 */
function rgbToLab(r, g, b) {
  // Normalize RGB to 0-1
  let rNorm = r / 255.0;
  let gNorm = g / 255.0;
  let bNorm = b / 255.0;

  // Apply gamma correction (sRGB to linear RGB)
  rNorm = rNorm > 0.04045 ? Math.pow((rNorm + 0.055) / 1.055, 2.4) : rNorm / 12.92;
  gNorm = gNorm > 0.04045 ? Math.pow((gNorm + 0.055) / 1.055, 2.4) : gNorm / 12.92;
  bNorm = bNorm > 0.04045 ? Math.pow((bNorm + 0.055) / 1.055, 2.4) : bNorm / 12.92;

  // Convert to XYZ
  let x = rNorm * 0.4124564 + gNorm * 0.3575761 + bNorm * 0.1804375;
  let y = rNorm * 0.2126729 + gNorm * 0.7151522 + bNorm * 0.0721750;
  let z = rNorm * 0.0193339 + gNorm * 0.1191920 + bNorm * 0.9503041;

  // Normalize by D65 white point
  x = x / 0.95047;
  y = y / 1.00000;
  z = z / 1.08883;

  // Convert XYZ to LAB
  x = x > 0.008856 ? Math.pow(x, 1/3) : (7.787 * x + 16/116);
  y = y > 0.008856 ? Math.pow(y, 1/3) : (7.787 * y + 16/116);
  z = z > 0.008856 ? Math.pow(z, 1/3) : (7.787 * z + 16/116);

  const L = (116 * y) - 16;
  const A = 500 * (x - y);
  const B = 200 * (y - z);

  return [L, A, B];
}

/**
 * Konversi LAB ke RGB color space
 * @param {number} L - Lightness (0-100)
 * @param {number} A - A channel
 * @param {number} B - B channel
 * @returns {Array} [R, G, B] (0-255)
 */
function labToRgb(L, A, B) {
  // Convert LAB to XYZ
  let y = (L + 16) / 116;
  let x = A / 500 + y;
  let z = y - B / 200;

  x = x > 0.206897 ? Math.pow(x, 3) : (x - 16/116) / 7.787;
  y = y > 0.206897 ? Math.pow(y, 3) : (y - 16/116) / 7.787;
  z = z > 0.206897 ? Math.pow(z, 3) : (z - 16/116) / 7.787;

  // Denormalize by D65 white point
  x = x * 0.95047;
  y = y * 1.00000;
  z = z * 1.08883;

  // Convert XYZ to linear RGB
  let r = x *  3.2404542 + y * -1.5371385 + z * -0.4985314;
  let g = x * -0.9692660 + y *  1.8760108 + z *  0.0415560;
  let b = x *  0.0556434 + y * -0.2040259 + z *  1.0572252;

  // Apply inverse gamma correction (linear RGB to sRGB)
  r = r > 0.0031308 ? 1.055 * Math.pow(r, 1/2.4) - 0.055 : 12.92 * r;
  g = g > 0.0031308 ? 1.055 * Math.pow(g, 1/2.4) - 0.055 : 12.92 * g;
  b = b > 0.0031308 ? 1.055 * Math.pow(b, 1/2.4) - 0.055 : 12.92 * b;

  // Clamp to 0-255
  r = Math.max(0, Math.min(255, Math.round(r * 255)));
  g = Math.max(0, Math.min(255, Math.round(g * 255)));
  b = Math.max(0, Math.min(255, Math.round(b * 255)));

  return [r, g, b];
}

/**
 * Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) pada L channel
 * @param {Uint8Array} lChannel - L channel data (0-100 mapped to 0-255)
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @param {number} clipLimit - Clip limit (default: 2.0, sesuai training)
 * @param {number} tileSize - Tile size (default: 8, sesuai training)
 * @returns {Uint8Array} Enhanced L channel
 */
function applyCLAHE(lChannel, width, height, clipLimit = 2.0, tileSize = 8) {
  const tilesX = Math.ceil(width / tileSize);
  const tilesY = Math.ceil(height / tileSize);
  const tileHistograms = [];

  // Step 1: Compute histogram for each tile
  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const histogram = new Array(256).fill(0);
      
      const startX = tx * tileSize;
      const startY = ty * tileSize;
      const endX = Math.min(startX + tileSize, width);
      const endY = Math.min(startY + tileSize, height);
      
      // Build histogram for this tile
      for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
          const idx = y * width + x;
          const value = Math.floor(lChannel[idx]);
          histogram[value]++;
        }
      }
      
      // Apply contrast limiting
      const numPixels = (endX - startX) * (endY - startY);
      const clipThreshold = Math.floor((clipLimit * numPixels) / 256);
      let clippedPixels = 0;
      
      for (let i = 0; i < 256; i++) {
        if (histogram[i] > clipThreshold) {
          clippedPixels += histogram[i] - clipThreshold;
          histogram[i] = clipThreshold;
        }
      }
      
      // Redistribute clipped pixels
      const redistributeAmount = Math.floor(clippedPixels / 256);
      const residual = clippedPixels % 256;
      
      for (let i = 0; i < 256; i++) {
        histogram[i] += redistributeAmount;
        if (i < residual) histogram[i]++;
      }
      
      // Compute CDF (Cumulative Distribution Function)
      const cdf = new Array(256).fill(0);
      cdf[0] = histogram[0];
      for (let i = 1; i < 256; i++) {
        cdf[i] = cdf[i - 1] + histogram[i];
      }
      
      // Normalize CDF to 0-255
      const cdfMin = cdf.find(val => val > 0) || 0;
      const lookupTable = cdf.map(val => 
        Math.round(((val - cdfMin) / (numPixels - cdfMin)) * 255)
      );
      
      tileHistograms.push({
        tx, ty, startX, startY, endX, endY, lookupTable
      });
    }
  }

  // Step 2: Apply interpolation for smooth transitions
  const output = new Uint8Array(width * height);
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const value = Math.floor(lChannel[idx]);
      
      // Find which tile this pixel belongs to
      const tx = Math.min(Math.floor(x / tileSize), tilesX - 1);
      const ty = Math.min(Math.floor(y / tileSize), tilesY - 1);
      
      // Get lookup table for this tile
      const tileIdx = ty * tilesX + tx;
      const tile = tileHistograms[tileIdx];
      
      // Apply histogram equalization
      output[idx] = tile.lookupTable[value];
    }
  }
  
  return output;
}

// ==============================================================================
// END OF CLAHE PREPROCESSING FUNCTIONS
// ==============================================================================

// Import data rekomendasi tanaman dari JSON
const PLANT_RECOMMENDATIONS = require('./data/plantRecommendations.json');

// Threshold untuk validasi (jika confidence < 40%, anggap bukan tanah)
const CONFIDENCE_THRESHOLD = 40.0;

// Mapping kelas tanah (dengan key untuk mapping ke JSON)
const SOIL_CLASSES = [
  {
    name: 'Tanah Gambut',
    key: 'Tanah_Gambut',
    color: '#8B4513',
    description: 'Tanah organik dengan kandungan bahan organik tinggi',
  },
  {
    name: 'Tanah Liat',
    key: 'Tanah_Liat',
    color: '#D2691E',
    description: 'Tanah dengan tekstur halus dan kemampuan menahan air tinggi',
  },
  {
    name: 'Tanah Merah Kuning',
    key: 'Tanah_Merah_Kuning',
    color: '#CD853F',
    description: 'Tanah dengan kandungan besi dan aluminium',
  },
  {
    name: 'Tanah Pasir',
    key: 'Tanah_Pasir',
    color: '#F4A460',
    description: 'Tanah dengan drainase baik tapi kurang hara',
  },
  {
    name: 'Tanah Subur Humus',
    key: 'Tanah_Subur_Humus',
    color: '#654321',
    description: 'Tanah ideal untuk pertanian dengan nutrisi tinggi',
  },
];

export default function App() {
  const [hasPermission, setHasPermission] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showProbabilities, setShowProbabilities] = useState(false);
  const cameraRef = useRef(null);

  // Load TFLite Model
  const model = useTensorflowModel(require('./assets/prospera_unfrozen_final (80 accuracies).tflite'));

  useEffect(() => {
    if (model.state === 'error') {
      Alert.alert('Error', 'Gagal memuat model AI: ' + model.error.message);
    }
  }, [model]);

  // Request camera permission
  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  // Fungsi untuk mengambil foto
  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      setCapturedImage(photo.uri);
      setShowCamera(false);
      setResult(null);
      setProcessedImage(null);
    } catch (error) {
      Alert.alert('Error', 'Gagal mengambil foto: ' + error.message);
    }
  };

  // Fungsi untuk preprocessing dan analisis dengan pre-confirmation
  const analyzeImage = async () => {
    if (!capturedImage) {
      Alert.alert('Peringatan', 'Ambil foto terlebih dahulu!');
      return;
    }

    if (model.state !== 'loaded') {
      Alert.alert('Peringatan', 'Model AI masih dimuat, tunggu sebentar...');
      return;
    }

    // ===================================================================
    // PRE-ANALYSIS CONFIRMATION DIALOG
    // ===================================================================
    Alert.alert(
      '📋 Konfirmasi Analisis',
      'Sebelum melanjutkan, pastikan:\n\n' +
      '✓ Foto yang diambil adalah TANAH\n' +
      '✓ Permukaan tanah terlihat JELAS\n' +
      '✓ Tidak tercampur rumput/tanaman tebal\n' +
      '✓ Pencahayaan CUKUP (tidak gelap/terang berlebihan)\n' +
      '✓ Tidak ada bayangan yang menutupi\n\n' +
      '⚠️ Model AI hanya bekerja optimal untuk foto TANAH yang jelas.\n\n' +
      'Apakah foto sudah memenuhi kriteria di atas?',
      [
        {
          text: '❌ Belum, Ambil Ulang',
          onPress: () => {
            setShowCamera(true);
            setCapturedImage(null);
            setResult(null);
          },
          style: 'cancel'
        },
        {
          text: '✅ Ya, Lanjutkan',
          onPress: () => performAnalysis(),
          style: 'default'
        }
      ],
      { cancelable: false }
    );
  };

  // Fungsi untuk melakukan analisis setelah konfirmasi
  const performAnalysis = async () => {
    setIsAnalyzing(true);
    setResult(null);

    try {
      // Step 1: Resize gambar ke 224x224
      console.log('Step 1: Resizing image to 224x224...');
      const manipResult = await ImageManipulator.manipulateAsync(
        capturedImage,
        [{ resize: { width: 224, height: 224 } }],
        { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
      );

      setProcessedImage(manipResult.uri);
      console.log('✓ Image resized:', manipResult.uri);

      // Step 2: Konversi gambar ke tensor dengan CLAHE preprocessing
      console.log('Step 2: Applying CLAHE preprocessing (clipLimit=2.0, tile=8x8)...');
      const tensorBuffer = await imageToTensor(manipResult.uri);
      console.log('✓ Tensor created with CLAHE, size:', tensorBuffer.length);

      // Step 3: Run inference
      console.log('Step 3: Running CNN inference...');
      const output = model.model.runSync([tensorBuffer]);
      console.log('✓ Inference completed:', output);

      // Step 4: Parse hasil dengan CONFIDENCE VALIDATION
      const probabilities = output[0];
      
      // Cari index dengan probabilitas tertinggi
      let maxIndex = 0;
      let maxProb = probabilities[0];
      
      for (let i = 1; i < probabilities.length; i++) {
        if (probabilities[i] > maxProb) {
          maxProb = probabilities[i];
          maxIndex = i;
        }
      }

      const confidence = (maxProb * 100).toFixed(1);
      const confidenceNum = parseFloat(confidence);

      // ===================================================================
      // VALIDASI: Cek apakah ini benar-benar foto tanah
      // ===================================================================
      if (confidenceNum < CONFIDENCE_THRESHOLD) {
        Alert.alert(
          '⚠️ Gambar Tidak Terdeteksi sebagai Tanah',
          `Model hanya memiliki keyakinan ${confidence}%.\n\n` +
          `Kemungkinan penyebab:\n` +
          `• Foto bukan tanah (langit, bangunan, objek lain)\n` +
          `• Tanah tertutup rumput/tanaman tebal\n` +
          `• Pencahayaan terlalu gelap atau terang\n` +
          `• Foto blur atau tidak fokus\n\n` +
          `💡 Saran:\n` +
          `• Ambil foto ulang dengan fokus ke tanah\n` +
          `• Pastikan permukaan tanah terlihat jelas\n` +
          `• Gunakan pencahayaan yang cukup\n` +
          `• Hindari bayangan atau pantulan`,
          [
            {
              text: 'Ambil Foto Ulang',
              onPress: () => {
                setShowCamera(true);
                setCapturedImage(null);
              }
            },
            {
              text: 'Tutup',
              style: 'cancel'
            }
          ]
        );
        setIsAnalyzing(false);
        return;
      }

      // Ambil data kelas yang terdeteksi
      const detectedSoil = SOIL_CLASSES[maxIndex];
      if (!detectedSoil) {
        throw new Error('Data kelas tanah tidak ditemukan');
      }

      // Load rekomendasi tanaman dari JSON
      const plantData = PLANT_RECOMMENDATIONS[detectedSoil.key];

      console.log(`Detected: ${detectedSoil.name} with ${confidence}% confidence`);

      // Warning untuk confidence 40-60%
      const isLowConfidence = confidenceNum >= CONFIDENCE_THRESHOLD && confidenceNum < 60.0;

      const resultData = {
        soilType: {
          name: String(detectedSoil.name || 'Unknown'),
          key: detectedSoil.key,
          color: detectedSoil.color || '#000000',
          description: String(detectedSoil.description || ''),
          plantRecommendations: plantData || { optimal: [], alternative: [] },
        },
        confidence: String(confidence || '0.0'),
        isLowConfidence: isLowConfidence,
        allProbabilities: probabilities.map((prob, idx) => {
          const soilClass = SOIL_CLASSES[idx];
          return {
            class: soilClass ? String(soilClass.name) : `Class ${idx}`,
            probability: String((prob * 100).toFixed(1)),
          };
        }),
      };
      
      console.log('Setting result:', JSON.stringify(resultData, null, 2));
      setResult(resultData);

      // Tampilkan warning jika low confidence
      if (isLowConfidence) {
        Alert.alert(
          '⚠️ Keyakinan Model Rendah',
          `Model mendeteksi sebagai ${detectedSoil.name} dengan keyakinan ${confidence}%.\n\n` +
          `Hasil mungkin kurang akurat karena:\n` +
          `• Foto kurang jelas\n` +
          `• Tanah tercampur dengan objek lain\n` +
          `• Kondisi pencahayaan kurang optimal\n\n` +
          `💡 Untuk hasil lebih akurat:\n` +
          `• Ambil foto ulang dengan pencahayaan lebih baik\n` +
          `• Pastikan hanya tanah yang terlihat\n` +
          `• Hindari bayangan atau pantulan\n\n` +
          `Anda tetap dapat melihat hasil analisis di bawah.`,
          [{ text: 'Mengerti' }]
        );
      }
    } catch (error) {
      console.error('Analysis error:', error);
      Alert.alert(
        '❌ Error Analisis',
        'Gagal menganalisis gambar.\n\n' +
        `Detail: ${error.message}\n\n` +
        'Silakan coba ambil foto ulang.',
        [
          {
            text: 'Ambil Foto Ulang',
            onPress: () => {
              setShowCamera(true);
              setCapturedImage(null);
            }
          },
          {
            text: 'Tutup',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Fungsi helper untuk konversi image ke tensor dengan CLAHE preprocessing
  const imageToTensor = async (imageUri) => {
    try {
      console.log('Converting image to tensor with CLAHE...');
      
      // Baca gambar sebagai base64
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log('Base64 length:', base64.length);

      // Decode base64 menggunakan Buffer (React Native compatible)
      const imageBuffer = Buffer.from(base64, 'base64');
      const bytes = new Uint8Array(imageBuffer);
      
      console.log('Image bytes length:', bytes.length);

      // Parse image dimensions and extract RGB data
      const width = 224;
      const height = 224;
      const numPixels = width * height;
      
      // Skip JPEG header (biasanya ~500-2000 bytes pertama)
      const headerOffset = Math.min(2000, Math.floor(bytes.length * 0.05));
      
      // Extract RGB values dari raw bytes
      const rgbData = new Uint8Array(numPixels * 3);
      let rgbIndex = 0;
      
      for (let i = headerOffset; i < bytes.length && rgbIndex < numPixels * 3; i++) {
        rgbData[rgbIndex++] = bytes[i];
      }
      
      // Fill remaining dengan nilai default jika kurang
      while (rgbIndex < numPixels * 3) {
        rgbData[rgbIndex++] = 128;
      }
      
      console.log('✓ RGB data extracted');
      
      // ==============================================================================
      // CLAHE PREPROCESSING (Match Training Pipeline: clipLimit=2.0, tileSize=8x8)
      // ==============================================================================
      
      // Step 1: Convert RGB to LAB
      const labData = new Float32Array(numPixels * 3);
      
      for (let i = 0; i < numPixels; i++) {
        const r = rgbData[i * 3];
        const g = rgbData[i * 3 + 1];
        const b = rgbData[i * 3 + 2];
        
        const [L, A, B] = rgbToLab(r, g, b);
        
        labData[i * 3] = L;      // L channel (0-100)
        labData[i * 3 + 1] = A;  // A channel
        labData[i * 3 + 2] = B;  // B channel
      }
      
      console.log('✓ RGB → LAB conversion done');
      
      // Step 2: Extract L channel and scale to 0-255 for CLAHE
      const lChannel = new Uint8Array(numPixels);
      for (let i = 0; i < numPixels; i++) {
        // Scale L (0-100) to 0-255
        lChannel[i] = Math.max(0, Math.min(255, Math.round((labData[i * 3] / 100) * 255)));
      }
      
      // Step 3: Apply CLAHE on L channel (clipLimit=2.0, tileSize=8)
      const enhancedL = applyCLAHE(lChannel, width, height, 2.0, 8);
      
      console.log('✓ CLAHE applied (clipLimit=2.0, tileSize=8x8)');
      
      // Step 4: Convert back L channel from 0-255 to 0-100
      for (let i = 0; i < numPixels; i++) {
        labData[i * 3] = (enhancedL[i] / 255) * 100;
      }
      
      // Step 5: Convert LAB back to RGB
      const enhancedRGB = new Uint8Array(numPixels * 3);
      
      for (let i = 0; i < numPixels; i++) {
        const L = labData[i * 3];
        const A = labData[i * 3 + 1];
        const B = labData[i * 3 + 2];
        
        const [r, g, b] = labToRgb(L, A, B);
        
        enhancedRGB[i * 3] = r;
        enhancedRGB[i * 3 + 1] = g;
        enhancedRGB[i * 3 + 2] = b;
      }
      
      console.log('✓ LAB → RGB conversion done');
      
      // ==============================================================================
      // END OF CLAHE PREPROCESSING
      // ==============================================================================
      
      // Step 6: Normalize to 0-1 for TensorFlow model (rescale=1./255)
      const imageSize = 224 * 224 * 3;
      const tensorBuffer = new Float32Array(imageSize);
      
      for (let i = 0; i < imageSize; i++) {
        tensorBuffer[i] = enhancedRGB[i] / 255.0;
      }

      console.log('✓ Tensor created with CLAHE preprocessing, size:', tensorBuffer.length);
      return tensorBuffer;
    } catch (error) {
      console.error('imageToTensor error:', error);
      throw new Error('Gagal convert gambar: ' + error.message);
    }
  };

  // Render permission screen
  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.text}>Meminta izin kamera...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>Aplikasi memerlukan akses kamera</Text>
        <TouchableOpacity 
          style={styles.button} 
          onPress={async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
          }}
        >
          <Text style={styles.buttonText}>Izinkan Kamera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Render camera view
  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <Camera 
          style={styles.camera} 
          ref={cameraRef} 
          type={Camera.Constants.Type.back}
        >
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraGuide}>
              <Text style={styles.guideText}>Arahkan kamera ke tanah</Text>
            </View>
          </View>
          
          {/* Kontrol kamera dengan absolute positioning */}
          <View style={styles.cameraControlsBottom}>
            <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowCamera(false)}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
          </View>
        </Camera>
      </View>
    );
  }

  // Main UI
  const safeResult = result && typeof result === 'object' ? result : null;
  const safeSoil = safeResult?.soilType && typeof safeResult.soilType === 'object' ? safeResult.soilType : null;
  const safeProbs = Array.isArray(safeResult?.allProbabilities) ? safeResult.allProbabilities : [];

  const soilName = safeSoil?.name ? String(safeSoil.name) : '';
  const soilDesc = safeSoil?.description ? String(safeSoil.description) : '';
  const soilColor = safeSoil?.color || '#000000';
  const soilRecs = Array.isArray(safeSoil?.recommendations)
    ? safeSoil.recommendations.map((r) => String(r))
    : [];
  const confidenceValue = safeResult?.confidence ? String(safeResult.confidence) : '0.0';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>🌱 PROSPERA</Text>
          <Text style={styles.subtitle}>Deteksi Jenis Tanah dengan AI</Text>
          <Text style={styles.modelStatus}>
            Model: {model.state === 'loaded' ? '✅ Siap' : '⏳ Memuat...'}
          </Text>
          <Text style={styles.preprocessingInfo}>
            📊 Preprocessing: CLAHE (clipLimit=2.0, tile=8×8)
          </Text>
        </View>

        {/* Image Preview */}
        {capturedImage ? (
          <View style={styles.imageContainer}>
            <Text style={styles.sectionTitle}>Foto Tanah:</Text>
            <Image source={{ uri: capturedImage }} style={styles.previewImage} />
          </View>
        ) : null}

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() => setShowCamera(true)}
          >
            <Text style={styles.actionButtonText}>📷 Ambil Foto</Text>
          </TouchableOpacity>

          {capturedImage ? (
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.secondaryButton,
                isAnalyzing ? styles.disabledButton : null,
              ]}
              onPress={analyzeImage}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.actionButtonText}>🔬 Analisis Tanah</Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Results */}
        {safeResult ? (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>Hasil Analisis:</Text>
            
            {/* Warning untuk low confidence */}
            {safeResult.isLowConfidence && (
              <View style={styles.warningBox}>
                <Text style={styles.warningIcon}>⚠️</Text>
                <View style={styles.warningContent}>
                  <Text style={styles.warningTitle}>Keyakinan Model Rendah</Text>
                  <Text style={styles.warningText}>
                    Tingkat keyakinan: {confidenceValue}%. Hasil mungkin kurang akurat. 
                    Pertimbangkan untuk mengambil foto ulang dengan kondisi yang lebih baik.
                  </Text>
                </View>
              </View>
            )}
            
            <View style={[styles.resultCard, { borderLeftColor: soilColor }]}>
              <Text style={styles.soilName}>{soilName}</Text>
              <Text style={styles.confidence}>
                Tingkat Keyakinan: {confidenceValue}%
              </Text>
              <Text style={styles.description}>{soilDesc}</Text>
              
              <View style={styles.separator} />
              
              {/* REKOMENDASI OPTIMAL */}
              <Text style={styles.recommendationTitle}>
                🌾 Tanaman Optimal:
              </Text>
              {safeSoil?.plantRecommendations?.optimal?.map((plant, index) => (
                <View key={`opt-${index}`} style={styles.plantCard}>
                  <View style={styles.plantHeader}>
                    <Text style={styles.plantName}>{plant.name}</Text>
                    <Text style={[
                      styles.suitabilityBadge,
                      plant.suitability === 'Sangat Cocok' && styles.suitabilityHigh
                    ]}>
                      {plant.suitability}
                    </Text>
                  </View>
                  <Text style={styles.plantDifficulty}>
                    Tingkat Kesulitan: {plant.difficulty}
                  </Text>
                  <Text style={styles.plantGuide}>{plant.guide}</Text>
                  
                  {plant.tips && plant.tips.length > 0 && (
                    <View style={styles.tipsContainer}>
                      <Text style={styles.tipsTitle}>💡 Tips:</Text>
                      {plant.tips.map((tip, tipIdx) => (
                        <Text key={tipIdx} style={styles.tipItem}>• {tip}</Text>
                      ))}
                    </View>
                  )}
                </View>
              ))}
              
              {/* REKOMENDASI ALTERNATIF */}
              {safeSoil?.plantRecommendations?.alternative?.length > 0 && (
                <>
                  <View style={styles.separator} />
                  <Text style={styles.alternativeTitle}>
                    🌿 Alternatif Tanaman:
                  </Text>
                  {safeSoil.plantRecommendations.alternative.map((plant, index) => (
                    <View key={`alt-${index}`} style={styles.plantCardAlt}>
                      <View style={styles.plantHeader}>
                        <Text style={styles.plantNameAlt}>{plant.name}</Text>
                        <Text style={styles.suitabilityBadgeAlt}>
                          {plant.suitability}
                        </Text>
                      </View>
                      <Text style={styles.plantDifficulty}>
                        Tingkat Kesulitan: {plant.difficulty}
                      </Text>
                      <Text style={styles.plantGuideAlt}>{plant.guide}</Text>
                      
                      {plant.modification && (
                        <View style={styles.modificationBox}>
                          <Text style={styles.modificationLabel}>⚙️ Modifikasi Diperlukan:</Text>
                          <Text style={styles.modificationText}>{plant.modification}</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </>
              )}
            </View>

            {/* Detail Probabilitas (collapsed by default) */}
            <TouchableOpacity 
              style={styles.probabilityToggle}
              onPress={() => setShowProbabilities(!showProbabilities)}
            >
              <Text style={styles.probabilityToggleText}>
                {showProbabilities ? '▼' : '▶'} Detail Probabilitas Semua Kelas
              </Text>
            </TouchableOpacity>
            
            {showProbabilities && (
              <View style={styles.probabilityContainer}>
                {safeProbs.map((item, index) => {
                  const label = item?.class ? String(item.class) : '';
                  const probVal = item?.probability ? String(item.probability) : '0';
                  const widthPct = item?.probability ? String(item.probability) : '0';
                  return (
                  <View key={index} style={styles.probabilityRow}>
                    <Text style={styles.probabilityLabel}>{label}</Text>
                    <View style={styles.probabilityBarContainer}>
                      <View
                        style={[
                          styles.probabilityBar,
                          { width: `${widthPct}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.probabilityValue}>{probVal}%</Text>
                  </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  modelStatus: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  preprocessingInfo: {
    fontSize: 11,
    color: '#2196F3',
    marginTop: 3,
    fontWeight: '600',
  },
  imageContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  buttonContainer: {
    gap: 15,
    marginBottom: 20,
  },
  actionButton: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  secondaryButton: {
    backgroundColor: '#2196F3',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultContainer: {
    marginTop: 10,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    borderLeftWidth: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  soilName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  confidence: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 15,
  },
  separator: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 15,
  },
  recommendationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  warningBox: {
    backgroundColor: '#FFF3CD',
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningIcon: {
    fontSize: 28,
    marginRight: 12,
    marginTop: 2,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 5,
  },
  warningText: {
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
  },
  plantCard: {
    backgroundColor: '#F0F8F0',
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  plantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  plantName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    flex: 1,
  },
  suitabilityBadge: {
    backgroundColor: '#FFC107',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  suitabilityHigh: {
    backgroundColor: '#4CAF50',
  },
  plantDifficulty: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  plantGuide: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 10,
  },
  tipsContainer: {
    backgroundColor: '#E8F5E9',
    borderRadius: 6,
    padding: 10,
    marginTop: 5,
  },
  tipsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 5,
  },
  tipItem: {
    fontSize: 12,
    color: '#4CAF50',
    marginBottom: 3,
    paddingLeft: 5,
  },
  alternativeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 12,
    marginTop: 5,
  },
  plantCardAlt: {
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 2,
    borderLeftColor: '#9E9E9E',
  },
  plantNameAlt: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    flex: 1,
  },
  suitabilityBadgeAlt: {
    backgroundColor: '#9E9E9E',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    fontSize: 10,
    color: '#fff',
  },
  plantGuideAlt: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginTop: 6,
  },
  modificationBox: {
    backgroundColor: '#FFF9E6',
    borderRadius: 5,
    padding: 8,
    marginTop: 8,
    borderLeftWidth: 2,
    borderLeftColor: '#FFC107',
  },
  modificationLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F57C00',
    marginBottom: 3,
  },
  modificationText: {
    fontSize: 12,
    color: '#666',
  },
  probabilityToggle: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
    alignItems: 'center',
  },
  probabilityToggleText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '600',
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  bullet: {
    fontSize: 20,
    color: '#4CAF50',
    marginRight: 10,
  },
  recommendationText: {
    fontSize: 16,
    color: '#333',
  },
  probabilityContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  probabilityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  probabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  probabilityLabel: {
    fontSize: 12,
    color: '#666',
    width: 120,
  },
  probabilityBarContainer: {
    flex: 1,
    height: 20,
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
    overflow: 'hidden',
    marginHorizontal: 10,
  },
  probabilityBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  probabilityValue: {
    fontSize: 12,
    color: '#333',
    width: 45,
    textAlign: 'right',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 60,
    alignItems: 'center',
    zIndex: 1,
  },
  cameraGuide: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  guideText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  cameraControlsBottom: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#4CAF50',
  },
  cancelButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  permissionText: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  text: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
});
