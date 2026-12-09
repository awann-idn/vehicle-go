import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { supabase } from './supabase';

export interface UploadResult {
  path: string;
  signedUrl?: string;
}

export async function pickAndCompressImage(
  aspect: [number, number] = [4, 3]
): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Izin akses galeri diperlukan untuk memilih foto.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const selectedUri = result.assets[0].uri;

  // Kompres gambar agar tidak membebani kuota & storage
  const manipResult = await ImageManipulator.manipulateAsync(
    selectedUri,
    [{ resize: { width: 1280 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );

  return manipResult.uri;
}

export async function captureAndCompressImage(
  aspect: [number, number] = [4, 3]
): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Izin akses kamera diperlukan untuk mengambil foto langsung.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const manipResult = await ImageManipulator.manipulateAsync(
    result.assets[0].uri,
    [{ resize: { width: 1280 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );

  return manipResult.uri;
}

export async function uploadAvatar(userId: string, fileUri: string): Promise<string> {
  const storagePath = `${userId}/avatar_${Date.now()}.jpg`;
  const response = await fetch(fileUri);
  const blob = await response.blob();
  const arrayBuffer = await new Response(blob).arrayBuffer();
  const { error } = await supabase.storage
    .from('ktp')
    .upload(storagePath, arrayBuffer, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(`Gagal mengunggah foto profil: ${error.message}`);
  return storagePath;
}

export async function uploadDocument(
  userId: string,
  docType: 'ktp' | 'sim' | 'nib' | 'vehicle',
  fileUri: string
): Promise<UploadResult> {
  const uniqueSuffix = Math.random().toString(36).slice(2, 8);
  const filename = `${docType}_${Date.now()}_${uniqueSuffix}.jpg`;
  const storagePath = `${userId}/${filename}`;
  const bucketName =
    docType === 'vehicle'
      ? 'vehicle-photos'
      : docType === 'sim'
        ? 'sim'
        : 'ktp';

  const response = await fetch(fileUri);
  const blob = await response.blob();
  const arrayBuffer = await new Response(blob).arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(storagePath, arrayBuffer, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah ${docType}: ${uploadError.message}`);
  }

  if (docType !== 'vehicle') {
    const { error: documentError } = await supabase.from('documents').insert([
      {
        user_id: userId,
        kind: docType,
        storage_path: storagePath,
        status: 'pending',
      },
    ]);
    if (documentError) {
      throw new Error(`Dokumen terunggah tetapi gagal dicatat: ${documentError.message}`);
    }
  }

  // Semua bucket bersifat privat, jadi preview memakai signed URL sementara.
  const { data: signedData } = await supabase.storage
    .from(bucketName)
    .createSignedUrl(storagePath, 3600); // 1 jam

  return {
    path: storagePath,
    signedUrl: signedData?.signedUrl,
  };
}

export async function encodeImageBase64(uri: string): Promise<string> {
  const manipResult = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 640 } }],
    { compress: 0.55, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );
  return manipResult.base64 ?? '';
}
