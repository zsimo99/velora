"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { NAV_SECTIONS, type ProjectItem } from "@/data/studio";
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
  const [contactOpen, setContactOpen] = useState(false);
  const [contactScope, setContactScope] = useState<string | undefined>(
    undefined
  );
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const handleOpenContact = useCallback((scope?: string) => {
    setContactScope(scope);
    setContactOpen(true);
  }, []);

  const handleReady = useCallback(() => setHouseReady(true), []);
  const handleMove = useCallback(
    (chapter: number, step: number) => setPlace({ chapter, step }),
    []
  );
  const activeSection = NAV_SECTIONS[place.chapter].id;

  return (
    <>
      {/* Subtle Architectural Film Grain */}
      <div aria-hidden="true" className="architectural-grain" />

      {/* Cinematic Intro Curtain */}
      <Preloader ready={houseReady} />

      {/* Minimal Custom Cursor (fine pointers, non-reduced-motion only) */}
      <CustomCursor />

      {/* Navigation, and the live plan of the house */}
      <Navbar
        activeSection={activeSection}
        onOpenContact={() => handleOpenContact()}
      />
      <FloorPlan chapter={place.chapter} />

      {/* The 3D house, and the text that floats over each room */}
      <HouseCanvas onReady={handleReady} onMove={handleMove} />
      <RoomNotes />
      <HouseChapters
        chapter={place.chapter}
        step={place.step}
        onOpenContact={handleOpenContact}
        onSelectProject={setSelectedProject}
      />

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
    </>
  );
}
