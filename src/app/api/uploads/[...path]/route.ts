import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    const baseDir = path.resolve(
      process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "uploads")
    );
    const requested = path.resolve(baseDir, ...segments);

    // Guard against path traversal
    if (!requested.startsWith(baseDir + path.sep) && requested !== baseDir) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!fs.existsSync(requested) || !fs.statSync(requested).isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = path.extname(requested).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || "application/octet-stream";
    const buffer = fs.readFileSync(requested);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (err) {
    console.error("Serve upload error:", err);
    return NextResponse.json({ error: "Failed to read file" }, { status: 500 });
  }
}
