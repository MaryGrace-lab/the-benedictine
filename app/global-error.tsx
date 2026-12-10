"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF7F2",
          color: "#3D1902",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "1rem",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#fff",
            border: "1px solid #e5ddd5",
            borderRadius: "16px",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            Page Could Not Load
          </h1>
          <p style={{ fontSize: "0.875rem", color: "#6b5344", marginBottom: "1.5rem" }}>
            A temporary error occurred. Please try reloading the application.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: "#8B5E3C",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              padding: "0.625rem 1.25rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
