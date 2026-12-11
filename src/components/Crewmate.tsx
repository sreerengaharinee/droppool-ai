const COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f472b6", "#fb923c", "#facc15", "#a78bfa", "#2dd4bf", "#94a3b8", "#84cc16"];

export const colorFor = (name: string): string => {
  let h = 0;
  for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
};

/** A tiny Among-Us-style crewmate in the student's colour. */
export default function Crewmate({ name, size = 56, className = "" }: { name: string; size?: number; className?: string }) {
  const c = colorFor(name);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect x="9" y="27" width="11" height="21" rx="5" fill={c} />
      <rect x="9" y="27" width="11" height="21" rx="5" fill="#000" opacity=".25" />
      <path d="M20 54V26A14 14 0 0 1 34 12h2a14 14 0 0 1 14 14v28h-9v-7H29v7z" fill={c} />
      <path d="M20 54V26A14 14 0 0 1 34 12h2a14 14 0 0 1 14 14v28h-9v-7H29v7z" fill="url(#shade)" opacity=".35" />
      <rect x="31" y="21" width="21" height="12" rx="6" fill="#bfeaff" />
      <rect x="35" y="23.5" width="9" height="3" rx="1.5" fill="#fff" opacity=".85" />
      <defs>
        <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
      </defs>
    </svg>
  );
}
