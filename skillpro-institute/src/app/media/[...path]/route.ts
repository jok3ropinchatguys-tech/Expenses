import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { backend } from "@/lib/env";

/** Serves locally uploaded files in development only. With Supabase, media is served from Storage. */
const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf" };

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (backend() !== "local") return new NextResponse("Not found", { status: 404 });
  const { path: segs } = await params;
  const root = path.join(process.cwd(), ".data", "uploads");
  const file = path.join(root, ...segs);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(root + path.sep)) return new NextResponse("Not found", { status: 404 });
  try {
    const body = await fs.readFile(file);
    return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
