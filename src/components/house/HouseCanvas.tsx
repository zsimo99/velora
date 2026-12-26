"use client";

import React, { startTransition, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { NOTES } from "@/data/house";
import { PROJECTS } from "@/data/studio";
import type { AtmosphereMode } from "@/three/materials";
import { CHAPTERS, ROUTE_END, chapterOpacity, poseAt, stepAt, windowOpacity } from "@/three/route";
import { createStage, type Stage } from "@/three/stage";

interface HouseCanvasProps {
  atmosphere: AtmosphereMode;
  onReady: () => void;
  /** Chapter in view, and the step within it (a project, a service, a phase). */
  onMove: (chapter: number, step: number) => void;
}

/** Shown instead of the 3D house when the browser cannot draw it. */
const STILLS = [
  "/images/hero-interior.jpg",
  "/images/about-interior.jpg",
  "/images/service-custom.jpg",
  "/images/project-obsidian.jpg",
  "/images/process-concept.jpg",
  "/images/contact-sanctuary.jpg",
];
const MAX_SPEED = 1.9; // chapters per second, so menu jumps still walk through the rooms

/** Format yaw degrees (0 = N, 90 = W, 180 = S, 270 = E) into crisp compass bearing. */
function formatCompass(yaw: number): string {
  const cw = (((-yaw) % 360) + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const dir = dirs[Math.round(cw / 45) % 8];
  const deg = String(Math.round(cw) % 360).padStart(3, "0");
  return `${deg}° ${dir}`;
}

/** Reduced motion: one still per chapter, and one per picture in the gallery. */
function stillFor(progress: number) {
  const chapter = Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(progress + 0.12)));
  if (chapter !== 3) return chapter;
  const { height, hold, steps } = CHAPTERS[3];
  return 3 + ((stepAt(3, progress) + 0.6) / steps) * (hold / height);
}

export default function HouseCanvas({ atmosphere, onReady, onMove }: HouseCanvasProps) {
  const holder = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const dirtyRef = useRef(true);
  const atmosphereRef = useRef<AtmosphereMode>(atmosphere);
  const [failed, setFailed] = useState(false);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    atmosphereRef.current = atmosphere;
    stageRef.current?.setAtmosphere(atmosphere);
    dirtyRef.current = true;
  }, [atmosphere]);

  useEffect(() => {
    const host = holder.current;
    if (!host) return;
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)!);
    const texts = sections.map((s) => s.querySelector<HTMLElement>("[data-chapter-text]")!);
    const notes = [...document.querySelectorAll<HTMLElement>("[data-note]")];
    const marker = document.querySelector<SVGGElement>("[data-plan-marker]");
    const headingEl = document.querySelector<HTMLElement>("[data-hud-heading]");
    const progressBarEl = document.querySelector<HTMLElement>("[data-hud-progress]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;

    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    host.appendChild(canvas);
    let stage: Stage | null = null;
    let alive = true;
    dirtyRef.current = true;

    const fail = () => {
      stage = null;
      stageRef.current = null;
      if (alive) setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", fail);

    let tops: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      tops = sections.map((s) => s.offsetTop);
      heights = sections.map((s) => s.offsetHeight);
      stage?.resize(host.clientWidth, host.clientHeight);
      dirtyRef.current = true;
    };
    const readScroll = () => {
      const y = window.scrollY;
      let i = tops.length - 1;
      while (i > 0 && y < tops[i]) i--;
      return Math.min(ROUTE_END, Math.max(0, i + (y - tops[i]) / heights[i]));
    };

    const pointer = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    measure();
    let progress = readScroll();
    let lastTime = performance.now();
    let pace = 1 / 60;
    let lastKey = "";
    let lastHeading = "";
    let frame = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Averaged, so one late frame makes the camera glide on rather than jump
      pace += (Math.min(0.1, (now - lastTime) / 1000) - pace) * 0.15;
      const dt = pace;
      lastTime = now;
      const target = readScroll();
      const before = progress;
      if (reduced.matches) progress = target;
      else {
        const step = (target - progress) * (1 - Math.exp(-dt * 7.5));
        progress += Math.min(MAX_SPEED * dt, Math.max(-MAX_SPEED * dt, step));
      }

      texts.forEach((el, i) => {
        const opacity = chapterOpacity(i, progress);
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = opacity > 0.4 ? "auto" : "none";
      });
      const current = Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(progress + 0.12)));
      const step = stepAt(current, progress);
      const key = `${current}/${step}`;
      if (key !== lastKey) {
        lastKey = key;
        dirtyRef.current = true;
        startTransition(() => setChapter(current));
        onMove(current, step);
      }

      const spot = poseAt(reduced.matches ? stillFor(progress) : progress);
      marker?.setAttribute("transform", `translate(${spot.x} ${spot.z}) rotate(${-spot.yaw})`);

      if (headingEl) {
        const hdg = formatCompass(spot.yaw - look.x * 3.4);
        if (hdg !== lastHeading) {
          lastHeading = hdg;
          headingEl.textContent = hdg;
        }
      }
      if (progressBarEl) {
        const ratio = Math.min(1, Math.max(0, progress / ROUTE_END));
        progressBarEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (!stage) return;
      if (reduced.matches) {
        if (dirtyRef.current || before !== progress) stage.render(stillFor(progress), 0, 0, 0);
      } else {
        look.x += (pointer.x - look.x) * (1 - Math.exp(-dt * 3));
        look.y += (pointer.y - look.y) * (1 - Math.exp(-dt * 3));
        stage.render(progress, now / 1000, look.x, look.y);
      }
      dirtyRef.current = false;
      notes.forEach((el, i) => {
        const { from, to, at } = NOTES[i];
        const opacity = windowOpacity(from, to, progress);
        const projected = opacity > 0 ? stage!.project(at) : null;
        el.style.opacity = projected ? opacity.toFixed(3) : "0";
        if (projected) el.style.transform = `translate(${projected[0].toFixed(1)}px, ${projected[1].toFixed(1)}px)`;
      });
    };

    const start = () => {
      if (!alive) return;
      frame = requestAnimationFrame(tick);
      onReady();
    };
    createStage(
      canvas,
      PROJECTS.map((p) => p.image),
      phone,
      atmosphereRef.current,
      () => {
        dirtyRef.current = true;
      }
    )
      .then((ready) => {
        if (!alive) return ready.dispose();
        stage = ready;
        stageRef.current = ready;
        ready.setAtmosphere(atmosphereRef.current);
        measure();
      })
      .catch((error) => {
        console.warn("3D house unavailable, showing photos instead.", error);
        fail();
      })
      .then(start);

    const observer = new ResizeObserver(measure);
    observer.observe(host);
    observer.observe(document.body);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", fail);
      stageRef.current = null;
      stage?.dispose();
      canvas.remove();
    };
  }, [onReady, onMove]);

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 bg-obsidian">
      <div ref={holder} className={`absolute inset-0 ${failed ? "hidden" : ""}`} />
      {failed ? (
        <Image src={STILLS[chapter]} alt="" fill sizes="100vw" className="object-cover brightness-75" />
      ) : null}
      <div className="house-vignette absolute inset-0" />
    </div>
  );
}
