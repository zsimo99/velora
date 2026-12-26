"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { NOTES } from "@/data/house";
import { PROJECTS } from "@/data/studio";
import { CHAPTERS, ROUTE_END, chapterOpacity, poseAt, stepAt, windowOpacity } from "@/three/route";
import { createStage, type Stage } from "@/three/stage";

interface HouseCanvasProps {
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
const MAX_SPEED = 0.95; // chapters per second, so menu jumps still walk through the rooms

/** Reduced motion: one still per chapter, and one per picture in the gallery. */
function stillFor(progress: number) {
  const chapter = Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(progress + 0.12)));
  if (chapter !== 3) return chapter;
  const { height, hold, steps } = CHAPTERS[3];
  return 3 + ((stepAt(3, progress) + 0.6) / steps) * (hold / height);
}

export default function HouseCanvas({ onReady, onMove }: HouseCanvasProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const host = holder.current;
    if (!host) return;
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)!);
    const texts = sections.map((s) => s.querySelector<HTMLElement>("[data-chapter-text]")!);
    const notes = [...document.querySelectorAll<HTMLElement>("[data-note]")];
    const marker = document.querySelector<SVGGElement>("[data-plan-marker]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;

    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    host.appendChild(canvas);
    let stage: Stage | null = null;
    let alive = true;
    let dirty = true;
    const fail = () => {
      stage = null;
      if (alive) setFailed(true);
    };
    try {
      stage = createStage(canvas, PROJECTS.map((p) => p.image), phone, () => (dirty = true));
    } catch (error) {
      console.warn("3D house unavailable, showing photos instead.", error);
      fail();
    }
    canvas.addEventListener("webglcontextlost", fail);

    let tops: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      tops = sections.map((s) => s.offsetTop);
      heights = sections.map((s) => s.offsetHeight);
      stage?.resize(host.clientWidth, host.clientHeight);
      dirty = true;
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
    let lastKey = "";
    let frame = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const target = readScroll();
      const before = progress;
      if (reduced.matches) progress = target;
      else {
        const step = (target - progress) * (1 - Math.exp(-dt * 5.5));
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
        dirty = true;
        setChapter(current);
        onMove(current, step);
      }

      const spot = poseAt(reduced.matches ? stillFor(progress) : progress);
      marker?.setAttribute("transform", `translate(${spot.x} ${spot.z}) rotate(${-spot.yaw})`);

      if (!stage) return;
      if (reduced.matches) {
        // Nothing animates, so only draw when the still changes
        if (dirty || before !== progress) stage.render(stillFor(progress), 0, 0, 0);
      } else {
        look.x += (pointer.x - look.x) * (1 - Math.exp(-dt * 3));
        look.y += (pointer.y - look.y) * (1 - Math.exp(-dt * 3));
        stage.render(progress, now / 1000, look.x, look.y);
      }
      dirty = false;
      notes.forEach((el, i) => {
        const { from, to, at } = NOTES[i];
        const opacity = windowOpacity(from, to, progress);
        const spot = opacity > 0 ? stage!.project(at) : null;
        el.style.opacity = spot ? opacity.toFixed(3) : "0";
        if (spot) el.style.transform = `translate(${spot[0].toFixed(1)}px, ${spot[1].toFixed(1)}px)`;
      });
    };

    const start = () => {
      if (!alive) return;
      frame = requestAnimationFrame(tick);
      onReady();
    };
    if (stage) stage.compile().then(start, start);
    else start();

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
