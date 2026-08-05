"use client";

import { useEffect, useMemo, useState } from "react";

type VisitorRow = {
  session_id?: string;
  country?: string | null;
  city?: string | null;
  region?: string | null;
  browser?: string | null;
  os?: string | null;
  device?: string | null;
  page?: string | null;
  language?: string | null;
  screen_width?: number | null;
  screen_height?: number | null;
  last_seen?: string | null;
  ip?: string | null;
};

const PAGE_SIZE = 10;
const COUNTRY_FLAGS: Record<string, string> = {
  us: "🇺🇸",
  "united states": "🇺🇸",
  canada: "🇨🇦",
  uk: "🇬🇧",
  "united kingdom": "🇬🇧",
  england: "🇬🇧",
  india: "🇮🇳",
  germany: "🇩🇪",
  france: "🇫🇷",
  brazil: "🇧🇷",
  spain: "🇪🇸",
  italy: "🇮🇹",
  japan: "🇯🇵",
  australia: "🇦🇺",
  "south korea": "🇰🇷",
  korea: "🇰🇷",
  mexico: "🇲🇽",
  netherlands: "🇳🇱",
  sweden: "🇸🇪",
  norway: "🇳🇴",
  finland: "🇫🇮",
  portugal: "🇵🇹",
  switzerland: "🇨🇭",
  poland: "🇵🇱",
  turkey: "🇹🇷",
  "new zealand": "🇳🇿",
  argentina: "🇦🇷",
  chile: "🇨🇱",
  peru: "🇵🇪",
  thailand: "🇹🇭",
  indonesia: "🇮🇩",
  malaysia: "🇲🇾",
  singapore: "🇸🇬",
  philippines: "🇵🇭",
  pakistan: "🇵🇰",
  egypt: "🇪🇬",
  nigeria: "🇳🇬",
  kenya: "🇰🇪",
  southafrica: "🇿🇦",
  "south africa": "🇿🇦",
};

function formatTime(value?: string | null) {
  if (!value) return "N/A";

  try {
    return new Date(value).toLocaleString();
  } catch {
    return "N/A";
  }
}

function getCountryFlag(country?: string | null) {
  if (!country) return "🌍";
  const normalized = country.trim().toLowerCase();
  return COUNTRY_FLAGS[normalized] ?? "🌍";
}

function getStatus(lastSeen?: string | null) {
  if (!lastSeen) {
    return {
      label: "Offline",
      icon: "🔴",
      color: "bg-red-500/15 text-red-200 border-red-500/30",
      dot: "bg-red-500",
    };
  }

  const diffMs = Date.now() - new Date(lastSeen).getTime();

  if (diffMs <= 60 * 1000) {
    return {
      label: "Live",
      icon: "🟢",
      color: "bg-emerald-500/15 text-emerald-200 border-emerald-500/30",
      dot: "bg-emerald-500",
    };
  }

  if (diffMs <= 10 * 60 * 1000) {
    return {
      label: "Idle",
      icon: "🟡",
      color: "bg-yellow-500/15 text-yellow-100 border-yellow-500/30",
      dot: "bg-yellow-400",
    };
  }

  return {
    label: "Offline",
    icon: "🔴",
    color: "bg-red-500/15 text-red-200 border-red-500/30",
    dot: "bg-red-500",
  };
}

function getBrowserIcon(browser?: string | null) {
  const value = (browser ?? "").toLowerCase();

  if (value.includes("chrome")) return { icon: "🌐", label: browser || "Chrome" };
  if (value.includes("firefox")) return { icon: "🦊", label: browser || "Firefox" };
  if (value.includes("edge")) return { icon: "🧭", label: browser || "Edge" };
  if (value.includes("safari")) return { icon: "🖥️", label: browser || "Safari" };
  if (value.includes("opera")) return { icon: "🎭", label: browser || "Opera" };

  return { icon: "💻", label: browser || "Browser" };
}

function getOsIcon(os?: string | null) {
  const value = (os ?? "").toLowerCase();

  if (value.includes("windows")) return { icon: "🪟", label: os || "Windows" };
  if (value.includes("mac") || value.includes("ios")) return { icon: "🍎", label: os || "macOS" };
  if (value.includes("android")) return { icon: "🤖", label: os || "Android" };
  if (value.includes("linux")) return { icon: "🐧", label: os || "Linux" };
  if (value.includes("ubuntu")) return { icon: "🐧", label: os || "Ubuntu" };

  return { icon: "🖥️", label: os || "OS" };
}

