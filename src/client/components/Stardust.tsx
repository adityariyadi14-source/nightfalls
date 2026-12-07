/** Stardust, the game's currency: a small four-pointed star with a soft glow. */
export function StardustIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="inline-block shrink-0" aria-hidden style={{ filter: `drop-shadow(0 0 ${Math.max(1, size / 8)}px rgba(255,214,140,0.7))` }}>
      <defs>
        <radialGradient id="sd-g" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#fffbe8" /><stop offset="0.45" stopColor="#ffd98a" /><stop offset="1" stopColor="#d89bff" /></radialGradient>
      </defs>
      <path d="M12 1.5c.9 5.2 2.9 8.2 9.5 10.5-6.6 2.3-8.6 5.3-9.5 10.5-.9-5.2-2.9-8.2-9.5-10.5C9.1 9.7 11.1 6.7 12 1.5z" fill="url(#sd-g)" />
      <circle cx="19.2" cy="4.6" r="1.3" fill="#fff4d6" />
      <circle cx="4.4" cy="19.4" r="0.9" fill="#f0d9ff" />
    </svg>
  );
}
