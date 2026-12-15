import { useId } from "react";
import { Link } from "react-router-dom";

interface BrandMarkProps {
  to?: string;
  subtitle?: string;
  compact?: boolean;
}

export function CalcuHealthEmblem({ className = "h-9 w-9" }: { className?: string }) {
  const uid = useId();
  const glowId = `ch-glow-${uid}`;
  const pulseId = `ch-pulse-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={pulseId} x1="6" y1="50" x2="94" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FCE7F3" />
        </linearGradient>
      </defs>

      {/* Top Arm */}
      <polygon points="50,6 36,18 50,24" fill="#22D3EE" />
      <polygon points="50,6 64,18 50,24" fill="#818CF8" />
      <polygon points="36,18 36,36 50,24" fill="#38BDF8" />
      <polygon points="64,18 64,36 50,24" fill="#A855F7" />
      <polygon points="36,36 50,36 50,24" fill="#0EA5E9" />
      <polygon points="64,36 50,36 50,24" fill="#7C3AED" />

      {/* Left Arm */}
      <polygon points="6,50 18,36 24,50" fill="#2DD4BF" />
      <polygon points="6,50 18,64 24,50" fill="#10B981" />
      <polygon points="18,36 36,36 24,50" fill="#34D399" />
      <polygon points="18,64 36,64 24,50" fill="#059669" />
      <polygon points="36,36 36,50 24,50" fill="#06B6D4" />
      <polygon points="36,64 36,50 24,50" fill="#14B8A6" />

      {/* Right Arm */}
      <polygon points="94,50 82,36 76,50" fill="#EC4899" />
      <polygon points="94,50 82,64 76,50" fill="#DB2777" />
      <polygon points="82,36 64,36 76,50" fill="#D946EF" />
      <polygon points="82,64 64,64 76,50" fill="#C026D3" />
      <polygon points="64,36 64,50 76,50" fill="#A855F7" />
      <polygon points="64,64 64,50 76,50" fill="#9333EA" />

      {/* Bottom Arm */}
      <polygon points="50,94 36,82 50,76" fill="#22D3EE" />
      <polygon points="50,94 64,82 50,76" fill="#C026D3" />
      <polygon points="36,82 36,64 50,76" fill="#14B8A6" />
      <polygon points="64,82 64,64 50,76" fill="#9333EA" />
      <polygon points="36,64 50,64 50,76" fill="#0EA5E9" />
      <polygon points="64,64 50,64 50,76" fill="#7C3AED" />

      {/* Core Center */}
      <polygon points="36,36 50,36 50,50" fill="#0284C7" />
      <polygon points="36,36 36,50 50,50" fill="#06B6D4" />
      <polygon points="64,36 50,36 50,50" fill="#6366F1" />
      <polygon points="64,36 64,50 50,50" fill="#8B5CF6" />
      <polygon points="36,64 50,64 50,50" fill="#0EA5E9" />
      <polygon points="36,64 36,50 50,50" fill="#2DD4BF" />
      <polygon points="64,64 50,64 50,50" fill="#7C3AED" />
      <polygon points="64,64 64,50 50,50" fill="#A855F7" />

      <polygon
        points="50,6 64,18 64,36 82,36 94,50 82,64 64,64 64,82 50,94 36,82 36,64 18,64 6,50 18,36 36,36 36,18"
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />

      <path
        d="M 8 50 L 38 50 L 42.5 43.5 L 47 29 L 52.5 68 L 56.5 42 L 60.5 53 L 64 50 L 92 50"
        stroke={`url(#${pulseId})`}
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />

      <circle cx="50" cy="6" r="2.1" fill="#FFFFFF" filter={`url(#${glowId})`} />
      <circle cx="94" cy="50" r="2.1" fill="#FFFFFF" filter={`url(#${glowId})`} />
      <circle cx="50" cy="94" r="2.1" fill="#FFFFFF" filter={`url(#${glowId})`} />
      <circle cx="6" cy="50" r="2.1" fill="#FFFFFF" filter={`url(#${glowId})`} />
    </svg>
  );
}

export function BrandMark({
  to = "/",
  subtitle = "Clinical Operating System",
  compact = false,
}: BrandMarkProps) {
  const content = (
    <div className="group flex items-center gap-2.5">
      <div className="relative flex shrink-0 items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110">
        <CalcuHealthEmblem className={compact ? "h-8 w-8" : "h-9 w-9"} />
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-[17px] font-bold tracking-tight text-foreground">
          Calcu
          <span className="bg-gradient-to-r from-[#22D3EE] via-[#60A5FA] to-[#D946EF] bg-clip-text font-extrabold text-transparent">
            HEALTH
          </span>
        </span>
        {!compact && (
          <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
