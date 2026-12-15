import { cn } from "@/lib/utils/cn";

const PALETTES = [
  { wall: "#E9DFD2", floor: "#B99173", cover: "#59675C" },
  { wall: "#DCE6E2", floor: "#B7A18B", cover: "#8C80C7" },
  { wall: "#E8DFED", floor: "#A99BAF", cover: "#B0846E" },
] as const;

export interface RoomIllustrationProps {
  variantIndex?: number;
  label?: string;
  className?: string;
}

export function RoomIllustration({
  variantIndex = 0,
  label = "Illustrated furnished PG room",
  className,
}: RoomIllustrationProps) {
  const palette = PALETTES[Math.abs(variantIndex) % PALETTES.length];

  return (
    <svg
      viewBox="0 0 540 290"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className={cn("h-full w-full block object-cover", className)}
    >
      <rect width="540" height="290" fill={palette.wall} />
      <path d="M0 209L540 198V290H0Z" fill={palette.floor} />
      <path d="M0 0h54v210H0z" fill="#000" opacity=".055" />
      <rect x="326" y="24" width="169" height="132" rx="4" fill="#FAF8F0" />
      <rect x="337" y="35" width="147" height="110" fill="#C2DAE3" />
      <path
        d="M337 126l35-29 30 15 36-45 46 59v19H337z"
        fill="#B1C7B1"
      />
      <path
        d="M410 35v110M337 90h147"
        stroke="#FAF8F0"
        strokeWidth="6"
      />
      <path
        d="M326 24h18v150h-18zM477 24h18v150h-18z"
        fill="#F4EADB"
      />
      <path
        d="M300 210l100-22 107 31-99 25z"
        fill="#F5E7CE"
        opacity=".75"
      />
      <rect x="58" y="79" width="160" height="106" rx="12" fill="#A88A72" />
      <rect x="71" y="95" width="134" height="68" rx="8" fill="#D4BDA2" />
      <path d="M57 151l185 0 87 45-185 29-87-40z" fill="#F6F2E8" />
      <path
        d="M57 185l87 40 185-29v23l-185 32-87-42z"
        fill="#755A48"
      />
      <path d="M144 188l185 8v23l-185 32z" fill={palette.cover} />
      <path d="M121 159l121-8 87 45-185 29z" fill={palette.cover} />
      <path d="M73 142l76 1 30 24-82 10-25-17z" fill="#FFFCF3" />
      <path d="M143 142l60 0 35 20-62 12z" fill="#E9E2D6" />
      <rect x="350" y="170" width="132" height="12" rx="3" fill="#896F57" />
      <path d="M357 182v54m118-54v54" stroke="#735E4D" strokeWidth="7" />
      <rect x="382" y="139" width="37" height="27" rx="2" fill="#484650" />
      <path d="M400 165v5m-12 0h24" stroke="#484650" strokeWidth="3" />
      <path
        d="M448 166v-20m-12 0h24l-4-15h-16z"
        stroke="#796448"
        fill="#F6DF9F"
        strokeWidth="2"
      />
      <rect x="26" y="206" width="23" height="27" rx="4" fill="#AA7857" />
      <path
        d="M37 209q-23-25-10-49 15 10 10 35 15-39 26-34 7 24-26 48"
        fill="#58765A"
      />
      <rect x="100" y="28" width="71" height="36" rx="2" fill="#FAF6EC" />
      <path
        d="M109 56l15-19 12 11 13-14 13 22z"
        fill={palette.cover}
      />
    </svg>
  );
}
