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
  "Interior Design",
  "Space Planning",
  "Custom Solutions",
  "Full Architectural Residence",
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

  // Safari fallback for closedby="any" light-dismiss (press + release outside dialog bounds)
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
      className="velora-dialog rounded-sm"
    >
      <div className="relative overflow-hidden p-7 sm:p-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-80 rounded-full bg-bronze/12 blur-3xl"
        />

        <div className="flex items-start justify-between gap-6 border-b border-sand/12 pb-6">
          <div>
            <p className="text-[11px] tracking-[0.28em] uppercase text-champagne">
              Private Consultation
            </p>
            <h1
              id={titleId}
              className="mt-2 font-serif text-3xl sm:text-4xl font-light text-ivory"
            >
              Let&apos;s Design Your Space.
            </h1>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close consultation dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sand/18 text-sand/80 transition-colors hover:border-champagne hover:text-ivory cursor-pointer"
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
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-champagne/40 bg-champagne/10 text-champagne">
                <Check className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-6 font-serif text-3xl font-light text-ivory">
                Inquiry Received
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
                Thank you, {name || "Client"}. Our senior architectural director
                will review your brief for{" "}
                <span className="text-sand">{selectedScope}</span> and respond
                within 24 hours.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-8 inline-flex items-center gap-2 rounded-full border border-champagne/45 px-7 py-3 text-xs tracking-[0.2em] uppercase text-ivory transition-colors hover:bg-champagne/15 cursor-pointer"
              >
                Return to Studio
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
                <p className="text-[11px] tracking-[0.22em] uppercase text-muted">
                  Commission Discipline
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {SCOPES.map((scope) => {
                    const active = selectedScope === scope;
                    return (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setSelectedScope(scope)}
                        aria-pressed={active}
                        className={`rounded-full border px-4 py-2 text-xs tracking-[0.08em] transition-all duration-300 cursor-pointer ${
                          active
                            ? "border-champagne bg-champagne/15 text-ivory"
                            : "border-sand/15 bg-transparent text-sand/70 hover:border-sand/40 hover:text-ivory"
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
                  <label
                    htmlFor={nameId}
                    className="block text-[11px] tracking-[0.2em] uppercase text-muted"
                  >
                    Full Name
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
                    className="mt-2 w-full border-b border-sand/20 bg-transparent py-2.5 text-sm text-ivory placeholder:text-muted/45 transition-colors focus:border-champagne focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={emailId}
                    className="block text-[11px] tracking-[0.2em] uppercase text-muted"
                  >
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
                    className="mt-2 w-full border-b border-sand/20 bg-transparent py-2.5 text-sm text-ivory placeholder:text-muted/45 transition-colors focus:border-champagne focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={locationId}
                  className="block text-[11px] tracking-[0.2em] uppercase text-muted"
                >
                  Property Location &amp; Approximate Area
                </label>
                <input
                  id={locationId}
                  type="text"
                  autoComplete="address-level2"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Zurich · 450 m² Private Residence"
                  className="mt-2 w-full border-b border-sand/20 bg-transparent py-2.5 text-sm text-ivory placeholder:text-muted/45 transition-colors focus:border-champagne focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={briefId}
                  className="block text-[11px] tracking-[0.2em] uppercase text-muted"
                >
                  Architectural Vision &amp; Timeline
                </label>
                <textarea
                  id={briefId}
                  rows={3}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Share the atmosphere, architectural context, and target completion window..."
                  className="mt-2 w-full resize-none border-b border-sand/20 bg-transparent py-2.5 text-sm text-ivory placeholder:text-muted/45 transition-colors focus:border-champagne focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse items-start justify-between gap-4 pt-3 sm:flex-row sm:items-center">
                <p className="text-xs text-muted">
                  Direct atelier desk:{" "}
                  <a
                    href={`mailto:${STUDIO_CONTACT.email}`}
                    className="text-sand underline decoration-champagne/40 underline-offset-4 hover:text-ivory"
                  >
                    {STUDIO_CONTACT.email}
                  </a>
                </p>

                <button
                  type="submit"
                  className="group inline-flex items-center gap-2.5 rounded-full border border-champagne/60 bg-ivory px-7 py-3 text-xs font-medium tracking-[0.16em] uppercase text-obsidian transition-all duration-300 hover:bg-champagne cursor-pointer"
                >
                  <span>Request Consultation</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </dialog>
  );
}
