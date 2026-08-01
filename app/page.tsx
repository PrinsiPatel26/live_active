'use client';

import { useEffect, useMemo, useState } from 'react';

type VisitorRow = {
  id?: number;
  session_id?: string;
  country?: string | null;
  page?: string | null;
  device?: string | null;
  last_seen?: string | null;
};

type DashboardData = {
  activeVisitors: number;
  todayVisitors: number;
  activeCountries: number;
  heartbeatsPerMinute: number;
  countryList: { country: string; visitors: number; percent: string }[];
  liveVisitors: { name: string; location: string; page: string; time: string }[];
  lastUpdated: string;
};

function formatClock(date = new Date()) {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatTime(value?: string | null) {
  if (!value) return 'just now';

  try {
    return new Date(value).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'just now';
  }
}

function getActiveRows(rows: VisitorRow[]) {
  const now = Date.now();
  return rows.filter((row) => {
    if (!row.last_seen) return false;
    const diff = now - new Date(row.last_seen).getTime();
    return diff <= 60 * 1000;
  });
}

function buildDashboard(rows: VisitorRow[]): DashboardData {
  const activeRows = getActiveRows(rows);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayVisitors = rows.filter((row) => {
    if (!row.last_seen) return false;
    return new Date(row.last_seen) >= today;
  }).length;

  const countryMap = new Map<string, number>();
  activeRows.forEach((row) => {
    const country = (row.country || 'Unknown').trim();
    countryMap.set(country, (countryMap.get(country) ?? 0) + 1);
  });

  const countryList = Array.from(countryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([country, visitors]) => ({
      country,
      visitors,
      percent: `${((visitors / Math.max(activeRows.length, 1)) * 100).toFixed(1)}%`,
    }));

  const heartbeatsPerMinute = activeRows.length;

  const liveVisitors = activeRows.slice(0, 8).map((row, index) => ({
    name: `Visitor #${(row.session_id || '').slice(-4) || index + 1}`,
    location: row.country || 'Unknown',
    page: row.page || '/',
    time: formatTime(row.last_seen),
  }));

  return {
    activeVisitors: activeRows.length,
    todayVisitors,
    activeCountries: countryList.length,
    heartbeatsPerMinute,
    countryList,
    liveVisitors,
    lastUpdated: formatClock(),
  };
}

async function fetchDashboardData(): Promise<DashboardData> {
  // Live Count API
  const liveResponse = await fetch("/api/live-count", {
    cache: "no-store",
  });

  if (!liveResponse.ok) {
    throw new Error("Failed to load dashboard");
  }

  const liveJson = await liveResponse.json();

  // Countries API
  const countryResponse = await fetch("/api/countries", {
    cache: "no-store",
  });

  const countryJson = countryResponse.ok
    ? await countryResponse.json()
    : { countries: [] };

  return {
    activeVisitors: liveJson.activeVisitors,
    todayVisitors: liveJson.totalVisitors,
    activeCountries: liveJson.activeCountries,
    heartbeatsPerMinute: liveJson.heartbeatsPerMinute,

    countryList: (countryJson.countries || []).map(
      (item: { country: string; count: number }) => ({
        country: item.country,
        visitors: item.count,
        percent: `${(
          (item.count /
            Math.max(liveJson.activeVisitors, 1)) *
          100
        ).toFixed(1)}%`,
      })
    ),

    liveVisitors: (liveJson.visitors || []).map((row: any) => ({
      name: `Visitor #${(row.session_id || "").slice(-4)}`,
      location: row.country || "Unknown",
      page: row.page || "/",
      time: formatTime(row.last_seen),
    })),

    lastUpdated: formatClock(),
  };
}

export default function Home() {
  const [dashboard, setDashboard] = useState<DashboardData>({
    activeVisitors: 0,
    todayVisitors: 0,
    activeCountries: 0,
    heartbeatsPerMinute: 0,
    countryList: [],
    liveVisitors: [],
    lastUpdated: 'just now',
  });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchDashboardData();
        if (!cancelled) {
          setDashboard(data);
        }
      } catch (error) {
        console.error('Dashboard fetch failed:', error);
      }
    };

    load();
    const intervalId = window.setInterval(load, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const statCards = useMemo(
    () => [
      {
        label: 'Active Visitors',
        value: String(dashboard.activeVisitors),
        trend: `Updated ${dashboard.lastUpdated}`,
        icon: 'users',
        tone: 'green',
      },
      {
        label: "Today's Visitors",
        value: String(dashboard.todayVisitors),
        trend: 'Today',
        icon: 'eye',
        tone: 'blue',
      },
      {
        label: 'Active Countries',
        value: String(dashboard.activeCountries),
        trend: 'Live regions',
        icon: 'chart',
        tone: 'amber',
      },
      {
        label: 'Heartbeats / Minute',
        value: String(dashboard.heartbeatsPerMinute),
        trend: 'Last 60s',
        icon: 'clock',
        tone: 'purple',
      },
    ],
    [dashboard]
  );

  return (
    <main className="dashboard-page">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark">L</div>
          <span>LiveVisitor</span>
        </div>

        <nav className="nav">
          <button className="nav-item active">Dashboard</button>
          <button className="nav-item">Visitors</button>
          <button className="nav-item">Analytics</button>
          <button className="nav-item">Locations</button>
          <button className="nav-item">Devices</button>
          <button className="nav-item">Pages</button>
          <button className="nav-item">Referrals</button>
          <button className="nav-item">Alerts</button>
          <button className="nav-item">Settings</button>
        </nav>

        <div className="admin-box">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Admin</strong>
            <small>Super Admin</small>
          </div>
        </div>
      </aside>

      <section className="content-panel">
        <header className="topbar">
          <div>
            <h1>Live Visitor Dashboard</h1>
            <p>Real-time overview of your website visitors</p>
          </div>

          <div className="topbar-actions">
            <div className="date-pill">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
            <div className="date-pill subtle">Last 60 seconds</div>
            <button className="ghost-btn">↻</button>
          </div>
        </header>

        <div className="stats-grid">
          {statCards.map((card) => (
            <div key={card.label} className="stat-card">
              <div className="stat-topline">
                <div className={`stat-icon ${card.tone}`}>{card.icon}</div>
                <span>{card.label}</span>
              </div>

              <div className="stat-body">
                <strong>{card.value}</strong>
                <small>{card.trend}</small>
              </div>

              <div className="sparkline">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          ))}
        </div>

        <div className="charts-grid">
          <div className="panel chart-panel">
            <div className="panel-header">
              <h3>Visitors Over Time</h3>
            </div>

            <div className="line-chart-wrap">
              <svg viewBox="0 0 360 180" className="line-chart" role="img" aria-label="Visitors over time chart">
                <path d="M20 150 C60 120, 90 100, 120 120 S180 90, 220 100 S290 60, 340 70" fill="none" stroke="#3ce5a1" strokeWidth="3" strokeLinecap="round" />
                <g fill="#3ce5a1">
                  <circle cx="120" cy="120" r="4" />
                  <circle cx="220" cy="100" r="4" />
                  <circle cx="340" cy="70" r="4" />
                </g>
              </svg>

              <div className="axis-labels">
                <span>12:00</span>
                <span>12:05</span>
                <span>12:10</span>
                <span>12:15</span>
                <span>12:20</span>
                <span>12:25</span>
              </div>
            </div>
          </div>

          <div className="panel map-panel">
            <div className="panel-header">
              <h3>Visitors by Location</h3>
            </div>

            <div className="map-box">
              <div className="world-map">
                <span className="map-dot india" />
                <span className="map-dot us" />
                <span className="map-dot uk" />
                <span className="map-dot canada" />
                <span className="map-dot aus" />
              </div>

              <div className="country-list">
                {dashboard.countryList.length > 0 ? (
                  dashboard.countryList.map((item) => (
                    <div key={item.country} className="country-row">
                      <span className="country-name">{item.country}</span>
                      <span className="country-visitors">{item.visitors}</span>
                      <span className="country-percent">{item.percent}</span>
                    </div>
                  ))
                ) : (
                  <div className="country-row">
                    <span className="country-name">No active countries yet</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="panel live-panel">
          <div className="panel-header">
            <h3>Live Visitors</h3>
          </div>

          <div className="visitor-list">
            {dashboard.liveVisitors.length > 0 ? (
              dashboard.liveVisitors.map((visitor) => (
                <div key={`${visitor.name}-${visitor.time}`} className="visitor-item">
                  <div className="visitor-info">
                    <strong>{visitor.name}</strong>
                    <span>{visitor.location}</span>
                  </div>
                  <div className="visitor-meta">
                    <small>{visitor.page}</small>
                    <small>{visitor.time}</small>
                  </div>
                </div>
              ))
            ) : (
              <div className="visitor-item">
                <div className="visitor-info">
                  <strong>No active visitors</strong>
                  <span>Waiting for pings...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}