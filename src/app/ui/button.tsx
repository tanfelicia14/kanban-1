import { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variants: Record<Variant, string> = {
  primary: "bg-[#111113] text-white hover:bg-[#27272a]",
  secondary:
    "border border-zinc-400 bg-white text-zinc-900 hover:bg-zinc-100",
  danger:
    "border border-red-300 bg-red-50 text-red-900 hover:bg-red-100",
};

export default function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
