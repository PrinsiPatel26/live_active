import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "pong",
  });
}

export async function POST(request: Request) {
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        error: "Supabase is not configured yet.",
      },
      { status: 500 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));

    const sessionId = body.sessionId || crypto.randomUUID();

    // Get visitor IP
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : "";

    let country = "Unknown";

    try {
      const geoResponse = await fetch(
        ip
          ? `https://ipapi.co/${ip}/json/`
          : `https://ipapi.co/json/`
      );

      if (geoResponse.ok) {
        const geo = await geoResponse.json();
        country = geo.country_name || "Unknown";
      }
    } catch (e) {
      console.log("Geo lookup failed:", e);
    }

    const { error } = await supabase
      .from("visitors")
      .upsert(
        {
          session_id: sessionId,
          country,
          last_seen: new Date().toISOString(),
        },
        {
          onConflict: "session_id",
        }
      );

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Heartbeat received",
      sessionId,
      country,
      ip,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: String(err),
      },
      { status: 500 }
    );
  }
}