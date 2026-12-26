"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

interface BaseProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  cursorLabel?: string;
}

type ButtonProps = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type AnchorProps = BaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export type MagneticButtonProps = ButtonProps | AnchorProps;

export function MagneticButton(props: MagneticButtonProps) {
  const {
    children,
    className = "",
    strength = 0.24,
    cursorLabel,
    ...rest
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.45 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.45 });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);
    x.set(relX * strength);
    y.set(relY * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const interactiveClasses =
    "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden transition-[border-color,color,background-color,transform] duration-300 ease-out active:scale-[0.97] cursor-pointer";

  return (
    <motion.div
      ref={containerRef}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-flex"
    >
      {"href" in props && props.href !== undefined ? (
        <a
          {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
          href={props.href}
          data-cursor={cursorLabel ?? "Explore"}
          className={`${interactiveClasses} ${className}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-champagne/18 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
          />
          <span className="relative z-10 inline-flex items-center gap-2.5">
            {children}
          </span>
        </a>
      ) : (
        <button
          type={(rest as React.ButtonHTMLAttributes<HTMLButtonElement>).type ?? "button"}
          {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
          data-cursor={cursorLabel ?? "Open"}
          className={`${interactiveClasses} ${className}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-champagne/18 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
          />
          <span className="relative z-10 inline-flex items-center gap-2.5">
            {children}
          </span>
        </button>
      )}
    </motion.div>
  );
}

