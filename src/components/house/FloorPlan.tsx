"use client";

import React from "react";
import { ROOM_TELEMETRY } from "@/data/house";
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

/** Interactive Swiss architectural blueprint synced live with the 3D camera. */
export function FloorPlan({ chapter }: { chapter: number }) {
  const info = ROOM_TELEMETRY[chapter];

  return (
    <nav aria-label="House plan" className="floor-plan cinema-fade fixed z-40">
      {/* Top Blueprint Telemetry Header */}
      <div className="plan-meta-desktop mb-2 flex items-center justify-between border-b border-champagne/15 pb-1.5 font-mono text-[0.62rem] tracking-[0.18em] text-sand/70 uppercase">
        <span>PLAN · 1:200</span>
        <span data-hud-heading className="text-champagne tabular-nums">
          013° N
        </span>
      </div>

      {/* Live Architectural Vector Plan */}
      <svg viewBox="-7.5 -10.5 72 25" className="block w-full overflow-visible">
        <g transform="rotate(180)">
          {FOOTPRINTS.map(([x0, z0, x1, z1], i) => (
            <a
              key={CHAPTERS[i].id}
              href={`#${CHAPTERS[i].id}`}
              aria-label={`${ROOM_TELEMETRY[i].name}, ${ROOM_TELEMETRY[i].subtitle}`}
              aria-current={i === chapter ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                walkTo(i);
              }}
              data-cursor="WALK"
              className="plan-room"
            >
              <title>{`${ROOM_TELEMETRY[i].code} · ${ROOM_TELEMETRY[i].name}`}</title>
              <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} />
            </a>
          ))}
          <g className="pointer-events-none" fill="none" strokeLinecap="square">
            {LINES.map((l) => (
              <path
                key={l.d}
                d={l.d}
                stroke={l.window ? "rgba(184, 206, 232, 0.72)" : "rgba(246, 241, 234, 0.88)"}
                strokeWidth={l.window ? 0.24 : 0.62}
              />
            ))}
            <path
              d="M-48 -8.8H-63V8.8H-48"
              stroke="rgba(223, 195, 157, 0.45)"
              strokeWidth={0.22}
              strokeDasharray="1.2 1.1"
            />
          </g>
          <g data-plan-marker className="pointer-events-none">
            <path
              d="M0 0L-5.2 -7.8A9.4 9.4 0 0 1 5.2 -7.8Z"
              className="fill-flame"
              opacity={0.44}
            />
            <circle r={1.45} className="fill-gilt" />
          </g>
        </g>
      </svg>

      {/* Bottom Active Room Readout + Continuous Walk Progress Rail */}
      <div className="plan-meta-desktop mt-2.5 border-t border-champagne/15 pt-2">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-display text-lg leading-none text-ivory">
            <span className="mr-1.5 font-mono text-[0.64rem] tracking-[0.16em] text-champagne">
              {info.code}
            </span>
            {info.name}
          </p>
          <span className="font-mono text-[0.6rem] tracking-[0.14em] text-sand/65 uppercase">
            {info.elevation}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between font-mono text-[0.6rem] tracking-[0.16em] text-sand/60 uppercase">
          <span>{info.subtitle}</span>
          <span className="text-champagne/85">{info.lightSpec}</span>
        </div>
        <div className="mt-2 h-[1.5px] w-full overflow-hidden bg-champagne/15">
          <div
            data-hud-progress
            className="h-full w-full origin-left bg-gradient-to-r from-bronze via-gilt to-flame"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </nav>
  );
}
