/** As duas dobras do F acompanham as curvas da capa de saldo. */
export function FlowMark() {
  return <svg aria-hidden="true" className="flow-mark size-9 shrink-0" viewBox="0 0 40 40" fill="none">
    <rect width="40" height="40" rx="13" fill="var(--brand-ink)" />
    <path d="M7 19 14 8H34L27 19Z" fill="var(--brand-lime)" />
    <path d="M7 32 14 21H27L20 32Z" fill="var(--brand-mint)" />
  </svg>;
}

/** Decorative linework, independent of the user's financial data. */
export function FlowArtwork() {
  return <svg aria-hidden="true" className="flow-art" viewBox="0 0 520 300" preserveAspectRatio="none" fill="none">
    <defs>
      <linearGradient id="ribbon" x1="0" y1="0.7" x2="1" y2="0.3">
        <stop stopColor="var(--brand-mint)" stopOpacity="0" />
        <stop offset=".48" stopColor="var(--brand-mint)" stopOpacity=".48" />
        <stop offset=".76" stopColor="var(--brand-lime)" />
        <stop offset="1" stopColor="var(--brand-mint)" />
      </linearGradient>
    </defs>
    <g stroke="url(#ribbon)">
      {Array.from({ length: 40 }, (_, i) =>
        <path key={i} strokeWidth={1.1}
          d={`M-15 200 C155 30 270 ${340 - i * 4} 365 ${161 - i * 2.2} C415 ${61 - i * 2} 470 ${10 + i * 3.4} 550 ${19 + i * 3.4}`} />)}
      {Array.from({ length: 32 }, (_, i) =>
        <path key={i} strokeWidth={.9} opacity=".7"
          d={`M28 195 C207 61 259 ${80 + i * 3.3} 363 ${137 + i * 1.4} S505 ${136 - i * 4.1} 560 -44`} />)}
    </g>
  </svg>;
}
