"use client";

import React, { useEffect, useId, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight, MapPin, Maximize2, X } from "lucide-react";
import type { ProjectItem } from "@/data/studio";

interface ProjectDossierDialogProps {
  project: ProjectItem | null;
  onClose: () => void;
  onInquire: (scope: string) => void;
}

export function ProjectDossierDialog({
  project,
  onClose,
  onInquire,
}: ProjectDossierDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [project]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="velora-dialog rounded-sm"
    >
      {project ? (
        <div className="relative bg-[#100E0C]">
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close project dossier"
            className="absolute top-5 right-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 bg-obsidian/70 text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:bg-obsidian cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative aspect-[16/9] w-full overflow-hidden bg-charcoal">
            <Image
              src={project.image}
              alt={project.imageAlt}
              fill
              sizes="(max-width: 768px) 92vw, 896px"
              className="object-cover"
              quality={85}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#100E0C] via-transparent to-obsidian/35"
            />
            <div className="absolute bottom-6 left-7 right-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] tracking-[0.28em] uppercase text-champagne">
                  Project {project.index} · {project.category}
                </span>
                <h1
                  id={titleId}
                  className="mt-1.5 font-serif text-3xl sm:text-5xl font-light text-ivory"
                >
                  {project.title}
                </h1>
              </div>
              <span className="font-serif text-2xl italic text-sand/90">
                {project.year}
              </span>
            </div>
          </div>

          <div className="grid gap-8 p-7 sm:grid-cols-12 sm:p-10">
            <div className="space-y-5 sm:col-span-7">
              <p className="text-sm leading-relaxed text-sand/85 sm:text-base">
                {project.summary}
              </p>

              <blockquote className="border-l border-champagne/40 pl-4 font-serif text-xl italic leading-snug text-ivory/90">
                &ldquo;{project.architectNote}&rdquo;
              </blockquote>
            </div>

            <div className="space-y-6 sm:col-span-5 sm:border-l sm:border-sand/12 sm:pl-8">
              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="flex items-center gap-1.5 tracking-[0.2em] uppercase text-muted">
                    <MapPin className="h-3 w-3 text-champagne" aria-hidden="true" />
                    Location
                  </dt>
                  <dd className="mt-1.5 text-sm text-ivory">{project.location}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 tracking-[0.2em] uppercase text-muted">
                    <Maximize2 className="h-3 w-3 text-champagne" aria-hidden="true" />
                    Floor Area
                  </dt>
                  <dd className="mt-1.5 text-sm text-ivory">{project.area}</dd>
                </div>
              </dl>

              <div>
                <p className="text-[11px] tracking-[0.22em] uppercase text-muted">
                  Materiality Palette
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {project.materials.map((material) => (
                    <span
                      key={material}
                      className="rounded-full border border-sand/15 bg-charcoal/80 px-3 py-1 text-[11px] tracking-[0.06em] text-sand/85"
                    >
                      {material}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const category = project.category;
                  dialogRef.current?.close();
                  onInquire(category);
                }}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full border border-champagne/45 bg-champagne/10 px-6 py-3 text-xs tracking-[0.18em] uppercase text-ivory transition-colors hover:bg-champagne hover:text-obsidian cursor-pointer"
              >
                <span>Commission Similar Architecture</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

