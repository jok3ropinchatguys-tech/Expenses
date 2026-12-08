import "server-only";
import { randomUUID } from "node:crypto";
import { getRepo } from "@/lib/data";
import type { MediaAsset } from "@/lib/types";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export type Sniffed = { ext: "png" | "jpg" | "webp" | "pdf"; mime: string; kind: "image" | "pdf" } | null;

/** Detect the real file type from its leading bytes; the browser-supplied type/filename is never trusted. */
export function sniff(b: Uint8Array): Sniffed {
  const at = (i: number, ...v: number[]) => v.every((x, j) => b[i + j] === x);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { ext: "png", mime: "image/png", kind: "image" };
  if (at(0, 0xff, 0xd8, 0xff)) return { ext: "jpg", mime: "image/jpeg", kind: "image" };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { ext: "webp", mime: "image/webp", kind: "image" };
  if (at(0, 0x25, 0x50, 0x44, 0x46)) return { ext: "pdf", mime: "application/pdf", kind: "pdf" };
  return null;
}

export type UploadResult = { ok: true; asset: MediaAsset } | { ok: false; error: string };

export async function storeUpload(
  file: File,
  opts: { folder: string; allow: ("image" | "pdf")[]; alt?: string; caption?: string; courseId?: string; actorId: string | null },
): Promise<UploadResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type || !opts.allow.includes(type.kind)) {
    return { ok: false, error: `Unsupported file. Allowed: ${opts.allow.map((k) => (k === "image" ? "WebP, JPEG or PNG images" : "PDF")).join(" and ")}.` };
  }
  const limit = type.kind === "pdf" ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (bytes.byteLength > limit) return { ok: false, error: `File is too large (max ${limit / 1024 / 1024} MB).` };

  const path = `${opts.folder}/${randomUUID()}.${type.ext}`; // safe, unique, user filename discarded
  const repo = getRepo();
  try {
    await repo.uploadFile(path, bytes, type.mime);
    const asset: MediaAsset = { path, kind: type.kind, mime: type.mime, size: bytes.byteLength, alt: opts.alt, caption: opts.caption, courseId: opts.courseId ?? null };
    await repo.recordMedia(asset, opts.actorId);
    return { ok: true, asset };
  } catch {
    return { ok: false, error: "The file could not be uploaded. Please try again." };
  }
}
