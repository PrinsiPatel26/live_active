import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST() {
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        error: "Supabase is not configured yet.",
      },
      { status: 500 }
    );
  }

  const sessionId = crypto.randomUUID();

  const { error } = await supabase
    .from("visitors")
    .upsert(
      {
        session_id: sessionId,
        country: "India",
        last_seen: new Date().toISOString(),
      },
      { onConflict: "session_id" }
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
    message: "Visitor Saved",
    sessionId,
  });
}