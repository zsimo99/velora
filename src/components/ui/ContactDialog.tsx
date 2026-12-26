"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, X } from "lucide-react";
import { STUDIO_CONTACT } from "@/data/studio";

interface ContactDialogProps {
  open: boolean;
  defaultScope?: string;
  onClose: () => void;
}

const SCOPES = [
  "Architectural Interiors",
  "Spatial Choreography",
  "Monolithic Joinery",
  "Full Private Residence",
];

export function ContactDialog({
  open,
  defaultScope,
  onClose,
}: ContactDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const locationId = useId();
  const briefId = useId();

  const scopes =
    defaultScope && !SCOPES.includes(defaultScope)
      ? [defaultScope, ...SCOPES]
      : SCOPES;

  const [selectedScope, setSelectedScope] = useState(
    defaultScope || SCOPES[0]
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [brief, setBrief] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleNativeClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleNativeClose);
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
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setName("");
    setEmail("");
    setLocation("");
    setBrief("");
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="velora-dialog rounded-md"
    >
      <div className="relative overflow-hidden p-7 sm:p-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-80 rounded-full bg-bronze/15 blur-3xl"
        />

        <div className="flex items-start justify-between gap-6 border-b border-champagne/15 pb-6">
          <div>
            <p className="eyebrow">Private Commission Brief</p>
            <h1
              id={titleId}
              className="mt-2 font-display text-4xl leading-none text-ivory sm:text-5xl"
            >
              Begin Your <em className="editorial-italic">Sanctuary</em>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close commission dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-champagne/25 text-sand/80 transition-colors hover:border-gilt hover:text-ivory cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="submitted"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="py-12 text-center"
              role="status"
              aria-live="polite"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gilt/50 bg-champagne/12 text-gilt">
                <Check className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="eyebrow mt-6">Dossier Logged</p>
              <h2 className="mt-2 font-display text-4xl text-ivory">
                Commission Inquiry Received
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-sand/80 sm:text-base">
                Thank you, {name || "Client"}. Our principal architectural director
                in Zurich will review your brief for{" "}
                <span className="text-gilt">{selectedScope}</span> and respond
                personally within 24 hours.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full border border-champagne/45 px-7 font-mono text-xs tracking-[0.18em] text-ivory uppercase transition-colors hover:bg-champagne/15 cursor-pointer"
              >
                Return to House
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="mt-7 space-y-6"
            >
              <div>
                <p className="spec-label">Discipline of Interest</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {scopes.map((scope) => {
                    const active = selectedScope === scope;
                    return (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setSelectedScope(scope)}
                        aria-pressed={active}
                        className={`min-h-10 rounded-full border px-4 font-mono text-xs tracking-[0.12em] uppercase transition-all duration-300 cursor-pointer ${
                          active
                            ? "border-gilt bg-champagne/18 text-ivory"
                            : "border-champagne/20 bg-transparent text-sand/70 hover:border-champagne/45 hover:text-ivory"
                        }`}
                      >
                        {scope}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={nameId} className="spec-label block">
                    Your Name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    autoFocus
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Vance"
                    className="mt-2 w-full border-b border-champagne/22 bg-transparent py-2.5 text-base text-ivory placeholder:text-muted/45 transition-colors focus:border-gilt focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor={emailId} className="spec-label block">
                    Email Address
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="elena@domain.com"
                    className="mt-2 w-full border-b border-champagne/22 bg-transparent py-2.5 text-base text-ivory placeholder:text-muted/45 transition-colors focus:border-gilt focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={locationId} className="spec-label block">
                  Site Location & Approximate Scale
                </label>
                <input
                  id={locationId}
                  type="text"
                  autoComplete="address-level2"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Lake Zurich · 520 m² hillside residence"
                  className="mt-2 w-full border-b border-champagne/22 bg-transparent py-2.5 text-base text-ivory placeholder:text-muted/45 transition-colors focus:border-gilt focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor={briefId} className="spec-label block">
                  Architectural Vision & Horizon
                </label>
                <textarea
                  id={briefId}
                  rows={3}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="The atmosphere you envision, architectural condition, and desired completion season"
                  className="mt-2 w-full resize-none border-b border-champagne/22 bg-transparent py-2.5 text-base text-ivory placeholder:text-muted/45 transition-colors focus:border-gilt focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse items-start justify-between gap-4 pt-3 sm:flex-row sm:items-center">
                <p className="text-sm text-sand/75">
                  Direct desk:{" "}
                  <a
                    href={`mailto:${STUDIO_CONTACT.email}`}
                    className="text-ivory underline decoration-champagne/45 underline-offset-4 hover:text-gilt"
                  >
                    {STUDIO_CONTACT.email}
                  </a>
                </p>

                <button
                  type="submit"
                  className="group inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ivory px-7 font-mono text-xs font-medium tracking-[0.18em] text-obsidian uppercase transition-all duration-300 hover:bg-gilt cursor-pointer"
                >
                  <span>Transmit Brief</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </dialog>
  );
}
