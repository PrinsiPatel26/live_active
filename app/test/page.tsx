"use client";

import { useEffect } from "react";

export default function TestPage() {
  useEffect(() => {
    // Check if session already exists
    let sessionId = localStorage.getItem("sessionId");

    // If not, create a new one
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem("sessionId", sessionId);
    }

    console.log("Session ID:", sessionId);

    // Function to send heartbeat
    const sendPing = async () => {
      try {
        const response = await fetch("/api/ping", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sessionId,
          }),
        });

        const data = await response.json();

        console.log("Server Response:", data);
      } catch (error) {
        console.error("Ping Failed:", error);
      }
    };

    // First heartbeat
    sendPing();

    // Heartbeat every 15 seconds
    const interval = setInterval(sendPing, 15000);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-4xl font-bold">
        Visitor Tracking Test Page
      </h1>
    </main>
  );
}