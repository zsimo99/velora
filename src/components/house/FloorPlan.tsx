"use client";

import React from "react";
import { CHAPTERS, FOOTPRINTS, WALLS } from "@/three/route";
import { walkTo } from "./scroll";

/** Solid stretches of each wall, so doorways and windows show as gaps. */
const LINES = WALLS.flatMap((w) => {
  const cuts = (w.openings ?? []).flatMap((o) => [o.from, o.to]);
  const ends = [w.from, ...cuts, w.to];
  const lines: { d: string; window: boolean }[] = [];
  for (let i = 0; i < ends.length - 1; i++) {
    const opening = i % 2 === 1 ? w.openings![(i - 1) / 2] : null;
    if (opening && opening.kind !== "window") continue;
    const [a, b] = [ends[i], ends[i + 1]];
    lines.push({
      d: w.axis === "x" ? `M${a} ${w.at}H${b}` : `M${w.at} ${a}V${b}`,
      window: opening !== null,
    });
  }
  return lines;
});

/** The real plan of the 3D house, turned so the walk reads left to right. */
export function FloorPlan({ chapter }: { chapter: number }) {
  return (
    <nav aria-label="House plan" className="floor-plan fixed z-40">
      <svg viewBox="-7.5 -10.5 72 25" className="block w-full overflow-visible">
        <g transform="rotate(180)">
          {FOOTPRINTS.map(([x0, z0, x1, z1], i) => (
            <a
              key={CHAPTERS[i].id}
              href={`#${CHAPTERS[i].id}`}
              aria-label={`${CHAPTERS[i].room}, ${CHAPTERS[i].topic}`}
              aria-current={i === chapter ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                walkTo(i);
              }}
              className="plan-room"
            >
              <title>{`${CHAPTERS[i].room}, ${CHAPTERS[i].topic}`}</title>
              <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} />
            </a>
          ))}
          <g className="pointer-events-none" fill="none" stroke="currentColor" strokeLinecap="square">
            {LINES.map((l) => (
              <path key={l.d} d={l.d} strokeWidth={l.window ? 0.18 : 0.6} />
            ))}
            <path d="M-48 -8.8H-63V8.8H-48" strokeWidth={0.18} />
          </g>
          <g data-plan-marker className="pointer-events-none">
            <path d="M0 0L-4.6 -7A8.4 8.4 0 0 1 4.6 -7Z" className="fill-flame" opacity={0.42} />
            <circle r={1.35} className="fill-flame" />
          </g>
        </g>
      </svg>
      <p className="mt-2.5 text-[15px] leading-tight text-ivory">
        {CHAPTERS[chapter].room}
        <span className="block text-sand/75">{CHAPTERS[chapter].topic}</span>
      </p>
    </nav>
  );
}
