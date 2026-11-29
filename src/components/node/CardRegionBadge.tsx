import { Globe2 } from "lucide-react";
import type { ReactNode } from "react";
import { getDisplayRegionCode } from "@/utils/geo";

const star = "M0-1.5 .42-.47 1.52-.47 .65.22 .96 1.31 0 .67-.96 1.31-.65.22-1.52-.47-.42-.47Z";

function tricolor(top: string, middle: string, bottom: string, vertical = false) {
  return (
    <g transform={vertical ? "rotate(-90 12 12)" : undefined}>
      <circle cx="12" cy="12" r="9" fill={middle} />
      <path d="M3.515 9a9 9 0 0 1 16.97 0Z" fill={top} />
      <path d="M3.515 15a9 9 0 0 0 16.97 0Z" fill={bottom} />
    </g>
  );
}

const motifs: Record<string, ReactNode> = {
  HK: [0, 72, 144, 216, 288].map((angle) =>
    <path key={angle} transform={`rotate(${angle} 12 12)`} d="M12 11c-3.3-3.4-1.7-6.9 2.7-8-.7 1.4-.2 2.3.3 3.1.8 1.6-.3 3.9-3 4.9Z" />,
  ),
  JP: <circle cx="12" cy="12" r="6" />,
  US: <>
    <rect x="2" y="5" width="20" height="14" rx="2" fill="#d8e0ed" />
    <path d="M4 5h16a2 2 0 0 1 2 2H2a2 2 0 0 1 2-2Zm-2 4h20v2H2zm0 4h20v2H2zm0 4h20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z" fill="#bf6171" />
    <path d="M4 5h8v9H2V7a2 2 0 0 1 2-2Z" fill="#486b9c" />
    {[[5, 7.6], [9, 7.6], [5, 11.4], [9, 11.4]].map(([x, y]) =>
      <path key={`${x}-${y}`} d={star} transform={`translate(${x} ${y}) scale(.8)`} fill="#e1e9f4" />,
    )}
  </>,
  DE: tricolor("#444b59", "#bc5c66", "#d2a949"),
  FR: tricolor("#547bbb", "#d8e0ed", "#bf6171", true),
  NL: tricolor("#bf6171", "#d8e0ed", "#547bbb"),
  RU: tricolor("#d8e0ed", "#547bbb", "#bf6171"),
  GB: <><path d="m3 6 18 12m0-12L3 18" stroke="currentColor" strokeWidth="1.5" opacity=".55" /><path d="M10.5 4h3v16h-3zM3 10.5h18v3H3z" /></>,
  SG: <>
    <path d="M12 4a8 8 0 1 0 0 16 8.4 8.4 0 0 1 0-16Z" />
    {[[15, 6.8], [19.3, 10], [17.7, 15.1], [12.3, 15.1], [10.7, 10]].map(([x, y]) =>
      <path key={`${x}-${y}`} d={star} transform={`translate(${x} ${y})`} />,
    )}
  </>,
  AU: <path d="m8 4 1.3 4 4.1.1-3.3 2.4 1.2 4-3.3-2.4-3.3 2.4 1.2-4L2.6 8l4.1-.1L8 4Zm10 8 1 2.5 2.7.2-2.1 1.7.6 2.6-2.2-1.5-2.2 1.5.6-2.6-2.1-1.7 2.7-.2L18 12Z" />,
  KR: <><path d="M12 5a7 7 0 0 0 0 14 3.5 3.5 0 0 0 0-7 3.5 3.5 0 0 1 0-7Z" opacity=".58" /><path d="M12 19a7 7 0 0 0 0-14 3.5 3.5 0 0 0 0 7 3.5 3.5 0 0 1 0 7Z" /></>,
  TW: <><circle cx="12" cy="12" r="4" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>,
};

export function CardRegionBadge({ region }: { region?: string | null }) {
  const code = getDisplayRegionCode(region);
  const motif = Object.hasOwn(motifs, code) ? motifs[code] : null;
  const label = code === "UN" ? "未知地区" : `地区：${code}`;

  return (
    <span className="preview-node-flag" data-region={code} role="img" aria-label={label} title={label}>
      {motif ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{motif}</svg>
        : code === "UN" ? <Globe2 aria-hidden="true" />
        : <span className="preview-node-region-code" aria-hidden="true">{code}</span>}
    </span>
  );
}
