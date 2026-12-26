"use client";

import React from "react";
import { NAV_SECTIONS } from "@/data/studio";

interface SectionRailProps {
  activeSection: string;
}

export function SectionRail({ activeSection }: SectionRailProps) {
  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside
      aria-label="Chapter progress"
      className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex xl:right-8"
    >
      {NAV_SECTIONS.map((section) => {
        const isActive = activeSection === section.id;
        return (
          <button
            key={section.id}
            type="button"
            onClick={() => handleJump(section.id)}
            aria-label={`Jump to ${section.label}`}
            aria-current={isActive ? "location" : undefined}
            className="group flex min-h-6 min-w-6 items-center justify-end gap-3 py-1 cursor-pointer"
          >
            <span
              className={`pointer-events-none text-[10px] tracking-[0.22em] uppercase transition-all duration-300 ${
                isActive
                  ? "translate-x-0 opacity-90 text-champagne"
                  : "translate-x-2 opacity-0 text-sand/60 group-hover:translate-x-0 group-hover:opacity-85 group-focus-visible:translate-x-0 group-focus-visible:opacity-85"
              }`}
            >
              {section.index} {section.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? "h-2.5 w-2.5 bg-ivory shadow-[0_0_12px_rgba(244,239,232,0.75)]"
                  : "h-1.5 w-1.5 border border-sand/45 bg-transparent group-hover:border-champagne group-hover:scale-125"
              }`}
            />
          </button>
        );
      })}
    </aside>
  );
}

