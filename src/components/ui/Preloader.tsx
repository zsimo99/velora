"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BrandMark } from "./BrandMark";

interface PreloaderProps {
  /** The 3D house has loaded; the curtain waits for it. */
  ready: boolean;
}

const LONGEST_WAIT = 12000;

export function Preloader({ ready }: PreloaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  const readyRef = useRef(ready);
  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 950;

    const tick = (now: number) => {
      const elapsed = now - start;
      const done = readyRef.current || elapsed > LONGEST_WAIT;
      const ratio = Math.min(done ? 1 : 0.55, elapsed / duration);
      // Cubic ease-out for measured architectural cadence
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setVisible(false), 160);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="velora-preloader"
          initial={{ opacity: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.2 } }
              : { y: "-100%", transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] } }
          }
          aria-hidden="true"
          className="fixed inset-0 z-[150] flex flex-col items-center justify-between bg-obsidian px-8 py-12"
        >
          <div className="flex w-full max-w-6xl items-center justify-between text-[11px] tracking-[0.28em] uppercase text-muted">
            <span>VELORA ATELIER</span>
            <span>ZURICH · MILAN · NEW YORK</span>
          </div>

          <div className="flex flex-col items-center gap-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3.5 text-ivory"
            >
              <BrandMark className="h-8 w-8 text-champagne" />
              <span className="font-serif text-3xl tracking-[0.22em] font-light uppercase">
                Velora
              </span>
            </motion.div>

            <div className="w-56 sm:w-72">
              <div className="h-[1px] w-full overflow-hidden bg-sand/15">
                <div
                  className="h-full bg-gradient-to-r from-bronze via-champagne to-ivory transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] tracking-[0.25em] uppercase text-muted tabular-nums">
                <span>Spatial Composition</span>
                <span>{String(progress).padStart(2, "0")}%</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] tracking-[0.26em] uppercase text-muted/70">
            Architectural Interior Studio
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
