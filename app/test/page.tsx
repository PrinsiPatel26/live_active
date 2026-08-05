"use client";

import { useEffect } from "react";

export default function TestPage() {
  useEffect(() => {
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

    // Get existing session or create a new one
    let sessionId = localStorage.getItem("sessionId");

    if (!sessionId) {
      sessionId = createSessionId();
      localStorage.setItem("sessionId", sessionId);
    }

    console.log("Session ID:", sessionId);

    // Send heartbeat to server
    const sendPing = async () => {
      try {
        const response = await fetch("/api/ping", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            sessionId,

            // Current page
            page: window.location.pathname,

            // Browser information
            userAgent: navigator.userAgent,

            // Language
            language: navigator.language,

            // Screen Resolution
            screenWidth: window.screen.width,
            screenHeight: window.screen.height,
          }),
        });

        const data = await response.json();

        console.log("Heartbeat Response:", data);
      } catch (error) {
        console.error("Ping Failed:", error);
      }
    };

    // First heartbeat immediately
    sendPing();

    // Heartbeat every 15 seconds
    const interval = setInterval(sendPing, 15000);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">
          Live Visitor Tracking Test
        </h1>

        <p className="text-gray-400">
          Heartbeat is sent every 15 seconds.
        </p>

        <p className="text-green-400 font-semibold">
          Open multiple browser tabs or Incognito windows to test live visitors.
        </p>
      </div>
    </main>
  );
}