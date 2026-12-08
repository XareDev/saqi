import type { ReactNode, SVGProps } from "react";
import type { Factor } from "@/lib/types";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function Svg({ children, ...props }: IconProps) {
  return (
    <svg width={18} height={18} {...base} {...props}>
      {children}
    </svg>
  );
}

export const LeafIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 4c-8 0-14 4-14 11a5 5 0 0 0 5 5c7 0 9-7 9-16Z" />
    <path d="M4 21c2-6 6-9 12-11" />
  </Svg>
);
export const OrbitIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)" />
  </Svg>
);
export const DropletIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3s6 6.4 6 10a6 6 0 0 1-12 0c0-3.6 6-10 6-10Z" />
  </Svg>
);
export const BoltIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m13 2-9 12h7l-1 8 9-12h-7l1-8Z" />
  </Svg>
);
export const SlidersIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h8M18 6h2M4 12h4M12 12h8M4 18h10M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Svg>
);
export const CopyIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 0 1 2-2h10" />
  </Svg>
);
export const PlayIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m8 5 11 7-11 7V5Z" />
  </Svg>
);
export const PauseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 5v14M15 5v14" />
  </Svg>
);
export const RefreshIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 11a8 8 0 1 0-2 6" />
    <path d="M20 4v7h-7" />
  </Svg>
);
export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m4 12 5 5L20 6" />
  </Svg>
);
export const SparkIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
  </Svg>
);
export const SunIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
  </Svg>
);
export const RainIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 15a4 4 0 1 1 .6-8A5 5 0 0 1 17 9a3 3 0 0 1 .5 6H7Z" />
    <path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" />
  </Svg>
);
export const ThermometerIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 13V5a2 2 0 1 1 4 0v8a4 4 0 1 1-4 0Z" />
  </Svg>
);
export const GaugeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 18a8 8 0 1 1 16 0" />
    <path d="m12 18 4-6" />
  </Svg>
);
export const AlertIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3 2 21h20L12 3Z" />
    <path d="M12 9v5M12 17.5v.5" />
  </Svg>
);
export const PinIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);
export const WifiIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0" />
    <circle cx="12" cy="19" r="1" />
  </Svg>
);
export const CodeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
  </Svg>
);
export const BeakerIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 3h12M8 3v7l-4 8a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-4-8V3" />
  </Svg>
);
export const ArrowIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 17 17 7M9 7h8v8" />
  </Svg>
);
export const ChatIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
  </Svg>
);
export const CpuIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
  </Svg>
);

export function SectionHead({
  eyebrow,
  title,
  right,
}: {
  eyebrow: string;
  title: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        <p className="eyebrow small">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {right}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

export function FactorBar({ factor }: { factor: Factor }) {
  const ratio = factor.score / factor.max;
  const tone = ratio >= 0.72 ? "good" : ratio >= 0.45 ? "mid" : "low";
  return (
    <div className="factor">
      <div className="factor-head">
        <span>{factor.label}</span>
        <b>
          {Math.round(factor.score)}
          <small>/{factor.max}</small>
        </b>
      </div>
      <div className="factor-track">
        <i className={tone} style={{ width: `${Math.max(2, ratio * 100)}%` }} />
      </div>
      <p>{factor.detail}</p>
    </div>
  );
}
