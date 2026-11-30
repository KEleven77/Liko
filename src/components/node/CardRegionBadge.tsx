import { memo } from "react";
import { getDisplayRegionCode } from "@/utils/geo";

type Landmark = {
  tone: "sky" | "indigo" | "emerald" | "slate";
  paths: string[];
  circles?: Array<[number, number, number]>;
  ellipses?: Array<[number, number, number, number]>;
  rects?: Array<[number, number, number, number, number?]>;
};

const landmarks: Record<string, Landmark> = {
  HK: {
    tone: "sky",
    paths: ["M12 3L8 9V20.5H16V9L12 3Z", "M12 3V20.5", "M8 9L16 14.5M16 9L8 14.5M5.5 20.5H18.5"],
  },
  TW: {
    tone: "sky",
    paths: ["M12 2.5V5.5", "M9.5 5.5H14.5L13.5 9H10.5L9.5 5.5Z", "M9 9H15L14 12.5H10L9 9Z", "M8.5 12.5H15.5L14.5 16H9.5L8.5 12.5Z", "M8 16H16V20.5H8V16Z", "M5.5 20.5H18.5"],
  },
  JP: {
    tone: "sky",
    paths: ["M3 20C6.5 16.5 8.5 12 9.8 7.5H14.2C15.5 12 17.5 16.5 21 20H3Z", "M8.7 11L10.3 12.3L12 10.8L13.7 12.3L15.3 11"],
  },
  SG: {
    tone: "sky",
    paths: ["M3.5 7.5C8 9 15 9 20.5 6.5", "M4.5 9.5C8.5 10.8 14.5 10.8 19.5 8.8", "M7 10V20.5M12 10.5V20.5M17 9.8V20.5", "M4 20.5H20"],
  },
  KR: {
    tone: "sky",
    paths: ["M5 7C8 8.2 16 8.2 19 7", "M3.5 11.5C7.5 12.8 16.5 12.8 20.5 11.5", "M7.5 8V11.5M16.5 8V11.5", "M5.5 12V20.5H18.5V12", "M10 20.5V16.5C10 15.4 10.9 14.5 12 14.5C13.1 14.5 14 15.4 14 16.5V20.5"],
  },
  MY: {
    tone: "sky",
    paths: ["M7.5 3V6M16.5 3V6", "M5.5 20.5V9L7.5 6L9.5 9V20.5", "M14.5 20.5V9L16.5 6L18.5 9V20.5", "M9.5 14H14.5", "M4 20.5H20"],
  },
  IN: {
    tone: "sky",
    paths: ["M12 3.5V5.5", "M12 5.5C9 7.5 8.5 10 9.5 12H14.5C15.5 10 15 7.5 12 5.5Z", "M7.5 12H16.5V20.5H7.5V12Z", "M10.5 20.5V16.5C10.5 15.7 11.2 15 12 15C12.8 15 13.5 15.7 13.5 16.5V20.5", "M4.5 9.5V20.5M19.5 9.5V20.5M3.5 20.5H20.5"],
  },
  PH: {
    tone: "sky",
    paths: ["M12 3.5V6", "M7.5 11.5L12 7L16.5 11.5", "M5 8V20.5M19 8V20.5", "M7.5 11.5V20.5H16.5V11.5", "M10.5 20.5V16.5C10.5 15.7 11.2 15 12 15C12.8 15 13.5 15.7 13.5 16.5V20.5", "M4 20.5H20"],
  },
  AU: {
    tone: "sky",
    paths: ["M3.5 20C4.5 14.5 7.5 10 11.5 8.5C10.5 12 10.5 16 11.5 20", "M10.5 20C11.5 15 14 11.5 17 10C16.2 13 16.2 16.5 17 20", "M16.5 20C17.2 16.5 18.8 14.5 20.5 13.5C20 15.5 20 18 20.5 20", "M3 20H21"],
  },
  CN: {
    tone: "sky",
    paths: ["M12 3V5", "M8.5 8L12 5L15.5 8H8.5Z", "M6.5 11.5L9 8.5H15L17.5 11.5H6.5Z", "M4.5 15L7 12H17L19.5 15H4.5Z", "M7 15V20.5M12 15V20.5M17 15V20.5", "M4.5 20.5H19.5"],
  },
  US: {
    tone: "indigo",
    paths: ["M16 3.5V5.5", "M14.8 5.5H17.2", "M16 5.5L14 9.5", "M9.5 17.5L10.2 9.5H13.5L14.2 17.5", "M10.2 11L8.5 12.5L10 13.5", "M8 17.5H15.5V20.5H8V17.5Z", "M6.5 20.5H17"],
    circles: [[11.5, 7.5, 1.3]],
  },
  CA: {
    tone: "indigo",
    paths: ["M12 2.5V7.5", "M10.8 10.5L9.5 20.5M13.2 10.5L14.5 20.5", "M12 10.6V20.5", "M7 20.5H17"],
    ellipses: [[12, 9, 3.8, 1.6]],
  },
  DE: {
    tone: "emerald",
    paths: ["M9.5 6.5H14.5V9H9.5V6.5Z", "M4.5 9H19.5", "M5.5 11.5H18.5", "M6.5 11.5V20.5M10.2 11.5V20.5M13.8 11.5V20.5M17.5 11.5V20.5", "M4.5 20.5H19.5"],
  },
  GB: {
    tone: "emerald",
    paths: ["M12 2.5L9.5 7.5H14.5L12 2.5Z", "M9 14V20.5M15 14V20.5", "M7 20.5H17"],
    circles: [[12, 10.75, 1.8]],
    rects: [[8.5, 7.5, 7, 6.5, 0.5]],
  },
  FR: {
    tone: "emerald",
    paths: ["M12 3V5.5", "M11 5.5C11 11 8.5 16.5 6 20.5", "M13 5.5C13 11 15.5 16.5 18 20.5", "M8.5 14.5H15.5", "M9.5 10.5H14.5", "M9 20.5C9 18.5 10.3 17.2 12 17.2C13.7 17.2 15 18.5 15 20.5"],
  },
  NL: {
    tone: "emerald",
    paths: ["M6.5 4.5L17.5 15.5M17.5 4.5L6.5 15.5", "M9.5 12.5L8 20.5H16L14.5 12.5", "M6 20.5H18"],
  },
  LU: {
    tone: "emerald",
    paths: ["M3.5 8H20.5", "M5.5 8V20M18.5 8V20", "M5.5 17C8 11.5 16 11.5 18.5 17", "M9 8V13.2M12 8V12.5M15 8V13.2", "M3.5 20H20.5"],
  },
  ES: {
    tone: "emerald",
    paths: ["M6.5 20.5L7.5 7L8.5 20.5", "M10 20.5L11 4.5L12 20.5", "M12 20.5L13 4.5L14 20.5", "M15.5 20.5L16.5 7L17.5 20.5", "M4.5 20.5H19.5"],
  },
  TR: {
    tone: "emerald",
    paths: ["M5 4.5V20.5M19 4.5V20.5", "M7.5 13.5C7.5 10 9.5 8 12 8C14.5 8 16.5 10 16.5 13.5", "M7.5 13.5H16.5V20.5H7.5V13.5Z", "M3.5 20.5H20.5"],
  },
  UA: {
    tone: "emerald",
    paths: ["M9.5 5.5C11 6.5 13 6.5 14.5 5.5", "M12 3.5V16.5", "M9.5 16.5H14.5V20.5H9.5V16.5Z", "M7 20.5H17"],
  },
  RU: {
    tone: "emerald",
    paths: ["M12 2.5V4.5", "M12 4.5C9.5 6.5 9 8.5 10 10.5H14C15 8.5 14.5 6.5 12 4.5Z", "M8.5 10.5H15.5V20.5H8.5V10.5Z", "M5.5 14.5H8.5V20.5H5.5V14.5Z", "M15.5 14.5H18.5V20.5H15.5V14.5Z", "M4 20.5H20"],
  },
};

const globe: Landmark = {
  tone: "slate",
  circles: [[12, 12, 8.5]],
  paths: ["M3.5 12H20.5M12 3.5C15 6.5 15 17.5 12 20.5M12 3.5C9 6.5 9 17.5 12 20.5"],
};

export const CardRegionBadge = memo(function CardRegionBadge({ region }: { region?: string | null }) {
  const code = getDisplayRegionCode(region);
  const label = code === "UN" ? "未知地区" : `地区：${code}`;
  const landmark = Object.hasOwn(landmarks, code) ? landmarks[code] : globe;

  return (
    <span className="preview-node-flag" data-region={code} data-tone={landmark.tone} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {landmark.paths.map((path) => <path key={path} d={path} />)}
        {landmark.circles?.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />)}
        {landmark.ellipses?.map(([cx, cy, rx, ry]) => <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />)}
        {landmark.rects?.map(([x, y, width, height, radius]) => <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} rx={radius} />)}
      </svg>
      <span>{code === "UN" ? "N/A" : code}</span>
    </span>
  );
});
