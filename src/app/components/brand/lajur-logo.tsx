interface LajurLogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md";
}

export default function LajurLogo({
  tone = "dark",
  size = "md",
}: LajurLogoProps) {
  const textColor = tone === "light" ? "text-zinc-100" : "text-zinc-900";
  const boxSize = size === "sm" ? "h-8 w-8" : "h-9 w-9";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={boxSize}
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={tone === "light" ? "#232830" : "#18181B"}
        />
        <rect x="7" y="8" width="5.5" height="20" rx="2" fill="#F4F4F5" />
        <rect x="15.25" y="8" width="5.5" height="14" rx="2" fill="#EA580C" />
        <rect x="23.5" y="8" width="5.5" height="17" rx="2" fill="#A1A1AA" />
      </svg>
      <span className={`text-xl font-bold tracking-tight ${textColor}`}>
        Deftly
      </span>
    </span>
  );
}
