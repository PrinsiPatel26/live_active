import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        error: "Supabase is not configured yet.",
      },
      { status: 500 }
    );
  }

  const sixtySecondsAgo = new Date(
    Date.now() - 60 * 1000
  ).toISOString();

  // Active Visitors (last 60 seconds)
  const { data: activeVisitors, error: activeError } =
    await supabase
      .from("visitors")
      .select("*")
      .gte("last_seen", sixtySecondsAgo);

  // Total Visitors
  const { count: totalVisitors, error: totalError } =
    await supabase
      .from("visitors")
      .select("*", {
        count: "exact",
        head: true,
      });

  if (activeError || totalError) {
    return NextResponse.json(
      {
        success: false,
        error:
          activeError?.message ||
          totalError?.message,
      },
      {
        status: 500,
      }
    );
  }

  const uniqueActiveSessions = new Set(
    (activeVisitors ?? [])
      .map((visitor) => visitor.session_id)
      .filter((sessionId): sessionId is string => Boolean(sessionId))
  );

  const activeCountries = new Set(
    (activeVisitors ?? [])
      .map((visitor) => (visitor.country || "Unknown").trim())
      .filter(Boolean)
  ).size;

  return NextResponse.json({
    success: true,

    activeVisitors:
      uniqueActiveSessions.size,

    totalVisitors:
      totalVisitors ?? 0,

    activeCountries,

    heartbeatsPerMinute:
      uniqueActiveSessions.size,

    visitors:
      activeVisitors ?? [],
  });
}