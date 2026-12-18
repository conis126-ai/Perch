import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "thumbnails";
const MAX_SIDE = 1280;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** 긴 변이 1280px를 넘으면 줄여서 WebP로 바꿔요. GIF는 움직임을 지키려고 그대로 둬요. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 500 * 1024) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  return blob ?? file;
}

/** 이미지를 올리고 저장 경로를 돌려줘요. 문제가 있으면 한국어 오류 메시지를 던져요. */
export async function uploadThumbnail(supabase: SupabaseClient, userId: string, file: File): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error("JPG, PNG, WebP, GIF 이미지만 올릴 수 있어요.");
  const blob = await shrink(file);
  if (blob.size > MAX_BYTES) throw new Error("이미지가 너무 커요. 5MB 이하로 올려 주세요.");
  const ext = blob.type === "image/webp" ? "webp" : file.name.split(".").pop()?.toLowerCase() || "img";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || file.type,
    cacheControl: "31536000",
  });
  if (error) throw new Error("이미지를 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  return path;
}

export async function removeThumbnail(supabase: SupabaseClient, path: string | null | undefined) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}

/** 비공개 이미지를 볼 수 있는 임시 주소(1시간)를 한 번에 받아요. */
export async function signThumbnails(supabase: SupabaseClient, paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  const map: Record<string, string> = {};
  for (const row of data ?? []) if (row.path && row.signedUrl) map[row.path] = row.signedUrl;
  return map;
}
