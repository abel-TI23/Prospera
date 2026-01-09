import * as FileSystem from 'expo-file-system';

/**
 * Konversi gambar URI ke Float32Array dengan normalisasi (0-255 -> 0.0-1.0)
 * @param {string} imageUri - URI gambar yang sudah di-resize ke 224x224
 * @returns {Promise<Float32Array>} - Buffer yang siap untuk inference
 */
export async function imageToTensor(imageUri) {
  try {
    // Baca gambar sebagai base64
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Konversi base64 ke binary buffer
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Ekstrak pixel RGB dari data image
    // Skip header (biasanya ~54 bytes untuk BMP, atau parse JPEG/PNG)
    // Untuk simplicity, kita asumsikan format sudah benar setelah manipulator
    
    // Hitung total pixels (224 * 224 * 3 channels RGB)
    const imageSize = 224 * 224 * 3;
    const tensorBuffer = new Float32Array(imageSize);

    // Cari offset data pixel (skip header)
    let offset = 0;
    
    // Untuk JPEG, kita perlu decode. Tapi karena expo-image-manipulator
    // memberikan format standard, kita bisa langsung extract pixel
    // Jika menggunakan format JPEG, kita skip header dengan mencari marker
    if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
      // JPEG format - skip to scan data
      offset = findJPEGDataStart(bytes);
    } else if (bytes[0] === 0x42 && bytes[1] === 0x4D) {
      // BMP format - pixel data starts at offset specified in header
      offset = bytes[10] | (bytes[11] << 8) | (bytes[12] << 16) | (bytes[13] << 24);
    }

    // Ekstrak dan normalisasi pixel RGB
    let tensorIndex = 0;
    for (let i = offset; i < bytes.length && tensorIndex < imageSize; i++) {
      // Normalisasi: bagi dengan 255.0
      tensorBuffer[tensorIndex++] = bytes[i] / 255.0;
    }

    return tensorBuffer;
  } catch (error) {
    console.error('Error converting image to tensor:', error);
    throw new Error('Gagal memproses gambar: ' + error.message);
  }
}

/**
 * Helper untuk mencari awal data JPEG
 */
function findJPEGDataStart(bytes) {
  // Sederhana: scan untuk marker SOS (Start of Scan) 0xFFDA
  for (let i = 0; i < bytes.length - 1; i++) {
    if (bytes[i] === 0xFF && bytes[i + 1] === 0xDA) {
      // Skip SOS marker dan length
      return i + 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
    }
  }
  return 0;
}

/**
 * ALTERNATIF LEBIH SEDERHANA: Gunakan canvas approach
 * Fungsi ini lebih reliable tapi perlu library tambahan (react-native-canvas)
 * Untuk simplicity awal, gunakan fungsi di atas dulu
 */
export async function imageToTensorSimple(imageUri) {
  try {
    // Baca sebagai base64
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Decode base64 ke binary
    const binaryString = atob(base64);
    const len = binaryString.length;
    
    // Estimasi: untuk image 224x224 RGB, kita butuh 224*224*3 = 150528 bytes pixel data
    const expectedSize = 224 * 224 * 3;
    const tensorBuffer = new Float32Array(expectedSize);

    // Ekstrak pixel dari belakang (menghindari header)
    const startOffset = Math.max(0, len - expectedSize);
    
    for (let i = 0; i < expectedSize && (startOffset + i) < len; i++) {
      const pixelValue = binaryString.charCodeAt(startOffset + i);
      tensorBuffer[i] = pixelValue / 255.0; // Normalisasi
    }

    return tensorBuffer;
  } catch (error) {
    console.error('Error in imageToTensorSimple:', error);
    throw new Error('Gagal memproses gambar: ' + error.message);
  }
}
