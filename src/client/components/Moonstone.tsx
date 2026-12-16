/** Moonstone, the premium currency: a pale blue cut stone with a crescent moon glowing inside. */
export function MoonstoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="inline-block shrink-0" aria-hidden style={{ filter: `drop-shadow(0 0 ${Math.max(1, size / 7)}px rgba(150,210,255,0.75))` }}>
      <defs>
        <linearGradient id="ms-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2fbff" /><stop offset="0.45" stopColor="#9fd8ff" /><stop offset="1" stopColor="#6a7cff" /></linearGradient>
      </defs>
      <path d="M12 1.8 20.6 7.4 20.6 16.6 12 22.2 3.4 16.6 3.4 7.4Z" fill="url(#ms-g)" stroke="#e8f6ff" strokeWidth="0.9" />
      <path d="M12 1.8 12 22.2 M3.4 7.4 20.6 16.6 M20.6 7.4 3.4 16.6" stroke="#ffffff" strokeWidth="0.5" opacity="0.35" />
      <path d="M14.2 7.6a4.6 4.6 0 1 0 0 8.8 3.7 3.7 0 1 1 0-8.8z" fill="#ffffff" opacity="0.95" />
      <circle cx="18.4" cy="4.4" r="1" fill="#ffffff" />
    </svg>
  );
}
