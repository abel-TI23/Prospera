#!/bin/bash

# QUICK START SCRIPT untuk PROSPERA
# Jalankan dengan: bash quick-start.sh

echo "🌱 PROSPERA - Setup & Run Script"
echo "================================"
echo ""

# Cek apakah sudah di dalam folder Prospera
if [ ! -f "app.json" ]; then
    echo "❌ Error: Script ini harus dijalankan dari folder Prospera"
    echo "   Jalankan: cd Prospera && bash quick-start.sh"
    exit 1
fi

echo "📦 Step 1: Install Dependencies..."
npm install

echo ""
echo "🔧 Step 2: Generate Native Code (Prebuild)..."
npx expo prebuild --clean

echo ""
echo "🔍 Step 3: Cek Perangkat Android..."
adb devices

echo ""
echo "📱 Step 4: Build & Install ke Android..."
npx expo run:android

echo ""
echo "✅ Setup Complete!"
echo ""
echo "Untuk development selanjutnya:"
echo "1. npx expo start --dev-client"
echo "2. Shake device → Reload"
