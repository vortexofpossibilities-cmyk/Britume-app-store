
import { supabase } from "../lib/supabase";

const BUILD_BUCKET = "app-builds";

const MAX_BUILD_SIZE = 2 * 1024 * 1024 * 1024;

async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) {
    throw new Error("Please sign in before uploading builds.");
  }

  return data.user.id;
}

function validateBuild(file: File) {
  const allowedTypes = [
    "application/vnd.android.package-archive",
    "application/octet-stream",
    "application/zip",
  ];

  const extension = file.name.split(".").pop()?.toLowerCase();

  if (!["apk", "zip"].includes(extension || "")) {
    throw new Error("Only APK and ZIP files are allowed.");
  }

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Unsupported application file type.");
  }

  if (file.size > MAX_BUILD_SIZE) {
    throw new Error("Application file exceeds the 2 GB limit.");
  }
}

export async function uploadAppBuild(
  file: File,
  appId: string
) {
  if (!appId.trim()) {
    throw new Error("Application ID is required.");
  }

  validateBuild(file);

  const userId = await getCurrentUserId();

  const safeAppId = appId.replace(/[^a-zA-Z0-9_-]/g, "");

  if (!safeAppId) {
    throw new Error("Invalid application ID.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  const path =
    `${userId}/${safeAppId}/${crypto.randomUUID()}.${extension}`;

  const { data, error } = await supabase.storage
    .from(BUILD_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "application/octet-stream",
    });

  if (error) throw error;

  return {
    path: data.path,
    fileName: file.name,
    size: file.size,
  };
}

export async function getAppBuildDownloadUrl(
  path: string,
  expiresInSeconds = 300
) {
  const userId = await getCurrentUserId();

  if (!path.startsWith(`${userId}/`)) {
    throw new Error("You cannot access another developer's build.");
  }

  if (
    !Number.isInteger(expiresInSeconds) ||
    expiresInSeconds < 60 ||
    expiresInSeconds > 3600
  ) {
    throw new Error("Download link expiry must be 60–3600 seconds.");
  }

  const { data, error } = await supabase.storage
    .from(BUILD_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error) throw error;

  return data.signedUrl;
}

export async function deleteAppBuild(path: string) {
  const userId = await getCurrentUserId();

  if (!path.startsWith(`${userId}/`)) {
    throw new Error("You can only delete your own application builds.");
  }

  const { error } = await supabase.storage
    .from(BUILD_BUCKET)
    .remove([path]);

  if (error) throw error;

  return true;
}
