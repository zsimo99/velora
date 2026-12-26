import React from "react";
import { NOTES } from "@/data/house";

/** Material notes. HouseCanvas moves each one to its object in the 3D room. */
export function RoomNotes() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      {NOTES.map((note) => (
        <div key={note.title} data-note className="room-note absolute top-0 left-0 opacity-0">
          <p>
            <span className="block text-lg leading-tight text-ivory sm:text-xl">{note.title}</span>
            <span className="mt-1 block text-[15px] leading-snug text-sand">{note.detail}</span>
          </p>
        </div>
      ))}
    </div>
  );
}
