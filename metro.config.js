const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Tambahkan ekstensi .tflite agar bisa dibaca oleh Metro bundler
config.resolver.assetExts.push('tflite');

module.exports = config;
