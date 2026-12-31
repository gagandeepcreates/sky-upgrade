import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "sky-upgrade",
    timestamp: new Date().toISOString(),
  });
}
