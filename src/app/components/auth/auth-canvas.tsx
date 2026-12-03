"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import LajurLogo from "@/app/components/brand/lajur-logo";

interface ShowcaseCard {
  code: string;
  title: string;
  lane: "To Do" | "In Progress" | "Done";
  priorityLabel: string;
  priorityTone: string;
}

const BACK_CARDS: ShowcaseCard[] = [
  {
    code: "LJR-09",
    title: "Rapikan skema tabel task",
    lane: "Done",
    priorityLabel: "Low",
    priorityTone: "bg-emerald-500/15 text-emerald-300",
  },
  {
    code: "LJR-11",
    title: "Siapkan alur cookie sesi",
    lane: "Done",
    priorityLabel: "Medium",
    priorityTone: "bg-amber-500/15 text-amber-300",
  },
];

const MID_CARD: ShowcaseCard = {
  code: "LJR-14",
  title: "Review batas laju login Upstash",
  lane: "In Progress",
  priorityLabel: "Medium",
  priorityTone: "bg-amber-500/20 text-amber-200",
};

const FRONT_CARD: ShowcaseCard = {
  code: "LJR-18",
  title: "Isolasi task per pemilik akun",
  lane: "In Progress",
  priorityLabel: "High",
  priorityTone: "bg-orange-500/20 text-orange-200",
};

