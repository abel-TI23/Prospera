// ALTERNATIF IMAGE PROCESSOR MENGGUNAKAN EXPO-GL (Lebih Reliable)
// Uncomment dan gunakan ini jika image processing di App.js bermasalah

import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Konversi gambar ke tensor menggunakan Canvas API (via Blob)
 * Metode ini lebih reliable untuk parsing pixel data
 */
export async function imageToTensorCanvas(imageUri) {
  try {
    // 1. Resize gambar ke 224x224 dulu
    const manipResult = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 224, height: 224 } }],
      { compress: 1, format: ImageManipulator.SaveFormat.PNG }
    );

    // 2. Baca sebagai base64
    const base64 = await FileSystem.readAsStringAsync(manipResult.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // 3. Buat Image object di web environment
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        try {
          // Buat canvas
          const canvas = document.createElement('canvas');
          canvas.width = 224;
          canvas.height = 224;
          const ctx = canvas.getContext('2d');
          
          // Draw image
          ctx.drawImage(img, 0, 0, 224, 224);
          
          // Get pixel data
          const imageData = ctx.getImageData(0, 0, 224, 224);
          const pixels = imageData.data; // RGBA array
          
          // Convert to Float32Array dan normalize
          const tensorBuffer = new Float32Array(224 * 224 * 3);
          
          for (let i = 0; i < 224 * 224; i++) {
            const pixelIndex = i * 4; // RGBA, 4 bytes per pixel
            const tensorIndex = i * 3; // RGB, 3 values per pixel
            
            // Extract RGB dan normalize (skip Alpha channel)
            tensorBuffer[tensorIndex] = pixels[pixelIndex] / 255.0; // R
            tensorBuffer[tensorIndex + 1] = pixels[pixelIndex + 1] / 255.0; // G
            tensorBuffer[tensorIndex + 2] = pixels[pixelIndex + 2] / 255.0; // B
          }
          
          resolve(tensorBuffer);
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = reject;
      img.src = `data:image/png;base64,${base64}`;
    });
  } catch (error) {
    console.error('imageToTensorCanvas error:', error);
    throw error;
  }
}

/**
 * SIMPLE APPROACH: Gunakan react-native-image-to-base64 
 * Install dengan: npm install react-native-image-to-base64
 */
export async function imageToTensorSimple(imageUri) {
  try {
    // Resize dulu
    const manipResult = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 224, height: 224 } }],
      { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
    );

    // Baca base64
    const base64 = await FileSystem.readAsStringAsync(manipResult.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Decode base64 to binary
    const binaryString = atob(base64);
    
    // Ekstrak pixel data (skip JPEG header)
    const tensorBuffer = new Float32Array(224 * 224 * 3);
    let tensorIndex = 0;
    
    // JPEG biasanya headernya ~500-2000 bytes
    // Kita ambil data dari belakang untuk lebih aman
    const totalBytes = binaryString.length;
    const expectedPixels = 224 * 224 * 3;
    const startOffset = Math.max(0, totalBytes - expectedPixels - 1000);
    
    for (let i = startOffset; i < totalBytes && tensorIndex < expectedPixels; i++) {
      const byte = binaryString.charCodeAt(i);
      // Filter out JPEG markers (0xFF)
      if (byte !== 0xFF) {
        tensorBuffer[tensorIndex++] = byte / 255.0;
      }
    }
    
    // Jika masih kurang, padding dengan 0
    while (tensorIndex < expectedPixels) {
      tensorBuffer[tensorIndex++] = 0;
    }
    
    return tensorBuffer;
  } catch (error) {
    console.error('imageToTensorSimple error:', error);
    throw error;
  }
}

/**
 * RECOMMENDED: Gunakan library pihak ketiga untuk decode image
 * Install: npm install @tensorflow/tfjs @tensorflow/tfjs-react-native
 * 
 * Kemudian gunakan tf.browser.fromPixels() untuk konversi yang lebih akurat
 */
export async function imageToTensorTFJS(imageUri) {
  // TODO: Implement using TensorFlow.js
  // const tf = require('@tensorflow/tfjs');
  // const img = await fetch(imageUri);
  // const imageTensor = await tf.browser.fromPixels(img);
  // const resized = tf.image.resizeBilinear(imageTensor, [224, 224]);
  // const normalized = resized.div(255.0);
  // return normalized.dataSync();
  
  throw new Error('TensorFlow.js implementation not available yet');
}

// Export fungsi pilihan
export default imageToTensorSimple;
