"use client";

import { Lottie } from "lottie-react";
import { useReducedMotion } from "motion/react";

interface LottieIconProps {
  animationData: Record<string, unknown>;
  loop?: boolean;
  className?: string;
}

export default function LottieIcon({
  animationData,
  loop = true,
  className = "h-6 w-6",
}: LottieIconProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 ${className}`}>
      <Lottie
        src={animationData}
        loop={loop && !shouldReduceMotion}
        autoplay={!shouldReduceMotion}
        className="h-full w-full"
      />
    </span>
  );
}
