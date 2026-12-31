import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getOwnerEmail,
  isAuthEnabled,
  safeEqual,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const remember = Boolean(body.remember ?? true);

    if (!isAuthEnabled()) {
      return NextResponse.json({ ok: true, note: "Auth disabled in local mode" });
    }

    const expectedEmail = getOwnerEmail();
    const expectedPass = process.env.APP_PASSWORD || "";

    if (!expectedPass) {
      return NextResponse.json(
        { error: "Server password is not configured (set APP_PASSWORD in env)" },
        { status: 503 }
      );
    }

    if (!safeEqual(email, expectedEmail) || !safeEqual(password, expectedPass)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ttlDays = remember ? 30 : 1;
    const token = await createSessionToken(expectedEmail, ttlDays);
    const res = NextResponse.json({ ok: true, email: expectedEmail });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ttlDays * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
