import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
import { supabase } from "./supabase";

// Pick an image from the device library or camera.
// Returns the asset object, or null if the user cancelled / denied.
export async function pickImage(useCamera = false) {
  const permission = useCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      "Permission Needed",
      useCamera
        ? "Camera access is needed to take a photo."
        : "Photo library access is needed to upload an image.",
    );
    return null;
  }

  const result = useCamera
    ? await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsEditing: true,
        aspect: [4, 3],
      })
    : await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsEditing: true,
        aspect: [4, 3],
      });

  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0];
}

// Upload an image asset to a Supabase Storage bucket.
// `path` must live inside the caller's uid folder (enforced by RLS).
export async function uploadImage(bucket, path, asset) {
  const response = await fetch(asset.uri);
  const blob = await response.blob();

  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: asset.mimeType || "image/jpeg",
    upsert: true,
  });

  if (error) {
    console.warn(`Storage upload failed (${bucket}):`, error.message);
    throw error;
  }

  return path;
}

export function getPublicUrl(bucket, path) {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || null;
}

// Private buckets need short-lived signed URLs for previews.
export async function getSignedUrl(bucket, path, expiresInSeconds = 3600) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);

  if (error) {
    console.warn(`Could not sign ${bucket} url:`, error.message);
    return null;
  }

  return data?.signedUrl || null;
}

// Strip everything except digits so "35202-1234567-1" -> "3520212345671".
export function normalizeCnic(value) {
  return (value || "").replace(/\D/g, "");
}

export function isValidCnic(value) {
  return /^\d{13}$/.test(normalizeCnic(value));
}
