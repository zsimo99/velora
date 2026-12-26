"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { NAV_SECTIONS } from "@/data/studio";
import { BrandMark } from "../ui/BrandMark";
import { MagneticButton } from "../ui/MagneticButton";

interface NavbarProps {
  activeSection: string;
  onOpenContact: () => void;
}

const PRIMARY_LINKS = NAV_SECTIONS.filter((item) => item.id !== "contact");

export function Navbar({ activeSection, onOpenContact }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 48);
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, y / docHeight) : 0);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,padding,backdrop-filter] duration-500 ${
          scrolled
            ? "bg-obsidian/75 border-b border-champagne/12 backdrop-blur-xl py-3.5"
            : "bg-transparent border-b border-transparent py-6"
        }`}
      >
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-14">
          {/* Studio Mark */}
          <a
            href="#hero"
            onClick={(e) => handleNavClick(e, "hero")}
            className="group inline-flex items-center gap-3 text-ivory"
            aria-label="VELORA Interior Design Studio Home"
            data-cursor="Home"
          >
            <BrandMark className="h-6 w-6 text-ivory transition-transform duration-500 group-hover:rotate-6 group-hover:text-champagne" />
            <span className="font-sans text-[15px] font-medium tracking-[0.22em] uppercase">
              Velora
            </span>
          </a>

          {/* Editorial Center Navigation */}
          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-8 lg:gap-11">
              {PRIMARY_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleNavClick(e, item.id)}
                      className={`relative py-2 text-[13px] tracking-[0.14em] uppercase transition-colors duration-300 ${
                        isActive
                          ? "text-ivory"
                          : "text-sand/65 hover:text-ivory"
                      }`}
                    >
                      {item.label}
                      {isActive ? (
                        <motion.span
                          layoutId="nav-active-indicator"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-x-0 -bottom-0.5 mx-auto h-[1px] w-full bg-champagne"
                        />
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right CTA & Mobile Menu Button */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <MagneticButton
                onClick={onOpenContact}
                cursorLabel="Inquire"
                className="glass-pill rounded-full px-5 py-2.5 text-[13px] font-normal tracking-[0.06em] text-ivory hover:border-champagne/60 hover:bg-champagne/10"
              >
                <span>Get in Touch</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </MagneticButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sand/20 bg-obsidian/60 text-ivory backdrop-blur-md transition-colors hover:border-champagne/60 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Hairline Scroll Progress */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-transparent"
        >
          <div
            className="h-full origin-left bg-gradient-to-r from-bronze via-champagne to-sand/90"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      {/* Mobile Full-Screen Architectural Menu */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-obsidian/96 px-8 pt-28 pb-10 backdrop-blur-2xl md:hidden"
          >
            <nav aria-label="Mobile">
              <ul className="flex flex-col gap-5">
                {NAV_SECTIONS.map((item, idx) => (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx, duration: 0.35 }}
                  >
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleNavClick(e, item.id)}
                      className="flex items-baseline gap-4 border-b border-sand/10 pb-4"
                    >
                      <span className="text-xs tracking-[0.25em] text-champagne/80">
                        {item.index}
                      </span>
                      <span className="font-serif text-4xl font-light text-ivory">
                        {item.label}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenContact();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-champagne/40 bg-champagne/10 py-3.5 text-sm tracking-[0.12em] uppercase text-ivory"
              >
                <span>Begin a Project</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-center text-xs tracking-[0.22em] uppercase text-muted">
                Zurich · Milan · New York
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

