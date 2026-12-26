"use client";

import React from "react";
import { Box, Flower2, Layers } from "lucide-react";
import { PRINCIPLES } from "@/data/house";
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
import { walkTo } from "./scroll";

interface HouseChaptersProps {
  chapter: number;
  step: number;
  onOpenContact: (scope?: string) => void;
  onSelectProject: (project: ProjectItem) => void;
}

const SERVICE_ICONS = { compass: Box, layers: Layers, sparkles: Flower2 };
/** "Volume & Acoustic Proportions, 3D Studies" reads as a sentence, not a list of titles. */
const inSentence = (items: string[]) =>
  items.join(", ").replace(/\b[A-Z][a-z]+/g, (word) => word.toLowerCase()).replaceAll("&", "and");
const PILL =
  "glass-pill min-h-12 whitespace-nowrap rounded-full px-7 text-base text-ivory hover:border-ivory/70 hover:bg-ivory/10";
const SOLID = "min-h-14 whitespace-nowrap rounded-full bg-ivory px-9 text-lg text-obsidian hover:bg-champagne";

/** One stop on the walk: a tall scroll area whose content stays put while the camera moves. */
function Chapter({ index, children }: { index: number; children: React.ReactNode }) {
  const { id, height, room, topic } = CHAPTERS[index];
  return (
    <section id={id} aria-label={`${room}: ${topic}`} className="relative" style={{ height: `${height * 100}svh` }}>
      <div
        data-chapter-text
        className="page-x sticky top-0 flex h-svh w-full flex-col justify-end pt-24 pb-7 sm:justify-between sm:pt-28 sm:pb-11"
      >
        {children}
      </div>
    </section>
  );
}

