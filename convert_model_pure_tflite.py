# #!/usr/bin/env python3
# """
# Convert Keras .h5 model to Pure TFLite (compatible with react-native-fast-tflite)

# Usage:
#     python convert_model_pure_tflite.py path/to/model.h5

# Output:
#     model_compatible.tflite (pure TFLite ops, no FlexDelegate)
# """

# import sys
# import tensorflow as tf
# import numpy as np
# from pathlib import Path

# def convert_to_pure_tflite(h5_path, output_path='model_compatible.tflite'):
#     """
#     Convert Keras model to pure TFLite format
    
#     Args:
#         h5_path: Path to .h5 Keras model file
#         output_path: Output .tflite file path
#     """
#     print(f"Loading model from: {h5_path}")
    
#     try:
#         # Load Keras model
#         model = tf.keras.models.load_model(h5_path)
#         print("✅ Model loaded successfully!")
        
#         # Print model info
#         print(f"\nModel Info:")
#         print(f"  Input shape: {model.input_shape}")
#         print(f"  Output shape: {model.output_shape}")
#         model.summary()
        
#         # Create TFLite converter
#         converter = tf.lite.TFLiteConverter.from_keras_model(model)
        
#         # =========================================================================
#         # CRITICAL: Use ONLY TFLite built-in ops (NO FlexDelegate/SELECT_TF_OPS)
#         # =========================================================================
#         converter.target_spec.supported_ops = [
#             tf.lite.OpsSet.TFLITE_BUILTINS  # Pure TFLite ops only
#         ]
        
#         # Optional: Enable optimizations for smaller size
#         converter.optimizations = [tf.lite.Optimize.DEFAULT]
        
#         # Optional: Experimental flags (may help with some models)
#         converter.experimental_new_converter = True
        
#         print("\n🔄 Converting to pure TFLite format...")
#         print("   (This may take a few minutes...)")
        
#         # Convert
#         tflite_model = converter.convert()
        
#         # Save
#         with open(output_path, 'wb') as f:
#             f.write(tflite_model)
        
#         size_mb = len(tflite_model) / 1024 / 1024
#         print(f"\n✅ Conversion successful!")
#         print(f"📁 Output: {output_path}")
#         print(f"📊 Size: {size_mb:.2f} MB")
        
#         # Test loading
#         print("\n🧪 Testing model load...")
#         interpreter = tf.lite.Interpreter(model_path=output_path)
#         interpreter.allocate_tensors()
        
#         input_details = interpreter.get_input_details()
#         output_details = interpreter.get_output_details()
        
#         print("✅ Model loads successfully!")
#         print(f"   Input: {input_details[0]['shape']} ({input_details[0]['dtype']})")
#         print(f"   Output: {output_details[0]['shape']} ({output_details[0]['dtype']})")
        
#         print("\n" + "="*60)
#         print("✅ CONVERSION COMPLETE!")
#         print("="*60)
#         print(f"\nNext steps:")
#         print(f"1. Copy to assets folder:")
#         print(f"   cp {output_path} assets/")
#         print(f"2. Update App.js:")
#         print(f"   const model = useTensorflowModel(require('./assets/{Path(output_path).name}'));")
#         print(f"3. Rebuild APK: ./gradlew assembleRelease")
        
#         return True
        
#     except Exception as e:
#         print(f"\n❌ Error during conversion: {e}")
#         print("\n🔧 Troubleshooting:")
#         print("1. Update TensorFlow: pip install --upgrade tensorflow")
#         print("2. Check if model has custom layers/operations")
#         print("3. Try simplifying model architecture")
#         return False

# if __name__ == "__main__":
#     if len(sys.argv) < 2:
#         print("Usage: python convert_model_pure_tflite.py <path_to_h5_model>")
#         print("\nExample:")
#         print("  python convert_model_pure_tflite.py model_80_accuracy.h5")
#         sys.exit(1)
    
#     h5_file = sys.argv[1]
    
#     if not Path(h5_file).exists():
#         print(f"❌ Error: File not found: {h5_file}")
#         sys.exit(1)
    
#     # Generate output filename based on input
#     output_name = Path(h5_file).stem + "_pure_tflite.tflite"
    
#     success = convert_to_pure_tflite(h5_file, output_name)
    
#     sys.exit(0 if success else 1)
