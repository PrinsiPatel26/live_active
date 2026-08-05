import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

function normalizeIpAddress(value: string | null) {
  if (!value) return "";

  const candidate = value.trim();

  if (!candidate) return "";

  if (candidate.startsWith("[") && candidate.includes("]")) {
    return candidate.slice(1, candidate.indexOf("]"));
  }

  if (/^\[[^\]]+\]:\d+$/.test(candidate)) {
    return candidate.slice(1, candidate.indexOf("]"));
  }

  return candidate.split(",")[0].trim();
}

function isLocalhostIp(ip: string) {
  const normalized = normalizeIpAddress(ip);

  if (!normalized) return true;

  return (
    normalized === "::1" ||
    normalized === "127.0.0.1" ||
    normalized === "::ffff:127.0.0.1" ||
    normalized === "localhost" ||
    normalized.startsWith("127.") ||
    normalized.startsWith("::ffff:127.")
  );
}

function isPrivateOrInvalidIp(ip: string) {
  const normalized = normalizeIpAddress(ip);

  if (!normalized || normalized === "0.0.0.0") return true;

  if (normalized.startsWith("10.")) return true;
  if (normalized.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(normalized)) return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (normalized.startsWith("fe80")) return true;

  return false;
}

function getPublicIp(headers: Headers) {
  const candidates = [
    headers.get("x-forwarded-for"),
    headers.get("x-real-ip"),
    headers.get("cf-connecting-ip"),
    headers.get("x-client-ip"),
    headers.get("true-client-ip"),
  ];

  for (const candidate of candidates) {
    const values = (candidate || "")
      .split(",")
      .map((value) => normalizeIpAddress(value))
      .filter(Boolean);

    for (const value of values) {
      if (!isLocalhostIp(value) && !isPrivateOrInvalidIp(value)) {
        return value;
      }
    }
  }

  return "";
}

function hasValidLocationValue(value: unknown) {
  if (value === null || value === undefined) return false;

  const text = String(value).trim();

  return Boolean(text) && text !== "Unknown" && text !== "Local Dev";
}

function parseGeoNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchLocationData(ip: string) {
  const candidates = ip
    ? [
        `https://ipapi.co/${encodeURIComponent(ip)}/json/`,
        `https://ipwho.is/${encodeURIComponent(ip)}?output=json`,
      ]
    : [
        "https://ipapi.co/json/",
        "https://ipwho.is/?output=json",
      ];

  for (const url of candidates) {
    try {
      const response = await fetch(url, {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) continue;

      const data = await response.json();

      if (!data || typeof data !== "object") continue;

      const fallbackCountry =
        (data as any).country_name || (data as any).country || "";
      const country = fallbackCountry || "";
      const countryCode =
        (data as any).country_code || (data as any).country_code || "";
      const city = (data as any).city || "";
      const region = (data as any).region || (data as any).region_name || "";
      const latitude = parseGeoNumber((data as any).latitude);
      const longitude = parseGeoNumber((data as any).longitude);
      const timezone = (data as any).timezone || "";
      const isp = (data as any).org || (data as any).isp || "";

      if (
        !country &&
        !city &&
        !region &&
        !countryCode &&
        latitude === null &&
        longitude === null
      ) {
        continue;
      }

      return {
        ip: (data as any).ip || ip,
        country,
        country_code: countryCode,
        city,
        region,
        latitude,
        longitude,
        timezone,
        isp,
      };
    } catch (geoError) {
      console.log("Geo lookup failed:", geoError);
    }
  }

  return {};
}

// ---------------- Browser Detection ----------------
function getBrowser(userAgent: string) {
  if (userAgent.includes("Edg")) return "Microsoft Edge";
  if (userAgent.includes("Chrome")) return "Google Chrome";
  if (userAgent.includes("Firefox")) return "Mozilla Firefox";
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome"))
    return "Safari";
  return "Unknown";
}

// ---------------- Operating System ----------------
function getOS(userAgent: string) {
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("iPhone")) return "iOS";
  if (userAgent.includes("Mac")) return "macOS";
  if (userAgent.includes("Linux")) return "Linux";
  return "Unknown";
}

