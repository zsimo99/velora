import React from "react";
import { NOTES } from "@/data/house";

/** Architectural specification pins tracked onto real 3D furniture & joinery. */
export function RoomNotes() {
  return (
    <div
      aria-hidden="true"
      className="cinema-fade pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {NOTES.map((note) => (
        <div
          key={note.title}
          data-note
          className="room-note absolute top-0 left-0 opacity-0"
        >
          <span className="room-note-beacon" />
          <span className="room-note-stem" />
          <div className="room-note-card">
            <span className="block font-mono text-[0.6rem] tracking-[0.2em] text-champagne uppercase">
              {note.code}
            </span>
            <span className="mt-0.5 block font-display text-xl leading-tight text-ivory">
              {note.title}
            </span>
            <span className="mt-1 block text-xs leading-snug text-sand/80">
              {note.detail}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
