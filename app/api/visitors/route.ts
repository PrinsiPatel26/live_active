import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        error: "Supabase is not configured.",
      },
      { status: 500 }
    );
  }

  const { data, error } = await supabase
    .from("visitors")
    .select("*")
    .order("last_seen", { ascending: false });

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
    visitors: data ?? [],
  });
}
