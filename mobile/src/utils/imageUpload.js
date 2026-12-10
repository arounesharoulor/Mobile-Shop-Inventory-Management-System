import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import apiClient from '../api/client';

/**
 * Picks an image from the device library (or browser file picker on web)
 * and uploads it via /api/uploads/base64 (Cloudinary if configured, or data-URI).
 */
export async function pickAndUploadBillImage() {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Photo library permission is required to upload a bill.');
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.7,
    base64: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  let base64Data = asset.base64;
  let mimeType = asset.mimeType || 'image/jpeg';

  // On web, asset.uri may already be a data: URI if base64 wasn't populated
  if (!base64Data && asset.uri && asset.uri.startsWith('data:')) {
    const match = asset.uri.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }
  }

  if (!base64Data) {
    throw new Error('Could not read selected image. Please try another image.');
  }

  const res = await apiClient.post('/uploads/base64', {
    imageBase64: base64Data,
    mimeType,
  });

  return res.data.data;
}