// ---------------- Device ----------------
function getDevice(userAgent: string) {
  if (/mobile/i.test(userAgent)) return "Mobile";
  if (/tablet/i.test(userAgent)) return "Tablet";
  return "Desktop";
}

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

    const createSessionId = () => {
      const cryptoApi = globalThis.crypto;

      if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
        return cryptoApi.randomUUID();
      }

      return (
        "session-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 10) +
        "-" +
        Math.random().toString(36).slice(2, 8)
      );
    };

    const sessionId = body.sessionId || createSessionId();

    const page = body.page || "/";
    const userAgent = body.userAgent || "";
    const language = body.language || "";
    const screenWidth = body.screenWidth || 0;
    const screenHeight = body.screenHeight || 0;

    const browser = getBrowser(userAgent);
    const os = getOS(userAgent);
    const device = getDevice(userAgent);

    const requestIp = getPublicIp(request.headers);
    const hasExistingRecord = await supabase
      .from("visitors")
      .select(
        "session_id, ip, country, country_code, city, region, latitude, longitude, timezone, isp"
      )
      .eq("session_id", sessionId)
      .maybeSingle();

    const existingVisitor = hasExistingRecord.data ?? null;
    const ip = requestIp || existingVisitor?.ip || "";

    let country = existingVisitor?.country || "Unknown";
    let countryCode = existingVisitor?.country_code || "";
    let city = existingVisitor?.city || "";
    let region = existingVisitor?.region || "";
    let latitude = existingVisitor?.latitude ?? null;
    let longitude = existingVisitor?.longitude ?? null;
    let timezone = existingVisitor?.timezone || "";
    let isp = existingVisitor?.isp || "";

    const needsLocationLookup =
      !hasValidLocationValue(existingVisitor?.country) ||
      !hasValidLocationValue(existingVisitor?.city) ||
      !hasValidLocationValue(existingVisitor?.region) ||
      !hasValidLocationValue(existingVisitor?.country_code) ||
      !hasValidLocationValue(existingVisitor?.timezone) ||
      !hasValidLocationValue(existingVisitor?.isp);

    if (needsLocationLookup && requestIp) {
      const geoData = await fetchLocationData(requestIp);

      if (geoData.country && !hasValidLocationValue(existingVisitor?.country)) {
        country = geoData.country;
      } else if (!hasValidLocationValue(existingVisitor?.country)) {
        country = geoData.country || "Unknown";
      }

      if (
        geoData.country_code &&
        !hasValidLocationValue(existingVisitor?.country_code)
      ) {
        countryCode = geoData.country_code;
      }

      if (geoData.city && !hasValidLocationValue(existingVisitor?.city)) {
        city = geoData.city;
      }

      if (geoData.region && !hasValidLocationValue(existingVisitor?.region)) {
        region = geoData.region;
      }

      if (geoData.latitude !== null && latitude === null) {
        latitude = geoData.latitude;
      }

      if (geoData.longitude !== null && longitude === null) {
        longitude = geoData.longitude;
      }

      if (
        geoData.timezone &&
        !hasValidLocationValue(existingVisitor?.timezone)
      ) {
        timezone = geoData.timezone;
      }

      if (geoData.isp && !hasValidLocationValue(existingVisitor?.isp)) {
        isp = geoData.isp;
      }
    }

    const payload = {
      session_id: sessionId,
      ip,
      country: country || "Unknown",
      country_code: countryCode || null,
      city: city || null,
      region: region || null,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      timezone: timezone || null,
      isp: isp || null,
      page,
      browser,
      os,
      device,
      language,
      screen_width: screenWidth,
      screen_height: screenHeight,
      last_seen: new Date().toISOString(),
    };

    const { error } = await supabase.from("visitors").upsert(payload, {
      onConflict: "session_id",
    });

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
      ip,
      country: payload.country,
      country_code: payload.country_code,
      city: payload.city,
      region: payload.region,
      latitude: payload.latitude,
      longitude: payload.longitude,
      timezone: payload.timezone,
      isp: payload.isp,
      browser,
      os,
      device,
      page,
      language,
      screenWidth,
      screenHeight,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}