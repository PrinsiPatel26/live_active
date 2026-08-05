"use client";

import { useEffect, useState } from "react";

type Visitor = {
  id: number;
  session_id: string;
  country: string;
  city: string;
  browser: string;
  os: string;
  device: string;
  page: string;
  last_seen: string;
};

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);

  const loadVisitors = async () => {
    try {
      const res = await fetch("/api/visitors", {
        cache: "no-store",
      });

      const data = await res.json();

      if (data.success) {
        setVisitors(data.visitors);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisitors();

    const interval = setInterval(loadVisitors, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-7xl mx-auto">

        <h1 className="text-4xl font-bold mb-2">
          Visitors
        </h1>

        <p className="text-gray-400 mb-8">
          Live visitor management
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-700">

          <table className="w-full">

            <thead className="bg-slate-900">

              <tr>

                <th className="text-left p-4">Session</th>

                <th className="text-left p-4">Country</th>

                <th className="text-left p-4">City</th>

                <th className="text-left p-4">Browser</th>

                <th className="text-left p-4">OS</th>

                <th className="text-left p-4">Device</th>

                <th className="text-left p-4">Page</th>

                <th className="text-left p-4">Last Seen</th>

              </tr>

            </thead>

            <tbody>

              {loading && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-10 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}

              {!loading &&
                visitors.map((visitor) => (
                  <tr
                    key={visitor.id}
                    className="border-t border-slate-800 hover:bg-slate-900 transition"
                  >
                    <td className="p-4 font-mono">
                      {visitor.session_id.slice(0, 8)}...
                    </td>

                    <td className="p-4">
                      {visitor.country}
                    </td>

                    <td className="p-4">
                      {visitor.city}
                    </td>

                    <td className="p-4">
                      {visitor.browser}
                    </td>

                    <td className="p-4">
                      {visitor.os}
                    </td>

                    <td className="p-4">
                      {visitor.device}
                    </td>

                    <td className="p-4">
                      {visitor.page}
                    </td>

                    <td className="p-4">
                      {new Date(
                        visitor.last_seen
                      ).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}

            </tbody>

          </table>

        </div>

      </div>
    </main>
  );
}