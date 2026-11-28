
import { supabase } from "../lib/supabase";

const MEDIA_BUCKET = "app-media";

async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) {
    throw new Error("Please sign in before uploading files.");
  }

  return data.user.id;
}

function validateImage(file: File) {
  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/svg+xml",
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only PNG, JPEG, WebP and SVG images are allowed.");
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Image must not exceed 2 MB.");
  }
}

export async function uploadAppIcon(file: File) {
  validateImage(file);

  const userId = await getCurrentUserId();
  const extension = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${userId}/icons/${crypto.randomUUID()}.${extension}`;

  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data: publicUrl } = supabase.storage
    .from(MEDIA_BUCKET)
    .getPublicUrl(data.path);

  return {
    path: data.path,
    url: publicUrl.publicUrl,
  };
}

export async function uploadAppBanner(file: File) {
  validateImage(file);

  const userId = await getCurrentUserId();
  const extension = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${userId}/banners/${crypto.randomUUID()}.${extension}`;

  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data: publicUrl } = supabase.storage
    .from(MEDIA_BUCKET)
    .getPublicUrl(data.path);

  return {
    path: data.path,
    url: publicUrl.publicUrl,
  };
}

export async function deleteAppMedia(path: string) {
  const userId = await getCurrentUserId();

  if (!path.startsWith(`${userId}/`)) {
    throw new Error("You can only delete your own files.");
  }

  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .remove([path]);

  if (error) throw error;

  return true;
}