function getDeviceIcon(device?: string | null) {
  const value = (device ?? "").toLowerCase();

  if (value.includes("mobile") || value.includes("phone")) return { icon: "📱", label: device || "Mobile" };
  if (value.includes("tablet")) return { icon: "📟", label: device || "Tablet" };

  return { icon: "🖥️", label: device || "Desktop" };
}

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<VisitorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [browserFilter, setBrowserFilter] = useState("all");
  const [osFilter, setOsFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("last_seen_desc");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [page, setPage] = useState(1);

  async function fetchVisitors() {
    try {
      setLoading(true);
      const response = await fetch("/api/visitors", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Failed to load visitors");
      }

      const result = await response.json();
      setVisitors(result.visitors ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVisitors();
    if (!autoRefresh) return;

    const interval = setInterval(fetchVisitors, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const countries = useMemo(
    () => Array.from(new Set(visitors.map((v) => v.country).filter(Boolean) as string[])),
    [visitors]
  );

  const browsers = useMemo(
    () => Array.from(new Set(visitors.map((v) => v.browser).filter(Boolean) as string[])),
    [visitors]
  );

  const operatingSystems = useMemo(
    () => Array.from(new Set(visitors.map((v) => v.os).filter(Boolean) as string[])),
    [visitors]
  );

  const devices = useMemo(
    () => Array.from(new Set(visitors.map((v) => v.device).filter(Boolean) as string[])),
    [visitors]
  );

  const filteredVisitors = useMemo(() => {
    const query = search.toLowerCase();
    const now = Date.now();

    return visitors
      .filter((visitor) => {
        const matchesSearch =
          !query ||
          [
            visitor.session_id,
            visitor.country,
            visitor.city,
            visitor.region,
            visitor.browser,
            visitor.os,
            visitor.device,
            visitor.page,
            visitor.ip,
            visitor.language,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query));

        const matchesCountry = countryFilter === "all" || visitor.country === countryFilter;
        const matchesBrowser = browserFilter === "all" || visitor.browser === browserFilter;
        const matchesOS = osFilter === "all" || visitor.os === osFilter;
        const matchesDevice = deviceFilter === "all" || visitor.device === deviceFilter;

        let matchesDate = true;
        if (visitor.last_seen) {
          const lastSeenTs = new Date(visitor.last_seen).getTime();
          const diffMs = now - lastSeenTs;

          if (dateFilter === "today") matchesDate = diffMs <= 24 * 60 * 60 * 1000;
          if (dateFilter === "7d") matchesDate = diffMs <= 7 * 24 * 60 * 60 * 1000;
          if (dateFilter === "30d") matchesDate = diffMs <= 30 * 24 * 60 * 60 * 1000;
        } else if (dateFilter !== "all") {
          matchesDate = false;
        }

        return matchesSearch && matchesCountry && matchesBrowser && matchesOS && matchesDevice && matchesDate;
      })
      .sort((a, b) => {
        const left = a.last_seen ? new Date(a.last_seen).getTime() : 0;
        const right = b.last_seen ? new Date(b.last_seen).getTime() : 0;

        return sortBy === "last_seen_asc" ? left - right : right - left;
      });
  }, [visitors, search, countryFilter, browserFilter, osFilter, deviceFilter, dateFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredVisitors.length / PAGE_SIZE));
  const paginatedVisitors = filteredVisitors.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, countryFilter, browserFilter, osFilter, deviceFilter, dateFilter, sortBy]);

  const statusCounts = useMemo(() => {
    const counts = { live: 0, idle: 0, offline: 0 };

    visitors.forEach((visitor) => {
      const status = getStatus(visitor.last_seen).label;
      if (status === "Live") counts.live += 1;
      else if (status === "Idle") counts.idle += 1;
      else counts.offline += 1;
    });

    return counts;
  }, [visitors]);

  const exportCsv = () => {
    const headers = [
      "session_id",
      "country",
      "city",
      "region",
      "browser",
      "os",
      "device",
      "page",
      "language",
      "screen",
      "last_seen",
      "status",
    ];

    const rows = filteredVisitors.map((visitor) => {
      const status = getStatus(visitor.last_seen).label;
      return [
        visitor.session_id ?? "",
        visitor.country ?? "",
        visitor.city ?? "",
        visitor.region ?? "",
        visitor.browser ?? "",
        visitor.os ?? "",
        visitor.device ?? "",
        visitor.page ?? "",
        visitor.language ?? "",
        visitor.screen_width && visitor.screen_height ? `${visitor.screen_width}x${visitor.screen_height}` : "",
        visitor.last_seen ?? "",
        status,
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    downloadFile(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "visitors.csv");
  };

  const exportExcel = () => {
    const headers = [
      "Session ID",
      "Country",
      "City",
      "Region",
      "Browser",
      "OS",
      "Device",
      "Page",
      "Language",
      "Screen",
      "Last Seen",
      "Status",
    ];

    const rows = filteredVisitors.map((visitor) => {
      const status = getStatus(visitor.last_seen).label;
      return [
        visitor.session_id ?? "",
        visitor.country ?? "",
        visitor.city ?? "",
        visitor.region ?? "",
        visitor.browser ?? "",
        visitor.os ?? "",
        visitor.device ?? "",
        visitor.page ?? "",
        visitor.language ?? "",
        visitor.screen_width && visitor.screen_height ? `${visitor.screen_width}x${visitor.screen_height}` : "",
        visitor.last_seen ?? "",
        status,
      ].join("\t");
    });

    const xls = [headers.join("\t"), ...rows].join("\n");
    downloadFile(new Blob([xls], { type: "application/vnd.ms-excel;charset=utf-8;" }), "visitors.xls");
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-cyan-400">Visitors</p>
              <h1 className="mt-2 text-3xl font-bold">Live Visitor List</h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100">
                <span className="block text-[10px] uppercase tracking-[0.26em] text-cyan-300/80">Visitors Count</span>
                <span className="mt-1 block text-2xl font-bold">{filteredVisitors.length}</span>
              </div>

              <button
                onClick={fetchVisitors}
                className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20"
              >
                Refresh
              </button>

              <button
                onClick={exportCsv}
                className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-100 transition hover:bg-emerald-500/20"
              >
                Export CSV
              </button>

              <button
                onClick={exportExcel}
                className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-100 transition hover:bg-violet-500/20"
              >
                Export Excel
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-200">Live</span>
              <span className="text-xl">🟢</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-100">{statusCounts.live}</p>
          </div>

          <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-yellow-100">Idle</span>
              <span className="text-xl">🟡</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-yellow-50">{statusCounts.idle}</p>
          </div>

          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-red-200">Offline</span>
              <span className="text-xl">🔴</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-red-50">{statusCounts.offline}</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_0.8fr_0.7fr]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Visitor"
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none ring-0 placeholder:text-slate-400 focus:border-cyan-500"
          />

          <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
            <option value="all">Date Filter</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>

          <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
            <option value="all">All Countries</option>
            {countries.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>

          <select value={browserFilter} onChange={(e) => setBrowserFilter(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
            <option value="all">All Browsers</option>
            {browsers.map((browser) => (
              <option key={browser} value={browser}>{browser}</option>
            ))}
          </select>

          <select value={osFilter} onChange={(e) => setOsFilter(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
            <option value="all">All OS</option>
            {operatingSystems.map((os) => (
              <option key={os} value={os}>{os}</option>
            ))}
          </select>

          <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100">
            <span>Auto Refresh</span>
            <button
              type="button"
              aria-label="Toggle auto refresh"
              onClick={() => setAutoRefresh((value) => !value)}
              className={`relative h-6 w-11 rounded-full transition ${autoRefresh ? "bg-emerald-500" : "bg-slate-700"}`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${autoRefresh ? "left-6" : "left-1"}`}
              />
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500"
          >
            <option value="last_seen_desc">Sort by Last Seen: newest</option>
            <option value="last_seen_asc">Sort by Last Seen: oldest</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-800/80 text-slate-300">
                <tr>
                  {[
                    "Visitor",
                    "Country",
                    "Browser",
                    "OS",
                    "Device",
                    "Page",
                    "Last Seen",
                    "Status",
                  ].map((header) => (
                    <th key={header} className="px-4 py-3 font-medium">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      Loading visitors...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-red-400">
                      {error}
                    </td>
                  </tr>
                ) : paginatedVisitors.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      No visitors found
                    </td>
                  </tr>
                ) : (
                  paginatedVisitors.map((visitor, index) => {
                    const status = getStatus(visitor.last_seen);
                    const browserInfo = getBrowserIcon(visitor.browser);
                    const osInfo = getOsIcon(visitor.os);
                    const deviceInfo = getDeviceIcon(visitor.device);

                    return (
                      <tr key={visitor.session_id || `${visitor.country}-${visitor.page}-${index}`} className="border-t border-slate-800 transition hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-cyan-200">
                              {visitor.country ? getCountryFlag(visitor.country) : "👤"}
                            </div>
                            <div>
                              <p className="font-medium text-slate-100">{visitor.city || "Unknown city"}</p>
                              <p className="text-xs text-slate-400">{visitor.session_id?.slice(0, 8) ?? "N/A"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          <span className="inline-flex items-center gap-2">
                            <span>{getCountryFlag(visitor.country)}</span>
                            <span>{visitor.country || "Unknown"}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          <span className="inline-flex items-center gap-2">
                            <span>{browserInfo.icon}</span>
                            <span>{browserInfo.label}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          <span className="inline-flex items-center gap-2">
                            <span>{osInfo.icon}</span>
                            <span>{osInfo.label}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          <span className="inline-flex items-center gap-2">
                            <span>{deviceInfo.icon}</span>
                            <span>{deviceInfo.label}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-200">{visitor.page || "/"}</td>
                        <td className="px-4 py-3 text-slate-200">{formatTime(visitor.last_seen)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${status.color}`}>
                            <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                            {status.icon} {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && !error && filteredVisitors.length > 0 && (
          <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-sm text-slate-300">
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, filteredVisitors.length)}-{Math.min(page * PAGE_SIZE, filteredVisitors.length)} of {filteredVisitors.length}
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-sm text-slate-300">
                {page}/{totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
