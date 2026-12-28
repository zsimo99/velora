"use client";

import React from "react";
import Image from "next/image";
import { ArrowUp, ArrowUpRight, Compass, Layers, Sparkles } from "lucide-react";
import { PRINCIPLES, ROOM_TELEMETRY } from "@/data/house";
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

const SERVICE_ICONS = {
  compass: Compass,
  layers: Layers,
  sparkles: Sparkles,
};

const PILL =
  "glass-pill min-h-12 whitespace-nowrap rounded-full px-7 font-mono text-xs tracking-[0.18em] text-ivory uppercase hover:border-gilt/80 hover:bg-champagne/14";
const SOLID =
  "min-h-14 whitespace-nowrap rounded-full bg-ivory px-9 font-mono text-xs font-medium tracking-[0.2em] text-obsidian uppercase shadow-[0_12px_40px_rgba(235,208,167,0.22)] hover:bg-gilt";

/** One stop on the walk: a tall scroll zone whose editorial layout stays pinned while the 3D camera glides. */
function Chapter({ index, children }: { index: number; children: React.ReactNode }) {
  const { id, height } = CHAPTERS[index];
  const meta = ROOM_TELEMETRY[index];
  return (
    <section
      id={id}
      aria-label={`${meta.name}: ${meta.subtitle}`}
      className="relative"
      style={{ height: `${height * 100}svh` }}
    >
      <div
        data-chapter-text
        className="page-x cinema-fade sticky top-0 flex h-svh w-full flex-col justify-end pt-24 pb-6 sm:justify-between sm:pt-28 sm:pb-10 phone:max-w-lg phone:justify-end phone:pt-20 phone:pb-6"
      >
        {children}
      </div>
    </section>
  );
}

