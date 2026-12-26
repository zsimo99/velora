"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string>("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateAvailability = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    updateAvailability();

    finePointer.addEventListener("change", updateAvailability);
    reducedMotion.addEventListener("change", updateAvailability);
    return () => {
      finePointer.removeEventListener("change", updateAvailability);
      reducedMotion.removeEventListener("change", updateAvailability);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !dotRef.current || !ringRef.current) return;

    const dot = dotRef.current;
    const ring = ringRef.current;

    const moveDotX = gsap.quickTo(dot, "x", { duration: 0.14, ease: "power3.out" });
    const moveDotY = gsap.quickTo(dot, "y", { duration: 0.14, ease: "power3.out" });
    const moveRingX = gsap.quickTo(ring, "x", { duration: 0.36, ease: "power3.out" });
    const moveRingY = gsap.quickTo(ring, "y", { duration: 0.36, ease: "power3.out" });

    const onMouseMove = (event: MouseEvent) => {
      setVisible(true);
      moveDotX(event.clientX);
      moveDotY(event.clientY);
      moveRingX(event.clientX);
      moveRingY(event.clientY);

      const target = event.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>("[data-cursor], a, button");
      if (interactive) {
        setActive(true);
        setLabel(interactive.getAttribute("data-cursor") ?? "");
      } else {
        setActive(false);
        setLabel("");
      }
    };

    const onMouseLeave = () => {
      setVisible(false);
      setActive(false);
      setLabel("");
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[120]">
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-[width,height,background-color,border-color,opacity] duration-300 ease-out flex items-center justify-center ${
          visible ? "opacity-100" : "opacity-0"
        } ${
          label
            ? "h-16 w-16 border-champagne/60 bg-obsidian/70 backdrop-blur-md"
            : active
              ? "h-11 w-11 border-champagne/70 bg-champagne/10"
              : "h-7 w-7 border-sand/35 bg-transparent"
        }`}
      >
        {label ? (
          <span className="text-[10px] font-medium tracking-[0.2em] uppercase text-sand">
            {label}
          </span>
        ) : null}
      </div>
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-champagne transition-opacity duration-200 ${
          visible && !label ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

