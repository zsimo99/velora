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

  return (
    <>
      <header className="page-header fixed inset-x-0 top-0 z-50 py-5 sm:py-6">
        <div className="page-x flex w-full items-center justify-between">
          {/* Studio Mark */}
          <a
            href="#hero"
            onClick={(e) => handleNavClick(e, "hero")}
            className="group inline-flex items-center gap-3 text-ivory"
            aria-label="VELORA Interior Design Studio Home"
            data-cursor="Home"
          >
            <BrandMark className="h-6 w-6 text-ivory transition-transform duration-500 group-hover:rotate-6 group-hover:text-champagne" />
            <span className="font-light text-[1.7rem] leading-none">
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
                      className={`relative py-2 text-base transition-colors duration-300 ${
                        isActive
                          ? "text-ivory"
                          : "text-ivory/75 hover:text-ivory"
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
                className="glass-pill rounded-full min-h-11 px-6 text-base text-ivory hover:border-champagne/60 hover:bg-champagne/10"
              >
                <span>Get in touch</span>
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
                      <span className="font-light text-4xl text-ivory">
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
                className="flex w-full items-center justify-center gap-2 rounded-full border border-champagne/40 bg-champagne/10 py-3.5 text-lg text-ivory"
              >
                <span>Start a project</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-center text-base text-sand/80">
                Studios in Zurich, Milan and New York
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

