import { useState } from "react";

/**
 * Uses the official Aqua Slash logo if it is placed at public/aqua-slash-logo.png.
 * No logo file was supplied with the brief, so a neutral wordmark placeholder is shown until it exists.
 */
export default function Logo({ size = 44, light = true }: { size?: number; light?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!failed) {
    return (
      <img
        src="./aqua-slash-logo.png"
        alt="Aqua Slash"
        style={{ height: size }}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className="flex items-center gap-2" style={{ height: size }}>
      <svg width={size * 0.8} height={size} viewBox="0 0 40 50" aria-hidden>
        <path d="M20 2 C20 2 4 22 4 32 a16 16 0 0 0 32 0 C36 22 20 2 20 2z" fill="#1ea7ff" />
        <path d="M26 10 L14 44" stroke="#ffd400" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <div
          className="font-black tracking-tight"
          style={{ fontSize: size * 0.48, color: light ? "#fff" : "#0a2a6b" }}
        >
          AQUA <span style={{ color: "#ffd400" }}>SLASH</span>
        </div>
      </div>
    </div>
  );
}
