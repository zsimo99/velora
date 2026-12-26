"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Eye, Menu, Moon, Sun, Sunset, X } from "lucide-react";
import { ROOM_TELEMETRY } from "@/data/house";
import { NAV_SECTIONS } from "@/data/studio";
import type { AtmosphereMode } from "@/three/materials";
import { BrandMark } from "../ui/BrandMark";
import { MagneticButton } from "../ui/MagneticButton";

interface NavbarProps {
  activeSection: string;
  chapter: number;
  atmosphere: AtmosphereMode;
  cinema: boolean;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onToggleCinema: () => void;
  onOpenContact: () => void;
}

const PRIMARY_LINKS = NAV_SECTIONS.filter((item) => item.id !== "contact");

const ATMOSPHERE_OPTIONS: {
  id: AtmosphereMode;
  label: string;
  icon: typeof Sunset;
}[] = [
  { id: "dusk", label: "Dusk", icon: Sunset },
  { id: "nocturne", label: "Nocturne", icon: Moon },
  { id: "dawn", label: "Dawn", icon: Sun },
];

export function Navbar({
  activeSection,
  chapter,
  atmosphere,
  cinema,
  onChangeAtmosphere,
  onToggleCinema,
  onOpenContact,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const room = ROOM_TELEMETRY[chapter];

  return (
    <>
      <header className="page-header cinema-fade fixed inset-x-0 top-0 z-50 py-4 sm:py-5">
        <div className="page-x flex w-full items-center justify-between gap-4">
          {/* Left: Atelier Brand Mark + Live Room Whisper */}
          <div className="flex items-center gap-4">
            <a
              href="#hero"
              onClick={(e) => handleNavClick(e, "hero")}
              className="group inline-flex items-center gap-2.5 text-ivory"
              aria-label="VELORA Architectural Atelier Home"
              data-cursor="HOME"
            >
              <BrandMark className="h-6 w-6 text-champagne transition-transform duration-500 group-hover:scale-105 group-hover:text-gilt" />
              <span className="font-display text-[1.75rem] leading-none tracking-[0.06em] text-ivory">
                VELORA
              </span>
            </a>

            <div
              aria-hidden="true"
              className="hidden h-4 w-px bg-champagne/25 xl:block"
            />
            <span className="hidden font-mono text-[0.68rem] tracking-[0.2em] text-sand/75 uppercase xl:inline-flex xl:items-center xl:gap-2">
              <span className="text-champagne">{room.code}</span>
              <span>{room.name}</span>
            </span>
          </div>

          {/* Center: Smoked Architectural Glass Navigation Rail */}
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="glass-pill flex items-center gap-1 rounded-full px-2 py-1.5">
              {PRIMARY_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleNavClick(e, item.id)}
                      className={`relative inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors duration-300 ${
                        isActive
                          ? "text-ivory"
                          : "text-sand/70 hover:text-ivory"
                      }`}
                    >
                      <span className="font-mono text-[0.62rem] text-champagne/80">
                        {item.index}
                      </span>
                      <span className="tracking-[0.02em]">{item.label}</span>
                      {isActive ? (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 -z-10 rounded-full border border-champagne/35 bg-champagne/12"
                        />
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: Live 3D Atmosphere Switcher, Cinema Toggle & Commission CTA */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Live Lighting Atmosphere Switcher */}
            <div
              role="group"
              aria-label="3D house lighting atmosphere"
              className="glass-pill hidden items-center rounded-full p-1 md:inline-flex"
            >
              {ATMOSPHERE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = atmosphere === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeAtmosphere(option.id)}
                    aria-pressed={active}
                    data-cursor={option.label.toUpperCase()}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 font-mono text-[0.66rem] tracking-[0.14em] uppercase transition-all duration-300 cursor-pointer ${
                      active
                        ? "bg-champagne/20 text-gilt shadow-[inset_0_0_0_1px_rgba(235,208,167,0.4)]"
                        : "text-sand/65 hover:text-ivory"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden 2xl:inline">{option.label}</span>
                    <span className="2xl:sr-only">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Unobstructed 3D Cinema Mode Button */}
            <button
              type="button"
              onClick={onToggleCinema}
              aria-label="Hide interface for pure 3D architecture view"
              aria-pressed={cinema}
              title="Pure 3D view (H)"
              data-cursor="3D"
              className="glass-pill hidden h-10 w-10 items-center justify-center rounded-full text-sand/80 transition-colors hover:border-champagne/60 hover:text-gilt sm:inline-flex cursor-pointer"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="hidden sm:block">
              <MagneticButton
                onClick={onOpenContact}
                cursorLabel="INQUIRE"
                className="glass-pill min-h-10 rounded-full px-5 font-mono text-xs tracking-[0.18em] text-ivory uppercase hover:border-gilt/70 hover:bg-champagne/14"
              >
                <span>Commission</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              </MagneticButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-champagne/25 bg-obsidian/70 text-ivory backdrop-blur-md transition-colors hover:border-champagne/60 lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Architectural Menu */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-obsidian/96 px-7 pt-24 pb-9 backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Mobile">
              <ul className="flex flex-col gap-3">
                {NAV_SECTIONS.map((item, idx) => (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * idx, duration: 0.35 }}
                  >
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleNavClick(e, item.id)}
                      className="flex items-baseline justify-between border-b border-champagne/12 py-3.5"
                    >
                      <span className="font-display text-4xl text-ivory">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs tracking-[0.2em] text-champagne">
                        {item.index} · {ROOM_TELEMETRY[idx].name}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <div className="space-y-5">
              {/* Mobile Atmosphere Selector */}
              <div>
                <p className="spec-label mb-2.5">Lighting Atmosphere</p>
                <div
                  role="group"
                  aria-label="3D house lighting atmosphere"
                  className="grid grid-cols-3 gap-2"
                >
                  {ATMOSPHERE_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const active = atmosphere === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => onChangeAtmosphere(option.id)}
                        aria-pressed={active}
                        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border font-mono text-xs tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                          active
                            ? "border-gilt bg-champagne/20 text-ivory"
                            : "border-champagne/20 text-sand/75"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenContact();
                }}
                className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-ivory font-mono text-xs font-medium tracking-[0.2em] text-obsidian uppercase transition-colors hover:bg-champagne cursor-pointer"
              >
                <span>Commission a Residence</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-center font-mono text-xs tracking-[0.2em] text-sand/65 uppercase">
                Zurich · Milan · New York
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
