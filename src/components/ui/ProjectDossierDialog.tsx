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
      className="velora-dialog rounded-md"
    >
      {project ? (
        <div className="relative bg-[#0E0C0A]">
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close commission dossier"
            className="absolute top-5 right-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-champagne/30 bg-obsidian/75 text-ivory backdrop-blur-md transition-colors hover:border-gilt hover:bg-obsidian cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative aspect-[16/9] w-full overflow-hidden bg-charcoal">
            <Image
              src={project.image}
              alt={project.imageAlt}
              fill
              sizes="(max-width: 768px) 92vw, 960px"
              className="object-cover"
              quality={85}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0C0A] via-[#0E0C0A]/25 to-obsidian/45"
            />
            <div className="absolute right-7 bottom-6 left-7 flex flex-wrap items-end justify-between gap-4 sm:right-10 sm:left-10">
              <div>
                <p className="eyebrow">
                  Commission {project.index} · {project.category}
                </p>
                <h1
                  id={titleId}
                  className="mt-2 font-display text-4xl leading-none text-ivory sm:text-6xl"
                >
                  {project.titlePrefix}{" "}
                  <em className="editorial-italic">{project.titleEmphasis}</em>
                </h1>
              </div>
              <div className="text-right">
                <span className="block font-mono text-[0.65rem] tracking-[0.18em] text-sand/75 uppercase">
                  {project.coordinates}
                </span>
                <span className="font-display italic text-3xl leading-none text-gilt">
                  {project.year}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-8 p-7 sm:grid-cols-12 sm:p-10">
            <div className="space-y-6 sm:col-span-7">
              <p className="text-base leading-relaxed text-sand/88">
                {project.summary}
              </p>

              <blockquote className="border-l-2 border-champagne/55 pl-5 font-display italic text-2xl leading-snug text-ivory/95">
                &ldquo;{project.architectNote}&rdquo;
              </blockquote>
            </div>

            <div className="space-y-6 sm:col-span-5 sm:border-l sm:border-champagne/15 sm:pl-8">
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="spec-label flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 text-champagne" aria-hidden="true" />
                    Location
                  </dt>
                  <dd className="mt-1.5 text-sm text-ivory">{project.location}</dd>
                </div>
                <div>
                  <dt className="spec-label flex items-center gap-1.5">
                    <Maximize2 className="h-3 w-3 text-champagne" aria-hidden="true" />
                    Footprint
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm text-ivory">
                    {project.area}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="spec-label">Material Palette</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {project.swatches.map((swatch) => (
                    <span
                      key={swatch.name}
                      className="inline-flex items-center gap-2 rounded-full border border-champagne/20 bg-charcoal/90 px-3 py-1 font-mono text-[0.66rem] tracking-[0.12em] text-sand/90 uppercase"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full border border-ivory/30"
                        style={{ backgroundColor: swatch.tone }}
                      />
                      {swatch.name}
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
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-ivory px-6 font-mono text-xs font-medium tracking-[0.18em] text-obsidian uppercase transition-colors hover:bg-gilt cursor-pointer"
              >
                <span>Commission Similar Work</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
