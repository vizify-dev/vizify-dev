"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: "Inter, 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
          background: "#f6f6f6",
          color: "#111",
        }}
      >
        {/* Minimal inline styles so hover/focus still work when globals.css fails */}
        <style>{`
          .vz-btn {
            height: 44px; width: 100%; border-radius: 8px;
            font-size: 14px; font-weight: 600; cursor: pointer;
            display: inline-flex; align-items: center; justify-content: center;
            text-decoration: none; border: none; transition: background 150ms ease;
          }
          .vz-primary { background: #000; color: #fff; }
          .vz-primary:hover { background: #262626; }
          .vz-secondary {
            background: transparent; color: #525252;
            border: 1px solid #e5e5e5 !important;
          }
          .vz-secondary:hover { background: #f0f0f0; color: #111; }
          .vz-btn:focus-visible { outline: 2px solid #276ef1; outline-offset: 2px; }
        `}</style>

        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "420px",
              background: "#fff",
              border: "1px solid #e5e5e5",
              borderRadius: "18px",
              padding: "32px",
              textAlign: "center",
              boxShadow: "0 8px 24px -8px rgba(0,0,0,0.10)",
            }}
          >
            {/* Inline brand mark — safe even if /images/ fails */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                marginBottom: "24px",
                fontSize: "20px",
                fontWeight: 800,
                letterSpacing: "-0.04em",
              }}
            >
              <span>Viz</span>
              <span style={{ fontStyle: "italic", fontWeight: 500 }}>ify</span>
              <span
                style={{
                  width: "5px",
                  height: "5px",
                  borderRadius: "50%",
                  background: "#276ef1",
                  display: "inline-block",
                  marginBottom: "2px",
                  marginLeft: "2px",
                }}
              />
            </div>

            <p
              style={{
                margin: "0 0 8px",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#a6a6a6",
              }}
            >
              Application Error
            </p>
            <h1
              style={{
                margin: "0 0 10px",
                fontSize: "22px",
                fontWeight: 700,
                letterSpacing: "-0.025em",
                lineHeight: 1.3,
              }}
            >
              Something went wrong
            </h1>
            <p
              style={{
                margin: "0 0 28px",
                fontSize: "14px",
                lineHeight: 1.6,
                color: "#525252",
              }}
            >
              Vizify hit an unexpected error. Your saved work is safe. Reload or open the editor.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <button type="button" onClick={() => reset()} className="vz-btn vz-primary">
                Reload Vizify
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error replaces the entire html/body tree so next/link router context is unavailable */}
              <a href="/editor" className="vz-btn vz-secondary">
                Open Resume Editor
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
