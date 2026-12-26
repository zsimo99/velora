"use client";

import React from "react";
import { ArrowRight, ArrowUp, ArrowUpRight, Box, Flower2, Layers } from "lucide-react";
import {
  HERO_STATS,
  PROCESS_PHASES,
  PROJECTS,
  SERVICES,
  STUDIO_CONTACT,
  type ProjectItem,
} from "@/data/studio";
import { CHAPTERS } from "@/three/route";
import { MagneticButton } from "../ui/MagneticButton";

interface HouseChaptersProps {
  chapter: number;
  step: number;
  onOpenContact: (scope?: string) => void;
  onSelectProject: (project: ProjectItem) => void;
}

const SERVICE_ICONS = { compass: Box, layers: Layers, sparkles: Flower2 };
const HEADING = "font-serif font-light leading-[1.02] tracking-[-0.015em] text-ivory text-shadow-house";
const PILL =
  "glass-pill rounded-full px-6 py-3.5 text-sm text-ivory hover:border-champagne/60 hover:bg-champagne/10";

const goTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

/** One stop on the walk: a tall scroll area whose text stays put while the camera moves. */
function Chapter({
  index,
  label,
  className = "",
  children,
}: {
  index: number;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { id, height } = CHAPTERS[index];
  return (
    <section id={id} aria-label={label} className="relative" style={{ height: `${height * 100}svh` }}>
      <div
        data-chapter-text
        className={`sticky top-0 mx-auto flex h-svh w-full max-w-[1440px] flex-col px-6 pt-28 pb-10 sm:px-10 lg:px-14 lg:pr-28 ${className}`}
      >
        {children}
      </div>
    </section>
  );
}

export function HouseChapters({ chapter, step, onOpenContact, onSelectProject }: HouseChaptersProps) {
  const project = PROJECTS[chapter === 3 ? step : chapter > 3 ? PROJECTS.length - 1 : 0];
  const phase = chapter === 4 ? step : chapter > 4 ? PROCESS_PHASES.length - 1 : 0;

  const goToProject = (i: number) => {
    const section = document.getElementById("projects");
    if (!section) return;
    const { hold } = CHAPTERS[3];
    const screens = ((i + 0.6) / PROJECTS.length) * hold;
    window.scrollTo({ top: section.offsetTop + screens * window.innerHeight, behavior: "smooth" });
  };

  return (
    <main id="main-content" tabIndex={-1} className="relative z-10 outline-none">
      <Chapter index={0} label="Living room: welcome" className="justify-between">
        <div className="mt-auto mb-9 max-w-xl sm:my-auto">
          <h1 className={`${HEADING} text-[clamp(3.4rem,7vw,6.6rem)]`}>
            Interior
            <br />
            Design Studio
          </h1>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-sand/90">
            We design timeless interiors that blend aesthetics, comfort, and function.
          </p>
          <div className="mt-9">
            <MagneticButton onClick={() => goTo("projects")} cursorLabel="Projects" className={PILL}>
              <span>Explore Projects</span>
              <ArrowUpRight className="h-4 w-4 text-champagne" aria-hidden="true" />
            </MagneticButton>
          </div>
        </div>
        <div className="flex items-end justify-between gap-6">
          <dl className="flex items-center gap-5 sm:gap-9">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col border-sand/20 not-first:border-l not-first:pl-5 sm:not-first:pl-9">
                <dt className="text-xs text-sand/75">{stat.label}</dt>
                <dd className="order-first text-xl font-medium text-ivory">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={() => goTo("about")}
            className="hidden cursor-pointer flex-col items-center gap-3 text-xs text-sand/85 hover:text-ivory sm:flex"
          >
            <span className="flex h-10 w-6 justify-center rounded-full border border-sand/45 p-1.5">
              <span className="scroll-bead h-2 w-1 rounded-full bg-champagne" />
            </span>
            Scroll to walk in
          </button>
        </div>
      </Chapter>

      <Chapter index={1} label="Dining room: about us" className="justify-end sm:justify-center">
        <div className="max-w-md">
          <p className="text-sm text-champagne">About us</p>
          <h2 className={`${HEADING} mt-4 text-[clamp(2.6rem,4.8vw,4.5rem)]`}>
            Designing Spaces for Better Living
          </h2>
          <p className="mt-6 text-base leading-relaxed text-sand/90">
            We create interior spaces that reflect your personality, enhance well-being, and bring
            everyday life to a higher level.
          </p>
          <div className="mt-8">
            <MagneticButton
              onClick={() => goTo("services")}
              aria-label="Walk on to our services"
              cursorLabel="Kitchen"
              className="glass-pill h-14 w-14 rounded-full text-ivory hover:border-champagne/60"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
          </div>
        </div>
      </Chapter>

      <Chapter index={2} label="Kitchen: our services" className="justify-between gap-6 max-sm:pt-24">
        <div className="text-center">
          <p className="text-sm text-champagne">Our services</p>
          <h2 className={`${HEADING} mt-3 text-[clamp(2.2rem,4.2vw,4rem)]`}>Full-Service Interior Design</h2>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-5" role="list">
          {SERVICES.map((service, i) => {
            const Icon = SERVICE_ICONS[service.icon];
            return (
              <li
                key={service.id}
                className={`service-card ${chapter >= 2 ? "is-shown" : ""}`}
                style={{ transitionDelay: `${i * 130}ms` }}
              >
                <button
                  type="button"
                  onClick={() => onOpenContact(service.title)}
                  data-cursor="Inquire"
                  className="glass-card flex h-full w-full cursor-pointer items-center gap-4 rounded-2xl p-4 text-left sm:flex-col sm:p-7 sm:text-center"
                >
                  <Icon className="h-7 w-7 shrink-0 text-ivory" strokeWidth={1.2} aria-hidden="true" />
                  <span>
                    <span className="block text-base font-medium text-ivory">{service.title}</span>
                    <span className="mt-1.5 block text-sm leading-relaxed text-sand/85">{service.tagline}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Chapter>

      <Chapter index={3} label="Gallery: selected projects" className="justify-end">
        <h2 className="sr-only">Selected projects</h2>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div key={project.id} className="step-in max-w-lg" aria-live="polite">
            <p className="text-sm text-champagne">
              {project.location}, {project.year}
            </p>
            <h3 className={`${HEADING} mt-2 text-[clamp(2.4rem,4.4vw,4.2rem)]`}>{project.title}</h3>
            <div className="mt-6">
              <MagneticButton onClick={() => onSelectProject(project)} cursorLabel="Open" className={PILL}>
                <span>View project</span>
                <ArrowUpRight className="h-4 w-4 text-champagne" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>
          <div className="flex gap-2">
            {PROJECTS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => goToProject(i)}
                aria-label={`Walk to ${p.title}`}
                aria-current={p.id === project.id ? "true" : undefined}
                className="group cursor-pointer py-3"
              >
                <span
                  className={`block h-0.5 w-10 transition-colors duration-300 ${
                    p.id === project.id ? "bg-ivory" : "bg-sand/30 group-hover:bg-sand/70"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </Chapter>

      <Chapter index={4} label="Arch room: our process" className="justify-end sm:justify-center">
        <div className="max-w-sm">
          <p className="text-sm text-champagne">Our process</p>
          <h2 className={`${HEADING} mt-4 text-[clamp(2.4rem,4.4vw,4.2rem)]`}>From first visit to handover</h2>
          <ol className="mt-8 space-y-1" role="list">
            {PROCESS_PHASES.map((p, i) => (
              <li
                key={p.id}
                aria-current={i === phase ? "step" : undefined}
                className={`border-l pl-5 transition-colors duration-500 ${
                  i === phase ? "border-champagne" : "border-sand/20"
                }`}
              >
                <h3
                  className={`py-1.5 text-lg transition-colors duration-500 ${
                    i === phase ? "text-ivory" : "text-sand/65"
                  }`}
                >
                  {p.title}
                </h3>
                <div className={`step-body ${i === phase ? "is-open" : ""}`}>
                  <p className="overflow-hidden text-sm leading-relaxed text-sand/90">
                    {p.subtitle}. {p.deliverables.join(", ")}.
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Chapter>

      <Chapter index={5} label="Terrace: contact" className="justify-between">
        <div className="my-auto max-w-xl">
          <h2 className={`${HEADING} text-[clamp(3rem,6.4vw,6rem)]`}>
            Let&apos;s Design
            <br />
            Your Space
          </h2>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-sand/90">
            Tell us about your home, and we will walk through it together.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <MagneticButton
              onClick={() => onOpenContact()}
              cursorLabel="Begin"
              className="rounded-full bg-ivory px-8 py-4 text-sm font-medium text-obsidian hover:bg-champagne"
            >
              <span>Start a project</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <a href={`mailto:${STUDIO_CONTACT.email}`} className="py-3 text-sm text-ivory underline decoration-sand/40 underline-offset-4 hover:decoration-champagne">
              {STUDIO_CONTACT.email}
            </a>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-sand/20 pt-5 text-sm text-sand/85">
          <a href={`tel:${STUDIO_CONTACT.phone.replace(/\s+/g, "")}`} className="py-1 hover:text-ivory">
            {STUDIO_CONTACT.phone}
          </a>
          <span>{STUDIO_CONTACT.studios.join(", ")}</span>
          <ul className="flex flex-wrap gap-x-5" role="list">
            {STUDIO_CONTACT.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer" className="inline-block py-1 hover:text-ivory">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => goTo("hero")} className="inline-flex cursor-pointer items-center gap-2 py-1 hover:text-ivory">
            Walk back to the start
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </footer>
      </Chapter>
    </main>
  );
}
