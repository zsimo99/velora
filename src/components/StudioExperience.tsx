"use client";

import React, { startTransition, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Eye } from "lucide-react";
import { NAV_SECTIONS, type ProjectItem } from "@/data/studio";
import type { AtmosphereMode } from "@/three/materials";
import { Navbar } from "./layout/Navbar";
import { Preloader } from "./ui/Preloader";
import { FloorPlan } from "./house/FloorPlan";
import { HouseChapters } from "./house/HouseChapters";
import { RoomNotes } from "./house/RoomNotes";

const HouseCanvas = dynamic(() => import("./house/HouseCanvas"), { ssr: false });

const CustomCursor = dynamic(
  () => import("./ui/CustomCursor").then((mod) => mod.CustomCursor),
  { ssr: false }
);

const ContactDialog = dynamic(
  () => import("./ui/ContactDialog").then((mod) => mod.ContactDialog),
  { ssr: false }
);

const ProjectDossierDialog = dynamic(
  () =>
    import("./ui/ProjectDossierDialog").then((mod) => mod.ProjectDossierDialog),
  { ssr: false }
);

export function StudioExperience() {
  const [houseReady, setHouseReady] = useState(false);
  const [place, setPlace] = useState({ chapter: 0, step: 0 });
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>("dusk");
  const [cinema, setCinema] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactScope, setContactScope] = useState<string | undefined>(
    undefined
  );
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const handleOpenContact = useCallback((scope?: string) => {
    setCinema(false);
    setContactScope(scope);
    setContactOpen(true);
  }, []);

  const handleReady = useCallback(() => setHouseReady(true), []);
  const handleMove = useCallback(
    (chapter: number, step: number) => startTransition(() => setPlace({ chapter, step })),
    []
  );

  // Keyboard shortcut: press H to toggle unobstructed 3D cinema view, Escape to restore
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (contactOpen || selectedProject) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "h" || event.key === "H") {
        setCinema((prev) => !prev);
      } else if (event.key === "Escape" && cinema) {
        setCinema(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cinema, contactOpen, selectedProject]);

  const activeSection = NAV_SECTIONS[place.chapter].id;

  return (
    <div
      data-atmosphere={atmosphere}
      data-cinema={cinema ? "true" : "false"}
      className="relative"
    >
      {/* Subtle Architectural Film Grain */}
      <div aria-hidden="true" className="architectural-grain" />

      {/* Split-Aperture Architectural Intro Curtain */}
      <Preloader ready={houseReady} />

      {/* Architectural Brass Reticle Cursor (fine pointers, non-reduced-motion) */}
      <CustomCursor />

      {/* Primary Header & Atmosphere / Cinema Controls */}
      <Navbar
        activeSection={activeSection}
        chapter={place.chapter}
        atmosphere={atmosphere}
        cinema={cinema}
        onChangeAtmosphere={setAtmosphere}
        onToggleCinema={() => setCinema((prev) => !prev)}
        onOpenContact={() => handleOpenContact()}
      />

      {/* Interactive Architectural Blueprint Instrument */}
      <FloorPlan chapter={place.chapter} />

      {/* The 3D House, Pinned Spec Notes, and Editorial Chapters */}
      <HouseCanvas
        atmosphere={atmosphere}
        onReady={handleReady}
        onMove={handleMove}
      />
      <RoomNotes />
      <HouseChapters
        chapter={place.chapter}
        step={place.step}
        onOpenContact={handleOpenContact}
        onSelectProject={setSelectedProject}
      />

      {/* Subtle floating restore pill while in unobstructed 3D Cinema Mode */}
      {cinema ? (
        <button
          type="button"
          onClick={() => setCinema(false)}
          data-cursor="SHOW"
          className="glass-pill fixed right-5 bottom-6 z-50 inline-flex min-h-11 items-center gap-2.5 rounded-full px-5 font-mono text-xs tracking-[0.18em] text-ivory uppercase transition-colors hover:border-gilt hover:text-gilt cursor-pointer sm:right-10 sm:bottom-9"
        >
          <Eye className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
          <span>Restore overlay</span>
          <span className="text-sand/50">· H</span>
        </button>
      ) : null}

      {/* Native Top-Layer Dialogs (loaded lazily on interaction) */}
      {contactOpen ? (
        <ContactDialog
          key={contactScope ?? "default"}
          open={contactOpen}
          defaultScope={contactScope}
          onClose={() => setContactOpen(false)}
        />
      ) : null}

      {selectedProject ? (
        <ProjectDossierDialog
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onInquire={(scope) => handleOpenContact(scope)}
        />
      ) : null}
    </div>
  );
}
