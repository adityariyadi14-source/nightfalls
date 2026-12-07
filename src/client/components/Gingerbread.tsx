/** Gingerbread, the Christmas currency: a little iced gingerbread man. */
export function GingerbreadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="inline-block shrink-0" aria-hidden>
      <path d="M12 2.2a3.6 3.6 0 0 1 3.5 4.4c2.6.1 4.6.7 4.9 1.9.3 1.3-1.6 2.1-4 2.6l1.9 6.3c.4 1.4-.8 2.6-2.1 2.1L12 17.4l-4.2 2.1c-1.3.6-2.5-.7-2.1-2.1l1.9-6.3c-2.4-.5-4.3-1.3-4-2.6.3-1.2 2.3-1.8 4.9-1.9A3.6 3.6 0 0 1 12 2.2z" fill="#c8782f" stroke="#7a4214" strokeWidth="0.8" />
      <path d="M5.2 8.8c.8.3 1.6.5 2.4.6M18.8 8.8c-.8.3-1.6.5-2.4.6M8.4 18.4l1.4-.7M15.6 18.4l-1.4-.7" stroke="#fff6ea" strokeWidth="0.9" strokeLinecap="round" fill="none" />
      <circle cx="10.6" cy="5.4" r="0.6" fill="#3a1d08" /><circle cx="13.4" cy="5.4" r="0.6" fill="#3a1d08" />
      <path d="M10.7 7c.8.6 1.8.6 2.6 0" stroke="#fff6ea" strokeWidth="0.7" strokeLinecap="round" fill="none" />
      <circle cx="12" cy="10.4" r="0.75" fill="#e0303f" /><circle cx="12" cy="12.8" r="0.75" fill="#2fa84f" />
    </svg>
  );
}
