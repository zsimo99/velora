"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BrandMark } from "./BrandMark";

interface PreloaderProps {
  /** The 3D house has loaded; the aperture shutters wait for it. */
  ready: boolean;
}

const LONGEST_WAIT = 12000;

function stageCaption(progress: number): string {
  if (progress < 34) return "Calibrating 2700K coves";
  if (progress < 72) return "Honing travertine surfaces";
  return "Opening the Hearth Salon";
}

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
    const duration = 1050;

    const tick = (now: number) => {
      const elapsed = now - start;
      const done = readyRef.current || elapsed > LONGEST_WAIT;
      const ratio = Math.min(done ? 1 : 0.62, elapsed / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setVisible(false), 200);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const shutterEase: [number, number, number, number] = [0.76, 0, 0.24, 1];

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="velora-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: prefersReducedMotion ? 0 : 1,
            transition: { duration: prefersReducedMotion ? 0.25 : 0.95 },
          }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[150] overflow-hidden"
        >
          {/* Top Architectural Shutter */}
          <motion.div
            initial={{ y: "0%" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { y: "-100%", transition: { duration: 0.9, ease: shutterEase } }
            }
            className="absolute inset-x-0 top-0 h-1/2 bg-obsidian"
          >
            <div className="page-x flex items-center justify-between pt-8 font-mono text-[0.68rem] tracking-[0.22em] text-sand/65 uppercase">
              <span>Atelier Velora · Est. 2014</span>
              <span>47°22&apos;N 8°32&apos;E · Zurich</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-champagne/40 to-transparent" />
          </motion.div>

          {/* Bottom Architectural Shutter */}
          <motion.div
            initial={{ y: "0%" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { y: "100%", transition: { duration: 0.9, ease: shutterEase } }
            }
            className="absolute inset-x-0 bottom-0 h-1/2 bg-obsidian"
          >
            <div className="page-x absolute inset-x-0 bottom-8 flex items-center justify-between font-mono text-[0.68rem] tracking-[0.22em] text-sand/55 uppercase">
              <span>Zurich · Milan · New York</span>
              <span>Spatial Monograph</span>
            </div>
          </motion.div>

          {/* Centered Architectural Aperture Emblem & Wordmark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 1.04,
              transition: { duration: 0.35, ease: "easeOut" },
            }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full flex-col items-center justify-center px-6"
          >
            <div className="flex flex-col items-center">
              <BrandMark className="h-11 w-11 text-champagne" />

              <span className="mt-4 font-display text-5xl leading-none tracking-[0.14em] text-ivory sm:text-7xl">
                VELORA
              </span>

              <div className="mt-7 w-64 sm:w-80">
                <div className="h-[1.5px] w-full overflow-hidden bg-champagne/18">
                  <div
                    className="h-full bg-gradient-to-r from-bronze via-gilt to-flame transition-[width] duration-75"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[0.66rem] tracking-[0.2em] text-sand/75 uppercase">
                    {stageCaption(progress)}
                  </span>
                  <span className="font-display italic text-2xl leading-none text-gilt tabular-nums">
                    {String(progress).padStart(2, "0")}%
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