export default function AuthCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [allowInteractive, setAllowInteractive] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 24, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 24, mass: 0.6 });

  const backX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const backY = useTransform(smoothY, [-1, 1], [-8, 8]);
  const midX = useTransform(smoothX, [-1, 1], [-20, 20]);
  const midY = useTransform(smoothY, [-1, 1], [-14, 14]);
  const frontX = useTransform(smoothX, [-1, 1], [-32, 32]);
  const frontY = useTransform(smoothY, [-1, 1], [-22, 22]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const finePointerQuery = window.matchMedia("(pointer: fine)");

    const updateCapability = () => {
      setAllowInteractive(
        desktopQuery.matches && finePointerQuery.matches && !shouldReduceMotion,
      );
    };

    updateCapability();
    desktopQuery.addEventListener("change", updateCapability);
    finePointerQuery.addEventListener("change", updateCapability);

    return () => {
      desktopQuery.removeEventListener("change", updateCapability);
      finePointerQuery.removeEventListener("change", updateCapability);
    };
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (!allowInteractive) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let time = 0;

    const targetPointer = { x: 0.5, y: 0.45 };
    const currentPointer = { x: 0.5, y: 0.45 };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const handleMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
      targetPointer.x = Math.min(1, Math.max(0, nx));
      targetPointer.y = Math.min(1, Math.max(0, ny));
    };

    container.addEventListener("pointermove", handleMove);

    const ribbons = [
      { baseAlpha: 0.14, hue: "234, 88, 12", speed: 0.008, amp: 56, yFactor: 0.38 },
      { baseAlpha: 0.1, hue: "251, 146, 60", speed: 0.006, amp: 74, yFactor: 0.54 },
      { baseAlpha: 0.08, hue: "148, 163, 184", speed: 0.0045, amp: 64, yFactor: 0.68 },
    ];

    const render = () => {
      if (document.hidden) {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      time += 1;
      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.06;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const px = currentPointer.x * width;
      const py = currentPointer.y * height;

      const glow = ctx.createRadialGradient(px, py, 16, px, py, Math.max(width, height) * 0.58);
      glow.addColorStop(0, "rgba(234, 88, 12, 0.20)");
      glow.addColorStop(0.45, "rgba(194, 65, 12, 0.07)");
      glow.addColorStop(1, "rgba(22, 25, 29, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      for (const ribbon of ribbons) {
        ctx.beginPath();
        const anchorY = height * ribbon.yFactor + (currentPointer.y - 0.5) * 90;
        const drift = time * ribbon.speed;

        ctx.moveTo(-40, anchorY);
        const steps = 6;
        for (let i = 0; i <= steps; i += 1) {
          const progress = i / steps;
          const x = -40 + (width + 80) * progress;
          const distToPointer = Math.abs(x - px) / Math.max(1, width);
          const pointerPull = Math.max(0, 1 - distToPointer * 1.6) * (py - anchorY) * 0.38;
          const wave =
            Math.sin(progress * Math.PI * 2.2 + drift) * ribbon.amp +
            Math.cos(progress * Math.PI * 3.5 - drift * 0.8) * (ribbon.amp * 0.35);
          const y = anchorY + wave + pointerPull;
          ctx.lineTo(x, y);
        }

        ctx.lineTo(width + 40, height + 40);
        ctx.lineTo(-40, height + 40);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, anchorY - ribbon.amp, 0, height);
        grad.addColorStop(0, `rgba(${ribbon.hue}, ${ribbon.baseAlpha})`);
        grad.addColorStop(1, "rgba(22, 25, 29, 0)");
        ctx.fillStyle = grad;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handleMove);
    };
  }, [allowInteractive]);

  const handleContainerPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!allowInteractive || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleContainerPointerLeave = () => {
    if (!allowInteractive) return;
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handleContainerPointerMove}
      onPointerLeave={handleContainerPointerLeave}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#16191d] bg-[radial-gradient(circle_at_24%_22%,rgba(194,65,12,0.22),transparent_56%)] p-8 text-zinc-100 lg:p-11"
    >
      {allowInteractive && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      <div className="relative z-10 flex items-center justify-between">
        <LajurLogo tone="light" />
        <span className="font-mono text-xs tracking-wider text-zinc-300 uppercase">
          Ruang Kerja Kanban
        </span>
      </div>

      <div className="relative z-10 my-10 flex flex-1 items-center justify-center">
        <div className="relative h-[300px] w-full max-w-[420px]">
          <motion.div
            style={allowInteractive ? { x: backX, y: backY } : undefined}
            className="absolute inset-x-4 top-2 grid grid-cols-2 gap-3 opacity-70"
          >
            {BACK_CARDS.map((item) => (
              <div
                key={item.code}
                className="rounded-xl border border-zinc-700/80 bg-[#1e232a] p-3.5 shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-zinc-300">
                    {item.code}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${item.priorityTone}`}
                  >
                    {item.priorityLabel}
                  </span>
                </div>
                <p className="text-xs font-medium text-zinc-200">{item.title}</p>
              </div>
            ))}
          </motion.div>

          <motion.div
            style={allowInteractive ? { x: midX, y: midY } : undefined}
            className="absolute top-20 right-2 left-8 rounded-xl border border-zinc-600/80 bg-[#222831] p-4 shadow-lg"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-xs text-zinc-300">
                {MID_CARD.code}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${MID_CARD.priorityTone}`}
              >
                {MID_CARD.priorityLabel}
              </span>
            </div>
            <p className="text-sm font-semibold text-zinc-100">
              {MID_CARD.title}
            </p>
            <p className="mt-2 text-xs text-zinc-300">Lajur: {MID_CARD.lane}</p>
          </motion.div>

          <motion.div
            style={allowInteractive ? { x: frontX, y: frontY } : undefined}
            className="absolute top-48 right-8 left-0 rounded-xl border border-orange-500/40 bg-[#272d37] p-5 shadow-2xl"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-orange-300">
                {FRONT_CARD.code}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-semibold ${FRONT_CARD.priorityTone}`}
              >
                {FRONT_CARD.priorityLabel}
              </span>
            </div>
            <p className="text-base font-semibold text-white">
              {FRONT_CARD.title}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-zinc-600/60 pt-3 text-xs text-zinc-300">
              <span>Lajur: {FRONT_CARD.lane}</span>
              <span className="font-mono text-orange-300">Tersimpan</span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="relative z-10 max-w-md space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Susun prioritas tanpa kehilangan jejak.
        </h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          Setiap papan tugas terhubung langsung ke akunmu. Pindahkan kartu antar
          lajur, cari tugas lebih cepat, dan lanjutkan pekerjaan kapan saja.
        </p>
      </div>
    </div>
  );
}
