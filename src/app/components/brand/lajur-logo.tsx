interface LajurLogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md";
}

export default function LajurLogo({
  tone = "dark",
  size = "md",
}: LajurLogoProps) {
  const heightClass = size === "sm" ? "h-8" : "h-9";
  const src =
    tone === "light"
      ? "/brand/deftly-lockup-reverse.svg"
      : "/brand/deftly-lockup.svg";

  return (
    <span className="inline-flex items-center select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Deftly"
        width={156}
        height={44}
        className={`${heightClass} w-auto`}
      />
    </span>
  );
}