export function HouseChapters({
  chapter,
  step,
  onOpenContact,
  onSelectProject,
}: HouseChaptersProps) {
  const stepIn = (i: number) =>
    chapter === i ? step : chapter > i ? CHAPTERS[i].steps - 1 : 0;
  const beat = stepIn(1);
  const service = stepIn(2);
  const project = PROJECTS[stepIn(3)];
  const phaseIndex = stepIn(4);
  const activePhase = PROCESS_PHASES[phaseIndex];

  return (
    <main id="main-content" tabIndex={-1} className="relative z-10 outline-none">
      {/* 01 — HEARTH SALON (ENTRANCE) */}
      <Chapter index={0}>
        <div className="max-w-[min(100%,46rem)] sm:max-w-[66%]">
          <p className="eyebrow mb-3 flex items-center gap-3 sm:mb-4">
            <span>01 / Hearth Salon</span>
            <span aria-hidden="true" className="hidden h-px w-8 bg-champagne/45 sm:inline-block phone:hidden" />
            <span className="hidden text-sand/70 sm:inline phone:hidden">Zurich · Milan · New York</span>
          </p>
          <h1 className="display-xl">
            Spaces Shaped
            <br />
            by <em className="editorial-italic">Quiet Light</em>
          </h1>
        </div>

        <div className="mt-6 flex flex-col gap-6 sm:mt-0 phone:mt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8">
            <p className="lede max-w-[34ch] phone:hidden">
              Monolithic stone, smoked walnut, and calibrated twilight — residential
              architecture conceived as a living sanctuary.
            </p>
            <MagneticButton
              onClick={() => walkTo(3)}
              cursorLabel="WORKS"
              className={PILL}
            >
              <span>Explore Works</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
            </MagneticButton>
          </div>

          <div className="flex items-end justify-between gap-8 phone:hidden lg:justify-end lg:gap-10">
            <dl className="flex items-end divide-x divide-champagne/20">
              {HERO_STATS.map((stat, i) => (
                <div
                  key={stat.label}
                  className={`flex flex-col ${i === 0 ? "pr-5 sm:pr-7" : i === HERO_STATS.length - 1 ? "pl-5 sm:pl-7" : "px-5 sm:px-7"}`}
                >
                  <dt className="spec-label mt-1.5">{stat.label}</dt>
                  <dd className="order-first font-display text-4xl leading-none text-ivory sm:text-5xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Subtle architectural scroll cue */}
            <div
              aria-hidden="true"
              className="hidden items-center gap-3 pb-1 xl:flex"
            >
              <span className="font-mono text-[0.62rem] tracking-[0.22em] text-sand/65 uppercase">
                Scroll to walk
              </span>
              <span className="relative block h-9 w-px overflow-hidden bg-champagne/20">
                <span className="scroll-rail-line absolute inset-0 bg-gradient-to-b from-gilt to-flame" />
              </span>
            </div>
          </div>
        </div>
      </Chapter>

      {/* 02 — DINING PAVILION (SPATIAL PHILOSOPHY) */}
      <Chapter index={1}>
        <div className="max-w-[min(100%,44rem)] sm:max-w-[64%]">
          <p className="eyebrow mb-3 flex items-center gap-3 sm:mb-4">
            <span>02 / Dining Pavilion</span>
            <span aria-hidden="true" className="hidden h-px w-8 bg-champagne/45 sm:inline-block phone:hidden" />
            <span className="hidden text-sand/70 sm:inline phone:hidden">Spatial Philosophy</span>
          </p>
          <h2 className="display-l">
            We Design the
            <br />
            <em className="editorial-italic">Evening First</em>
          </h2>
        </div>

        <div className="beats mt-6 sm:mt-0 phone:mt-4">
          {/* Beat 01: Manifesto */}
          <div
            className={`beat ${beat === 0 ? "is-on" : ""}`}
            aria-hidden={beat !== 0}
            inert={beat !== 0}
          >
            <div className="glass-card bare-on-phone flex flex-col items-start justify-between gap-6 rounded-lg p-6 sm:p-8 lg:flex-row lg:items-end lg:gap-12">
              <div className="space-y-3">
                <p className="spec-label text-champagne phone:hidden">
                  Manifesto · Beat 01 / 02
                </p>
                <p className="lede max-w-[46ch]">
                  Before a single wall is drawn, we choreograph where dusk settles,
                  how honed stone holds warmth, and what unfolds through each doorway.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 phone:hidden">
                <span className="hidden font-mono text-[0.65rem] tracking-[0.18em] text-sand/60 uppercase xl:inline">
                  Atelier Velora · Est. 2014
                </span>
                <MagneticButton
                  onClick={() => walkTo(4)}
                  cursorLabel="PROCESS"
                  className={PILL}
                >
                  <span>Four Movements</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
          </div>

          {/* Beat 02: Three Architectural Pillars */}
          <div
            className={`beat ${beat === 1 ? "is-on" : ""}`}
            aria-hidden={beat !== 1}
            inert={beat !== 1}
          >
            <ul
              className="grid gap-3 sm:grid-cols-3 sm:gap-4 phone:grid-cols-3 phone:gap-2"
              role="list"
            >
              {PRINCIPLES.map((p) => (
                <li
                  key={p.title}
                  className="glass-card relative overflow-hidden rounded-lg p-3.5 sm:p-6 phone:p-3"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-gilt/70 via-champagne/25 to-transparent"
                  />
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display italic text-2xl leading-none text-gilt">
                      {p.numeral}.
                    </span>
                    <span className="font-mono text-[0.62rem] tracking-[0.18em] text-sand/65 uppercase phone:hidden">
                      {p.spec}
                    </span>
                  </div>
                  <h3 className="display-s mt-3 phone:mt-2">{p.title}</h3>
                  <p className="body mt-2 text-sm sm:text-[0.95rem] phone:hidden">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Chapter>

      {/* 03 — MONOLITH KITCHEN (ATELIER DISCIPLINES) */}
      <Chapter index={2}>
        <div className="max-w-[min(100%,44rem)] sm:max-w-[64%]">
          <p className="eyebrow mb-3 flex items-center gap-3 sm:mb-4">
            <span>03 / Monolith Kitchen</span>
            <span aria-hidden="true" className="hidden h-px w-8 bg-champagne/45 sm:inline-block phone:hidden" />
            <span className="hidden text-sand/70 sm:inline phone:hidden">Atelier Disciplines</span>
          </p>
          <h2 className="display-l">
            Bespoke from
            <br />
            <em className="editorial-italic">Shell to Shadow</em>
          </h2>
        </div>

        <ul
          className="mt-6 flex flex-col gap-2.5 phone:mt-4 sm:mt-0 sm:flex-row sm:items-end sm:gap-3.5"
          role="list"
        >
          {SERVICES.map((s, i) => {
            const Icon = SERVICE_ICONS[s.icon];
            const on = i === service;
            return (
              <li
                key={s.id}
                className={`service-panel relative overflow-hidden ${on ? "is-on" : "phone:hidden"}`}
              >
                {on ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-gilt via-flame/75 to-transparent"
                  />
                ) : null}

                <h3>
                  <button
                    type="button"
                    onClick={() => walkTo(2, i)}
                    aria-expanded={on}
                    data-cursor="INSPECT"
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-3.5 text-left sm:p-6 phone:p-3.5"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          on
                            ? "border-gilt/60 bg-champagne/15 text-gilt"
                            : "border-champagne/20 text-sand/70"
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.4} aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block font-mono text-[0.62rem] tracking-[0.2em] text-champagne uppercase">
                          {s.index} · {s.emphasis}
                        </span>
                        <span className="mt-0.5 block font-display text-2xl leading-tight text-ivory lg:text-[1.7rem]">
                          {s.title}
                        </span>
                      </div>
                    </div>
                  </button>
                </h3>

                <div className="service-body" inert={!on}>
                  <div className="overflow-hidden">
                    <div className="grid gap-5 px-4 pb-5 sm:px-6 sm:pb-6 phone:pb-2 xl:grid-cols-[minmax(0,1fr)_9.5rem] xl:items-end">
                      <div>
                        <p className="body text-sm sm:text-[0.96rem] phone:hidden">{s.tagline}</p>

                        <div className="mt-3.5 flex flex-wrap gap-1.5 phone:hidden">
                          {s.deliverables.map((item) => (
                            <span
                              key={item}
                              className="rounded-full border border-champagne/20 bg-obsidian/55 px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.12em] text-sand/85 uppercase"
                            >
                              {item}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenContact(s.title)}
                          data-cursor="INQUIRE"
                          className="group mt-4 inline-flex cursor-pointer phone:mt-0 phone:min-h-11 items-center gap-2 font-mono text-xs tracking-[0.18em] text-gilt uppercase transition-colors hover:text-ivory"
                        >
                          <span className="border-b border-gilt/45 pb-0.5 transition-colors group-hover:border-ivory">
                            Inquire<span className="phone:sr-only"> on {s.title}</span>
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Tactile editorial photography plate tied to each discipline */}
                      <div className="relative hidden aspect-[4/5] overflow-hidden rounded border border-champagne/25 bg-charcoal xl:block">
                        <Image
                          src={s.image}
                          alt={s.imageAlt}
                          fill
                          sizes="160px"
                          className="object-cover"
                          quality={80}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-obsidian/55 via-transparent to-transparent"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Chapter>

      {/* 04 — PRIVATE GALLERY (SELECTED COMMISSIONS) */}
      <Chapter index={3}>
        <h2 className="sr-only">Selected Works</h2>
        <div className="mt-auto">
          <div
            key={project.id}
            className="step-in glass-card relative overflow-hidden rounded-lg p-5 sm:p-7 phone:p-4"
            aria-live="polite"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-gilt/80 via-champagne/25 to-transparent"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow">
                <span className="phone:hidden">04 / Private Gallery · </span>
                Commission {project.index} of 04
                <span className="phone:hidden">
                  {" "}· <span className="text-sand/75">{project.category}</span>
                </span>
              </p>
              <span className="hidden font-mono text-[0.65rem] tracking-[0.18em] text-sand/65 uppercase sm:inline phone:hidden">
                {project.coordinates}
              </span>
            </div>

            <h3 className="display-l mt-2">
              {project.titlePrefix}{" "}
              <em className="editorial-italic">{project.titleEmphasis}</em>
            </h3>

            <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.05fr)_auto] lg:items-end lg:gap-10">
              <div className="phone:hidden">
                <p className="body max-lg:line-clamp-3">{project.summary}</p>
                <p className="mt-2.5 hidden font-display italic text-lg text-champagne/90 xl:block">
                  &ldquo;{project.architectNote}&rdquo;
                </p>
              </div>

              <div className="space-y-3 phone:hidden">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 border-b border-champagne/15 pb-3">
                  <div>
                    <dt className="spec-label">Location</dt>
                    <dd className="mt-0.5 text-sm text-ivory">
                      {project.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="spec-label">Footprint · Year</dt>
                    <dd className="mt-0.5 font-mono text-xs text-ivory">
                      {project.area} · {project.year}
                    </dd>
                  </div>
                </dl>

                {/* Tactile material palette swatches */}
                <div className="hidden flex-wrap gap-1.5 sm:flex">
                  {project.swatches.map((swatch) => (
                    <span
                      key={swatch.name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-champagne/18 bg-obsidian/55 px-2.5 py-0.5 font-mono text-[0.62rem] tracking-[0.1em] text-sand/85 uppercase"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full border border-ivory/25"
                        style={{ backgroundColor: swatch.tone }}
                      />
                      {swatch.name}
                    </span>
                  ))}
                </div>
              </div>

              <MagneticButton
                onClick={() => onSelectProject(project)}
                cursorLabel="DOSSIER"
                className={PILL}
              >
                <span>Open Dossier</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>

          {/* 4-Commission Exhibition Scrubber Rail */}
          <div className="mt-4 grid grid-cols-4 gap-2 sm:mt-5 sm:gap-4">
            {PROJECTS.map((p, i) => {
              const active = p.id === project.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => walkTo(3, i)}
                  aria-label={`Walk to ${p.title}`}
                  aria-current={active ? "true" : undefined}
                  data-cursor={p.index}
                  className={`step-tab ${active ? "is-on" : ""}`}
                >
                  <span className="block font-mono text-[0.62rem] tracking-[0.18em] text-champagne uppercase">
                    {p.index}<span className="max-md:hidden"> · {p.year}</span>
                  </span>
                  <span className="mt-0.5 block font-display text-lg leading-tight max-lg:sr-only">
                    {p.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Chapter>

      {/* 05 — ARCH ATELIER (FOUR MOVEMENTS METHODOLOGY) */}
      <Chapter index={4}>
        <div className="max-w-[min(100%,44rem)] sm:max-w-[64%]">
          <p className="eyebrow mb-3 flex items-center gap-3 sm:mb-4">
            <span>05 / Arch Atelier</span>
            <span aria-hidden="true" className="hidden h-px w-8 bg-champagne/45 sm:inline-block phone:hidden" />
            <span className="hidden text-sand/70 sm:inline phone:hidden">Commission Methodology</span>
          </p>
          <h2 className="display-l">
            Precision in
            <br />
            <em className="editorial-italic">Four Movements</em>
          </h2>
        </div>

        <div className="mt-6 space-y-5 sm:mt-0 phone:mt-3">
          {/* Active Movement Editorial Plate & Brief */}
          <div
            key={activePhase.id}
            className="step-in glass-card hidden overflow-hidden rounded-lg sm:grid phone:hidden sm:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]"
          >
            <div className="relative min-h-36 bg-charcoal">
              <Image
                src={activePhase.image}
                alt={activePhase.imageAlt}
                fill
                sizes="240px"
                className="object-cover"
                quality={80}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-transparent to-obsidian/45"
              />
            </div>

            <div className="flex flex-col justify-between gap-3 p-5 lg:flex-row lg:items-end lg:gap-8 lg:p-6">
              <div>
                <p className="eyebrow">
                  Movement {activePhase.index} · {activePhase.duration}
                </p>
                <h3 className="display-m mt-1">
                  {activePhase.title}{" "}
                  <span className="font-display italic text-champagne">
                    — {activePhase.subtitle}
                  </span>
                </h3>
                <p className="body mt-2 text-sm lg:text-[0.96rem]">
                  {activePhase.description}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5 lg:max-w-64 lg:justify-end">
                {activePhase.deliverables.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-champagne/20 bg-obsidian/55 px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.12em] text-sand/85 uppercase"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Continuous Four-Movement Timeline Track */}
          <ol className="grid gap-1 sm:grid-cols-4 sm:gap-5 phone:grid-cols-1" role="list">
            {PROCESS_PHASES.map((p, i) => {
              const isCurrent = i === phaseIndex;
              const isPast = i < phaseIndex;
              return (
                <li
                  key={p.id}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`phase ${isCurrent ? "is-on" : "phone:hidden"} ${isPast ? "is-past" : ""}`}
                >
                  <h3>
                    <button
                      type="button"
                      onClick={() => walkTo(4, i)}
                      data-cursor={p.index}
                      className="phase-trigger flex w-full cursor-pointer items-baseline justify-between gap-3 py-2 text-left sm:block sm:pt-4"
                    >
                      <span className="font-mono text-[0.65rem] tracking-[0.2em] text-champagne uppercase sm:block">
                        {p.index} · {p.weekRange}
                      </span>
                      <span className="display-s sm:mt-1 sm:block">{p.title}</span>
                    </button>
                  </h3>
                  <p className="phase-copy body text-sm sm:hidden">
                    {p.subtitle}.<span className="phone:hidden"> {p.description}</span>
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </Chapter>

      {/* 06 — TWILIGHT TERRACE (PRIVATE COMMISSIONS) */}
      <Chapter index={5}>
        <div className="max-w-[min(100%,46rem)] sm:max-w-[66%]">
          <p className="eyebrow mb-3 flex items-center gap-3 sm:mb-4">
            <span>06 / Twilight Terrace</span>
            <span aria-hidden="true" className="hidden h-px w-8 bg-champagne/45 sm:inline-block phone:hidden" />
            <span className="hidden text-sand/70 sm:inline phone:hidden">{STUDIO_CONTACT.coordinates}</span>
          </p>
          <h2 className="display-xl">
            Begin Your
            <br />
            <em className="editorial-italic">Sanctuary</em>
          </h2>
        </div>

        <div className="mt-6 sm:mt-0 phone:mt-5">
          <div className="flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:gap-10">
            <MagneticButton
              onClick={() => onOpenContact()}
              cursorLabel="COMMISSION"
              className={SOLID}
            >
              <span>Commission a Residence</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <div className="phone:hidden">
              <p className="lede max-w-[36ch]">
                Tell us about your site, and we will walk its light together.
              </p>
              <p className="mt-1 font-mono text-[0.68rem] tracking-[0.18em] text-champagne/85 uppercase">
                {STUDIO_CONTACT.commissionNote}
              </p>
            </div>
          </div>

          <div aria-hidden="true" className="hairline-x mt-7 sm:mt-10 phone:hidden" />

          <footer className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 text-sm text-sand/80 sm:mt-6 phone:mt-4">
            <div className="space-y-0.5">
              <a
                href={`mailto:${STUDIO_CONTACT.email}`}
                className="block font-display text-xl text-ivory transition-colors hover:text-gilt"
              >
                {STUDIO_CONTACT.email}
              </a>
              <a
                href={`tel:${STUDIO_CONTACT.phone.replace(/\s+/g, "")}`}
                className="block font-mono text-xs tracking-[0.14em] text-sand/75 hover:text-ivory phone:hidden"
              >
                {STUDIO_CONTACT.phone}
              </a>
            </div>

            <p className="hidden font-mono text-xs tracking-[0.2em] text-sand/70 uppercase md:block phone:hidden">
              {STUDIO_CONTACT.studios.join(" · ")}
            </p>

            <ul className="flex flex-wrap gap-x-5 phone:hidden font-mono text-xs tracking-[0.16em] uppercase" role="list">
              {STUDIO_CONTACT.socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block py-1 text-sand/75 transition-colors hover:text-gilt"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => walkTo(0)}
              data-cursor="TOP"
              className="inline-flex cursor-pointer items-center gap-2 py-1 font-mono text-xs tracking-[0.18em] text-champagne uppercase transition-colors hover:text-ivory phone:hidden"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Hearth</span>
            </button>
          </footer>
        </div>
      </Chapter>
    </main>
  );
}
