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

  const sixtySecondsAgo = new Date(Date.now() - 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("visitors")
    .select("country")
    .gte("last_seen", sixtySecondsAgo);

  if (error) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      {
        status: 500,
      }
    );
  }

  const counts: Record<string, number> = {};

  data?.forEach((visitor) => {
    const country = visitor.country || "Unknown";
    counts[country] = (counts[country] || 0) + 1;
  });

  const countries = Object.entries(counts).map(([country, count]) => ({
    country,
    count,
  }));

  countries.sort((a, b) => b.count - a.count);

  return NextResponse.json({
    success: true,
    countries,
  });
}