export function HouseChapters({ chapter, step, onOpenContact, onSelectProject }: HouseChaptersProps) {
  // Rooms behind the visitor rest on their last step, rooms ahead on their first
  const stepIn = (i: number) => (chapter === i ? step : chapter > i ? CHAPTERS[i].steps - 1 : 0);
  const beat = stepIn(1);
  const service = stepIn(2);
  const project = PROJECTS[stepIn(3)];
  const phase = stepIn(4);

  return (
    <main id="main-content" tabIndex={-1} className="relative z-10 outline-none">
      <Chapter index={0}>
        <h1 className="display-xl">
          Interior
          <br />
          Design Studio
        </h1>
        <div className="mt-6 flex flex-col gap-7 sm:mt-0 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:gap-10">
            <p className="lede max-w-[21em]">
              We design timeless interiors that blend aesthetics, comfort, and function.
            </p>
            <MagneticButton onClick={() => walkTo(3)} cursorLabel="Gallery" className={PILL}>
              See our projects
            </MagneticButton>
          </div>
          <dl className="flex gap-8 sm:gap-10">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <dt className="text-[15px] text-sand">{stat.label}</dt>
                <dd className="order-first font-light text-4xl leading-none text-ivory lg:text-5xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Chapter>

      <Chapter index={1}>
        <h2 className="display-l max-w-[9em]">Designing Spaces for Better Living</h2>
        <div className="beats mt-6 sm:mt-0">
          <div className={`beat ${beat === 0 ? "is-on" : ""}`} aria-hidden={beat !== 0} inert={beat !== 0}>
            <div className="flex flex-col items-start gap-7 lg:flex-row lg:items-end lg:justify-between">
              <p className="lede max-w-[31em]">
                We create interior spaces that reflect your personality, enhance well-being, and bring
                everyday life to a higher level.
              </p>
              <MagneticButton onClick={() => walkTo(4)} cursorLabel="Studio" className={PILL}>
                How we work
              </MagneticButton>
            </div>
          </div>
          <div className={`beat ${beat === 1 ? "is-on" : ""}`} aria-hidden={beat !== 1}>
            <ul className="grid gap-4 sm:grid-cols-3 sm:gap-10" role="list">
              {PRINCIPLES.map((p) => (
                <li key={p.title}>
                  <h3 className="display-s">{p.title}</h3>
                  <p className="body mt-1.5 sm:mt-3">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Chapter>

      <Chapter index={2}>
        <h2 className="display-l max-w-[8em]">Full-Service Interior Design</h2>
        <ul className="mt-6 flex flex-col gap-2.5 sm:mt-0 sm:flex-row sm:items-end sm:gap-4" role="list">
          {SERVICES.map((s, i) => {
            const Icon = SERVICE_ICONS[s.icon];
            const on = i === service;
            return (
              <li key={s.id} className={`service-panel ${on ? "is-on" : ""}`}>
                <h3>
                  <button
                    type="button"
                    onClick={() => walkTo(2, i)}
                    aria-expanded={on}
                    className="flex w-full cursor-pointer items-center gap-4 p-5 text-left sm:p-7"
                  >
                    <Icon className="h-7 w-7 shrink-0" strokeWidth={1.2} aria-hidden="true" />
                    <span className="text-xl leading-tight lg:text-2xl">{s.title}</span>
                  </button>
                </h3>
                <div className="service-body" inert={!on}>
                  <div className="overflow-hidden">
                    <div className="service-copy px-5 pb-5 sm:px-7 sm:pb-7">
                      <p className="body max-w-[34em]">{s.tagline}</p>
                      <p className="body mt-3 hidden max-w-[34em] text-sand/85 lg:block">You get: {inSentence(s.deliverables)}.</p>
                      <button
                        type="button"
                        onClick={() => onOpenContact(s.title)}
                        className="mt-4 cursor-pointer py-1 text-base text-ivory underline decoration-ivory/40 underline-offset-[6px] hover:decoration-ivory"
                      >
                        Ask about {s.title.toLowerCase()}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Chapter>

      <Chapter index={3}>
        <h2 className="sr-only">Selected projects</h2>
        <div className="mt-auto">
          <div key={project.id} className="step-in" aria-live="polite">
            <h3 className="display-l">{project.title}</h3>
            <div className="mt-4 grid gap-5 sm:mt-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] lg:items-end lg:gap-14">
              <p className="body max-lg:line-clamp-3">{project.summary}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-base">
                <dt className="text-sand/75">Place</dt>
                <dd className="text-ivory">{project.location}, {project.year}</dd>
                <dt className="text-sand/75">Size</dt>
                <dd className="text-ivory">{project.area}</dd>
                <dt className="text-sand/75 max-sm:hidden">Materials</dt>
                <dd className="text-ivory max-sm:hidden">{project.materials.slice(0, 3).join(", ")}</dd>
              </dl>
              <MagneticButton onClick={() => onSelectProject(project)} cursorLabel="Open" className={PILL}>
                View project
              </MagneticButton>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-2 sm:mt-8 sm:gap-4">
            {PROJECTS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => walkTo(3, i)}
                aria-label={`Walk to ${p.title}`}
                aria-current={p.id === project.id ? "true" : undefined}
                className={`step-tab ${p.id === project.id ? "is-on" : ""}`}
              >
                <span className="max-lg:sr-only">{p.title}</span>
              </button>
            ))}
          </div>
        </div>
      </Chapter>

      <Chapter index={4}>
        <h2 className="display-l max-w-[7em]">From first visit to handover</h2>
        <ol className="mt-6 grid gap-1 sm:mt-0 sm:grid-cols-4 sm:gap-6" role="list">
          {PROCESS_PHASES.map((p, i) => (
            <li key={p.id} aria-current={i === phase ? "step" : undefined} className={`phase ${i === phase ? "is-on" : ""} ${i < phase ? "is-past" : ""}`}>
              <h3>
                <button type="button" onClick={() => walkTo(4, i)} className="flex w-full cursor-pointer items-baseline justify-between gap-3 py-2 text-left sm:block sm:pt-5">
                  <span className="display-s block">
                    {i + 1}. {p.title}
                  </span>
                  <span className="block text-[15px] text-sand sm:mt-1">{p.duration.replace(/Weeks 0?(\d+) — 0?(\d+)/, "Weeks $1 to $2")}</span>
                </button>
              </h3>
              <p className="phase-copy body">
                {p.subtitle}. You get: {inSentence(p.deliverables)}.
              </p>
            </li>
          ))}
        </ol>
      </Chapter>

      <Chapter index={5}>
        <h2 className="display-xl">
          Let&apos;s Design
          <br />
          Your Space
        </h2>
        <div className="mt-6 sm:mt-0">
          <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:gap-10">
            <MagneticButton onClick={() => onOpenContact()} cursorLabel="Write" className={SOLID}>
              Start a project
            </MagneticButton>
            <p className="lede max-w-[24em]">Tell us about your home, and we will walk through it together.</p>
          </div>
          <footer className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 text-base text-sand sm:mt-12">
            <p className="leading-relaxed">
              <a href={`mailto:${STUDIO_CONTACT.email}`} className="block text-ivory hover:underline">{STUDIO_CONTACT.email}</a>
              <a href={`tel:${STUDIO_CONTACT.phone.replace(/\s+/g, "")}`} className="block hover:text-ivory">{STUDIO_CONTACT.phone}</a>
            </p>
            <p className="max-sm:hidden">Studios in {STUDIO_CONTACT.studios.slice(0, 2).join(", ")} and {STUDIO_CONTACT.studios[2]}</p>
            <ul className="flex flex-wrap gap-x-5" role="list">
              {STUDIO_CONTACT.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="inline-block py-1 hover:text-ivory">{s.label}</a>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => walkTo(0)} className="cursor-pointer py-1 hover:text-ivory">
              Walk back to the entrance
            </button>
          </footer>
        </div>
      </Chapter>
    </main>
  );
}
