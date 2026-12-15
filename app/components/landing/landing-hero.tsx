"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./landing-hero.css";

const SHEET_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85";

const SRC = {
  LA: [0, 0.06, 0.47, 0.4],
  RA: [0.53, 0.06, 0.47, 0.4],
  LB: [0, 0.55, 0.47, 0.4],
  RB: [0.53, 0.55, 0.47, 0.4],
} as const;

type RectTuple = readonly [number, number, number, number];

const NAV_DROPDOWNS = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      { label: "Overview", href: "/" },
      { label: "Daily Tasks", href: "/tasks" },
      { label: "Goals", href: "/goals" },
      { label: "Projects", href: "/projects" },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    items: [
      { label: "Learning & Skills", href: "/learning" },
      { label: "GitHub & Open Source", href: "/github" },
      { label: "SIH", href: "/sih" },
      { label: "GSoC", href: "/gsoc" },
      { label: "Exam Prep", href: "/exams" },
      { label: "Academics", href: "/academics" },
    ],
  },
  {
    id: "lifestyle",
    label: "Lifestyle",
    items: [
      { label: "Fitness", href: "/fitness" },
      { label: "Habits & Routine", href: "/habits" },
      { label: "Finance", href: "/finance" },
    ],
  },
] as const;

const FEATURE_PILLARS = [
  {
    label: "Tasks",
    path: "M3 15c0-7 5-12 14-12-1 9-6 14-13 13l-1 2-2-1z",
  },
  {
    label: "Goals",
    path: "M10 1l8 4.5v9L10 19l-8-4.5v-9zM10 6l-4 2.3v4.4L10 15l4-2.3V8.3z",
  },
  {
    label: "Projects",
    path: "M1 5q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0zm0 7q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0z",
  },
  {
    label: "Skills",
    path: "M10 1a9 9 0 110 18 9 9 0 010-18zm0 3a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z",
  },
  {
    label: "Fitness",
    path: "M1 17L7 6l3 5 3-7 6 13z",
  },
  {
    label: "Finance",
    path: "M10 1l9 4-9 4-9-4zm-9 8l9 4 9-4v3l-9 4-9-4zm0 5l9 4 9-4v2l-9 4-9-4z",
  },
] as const;

function hash(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smooth(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function mixAt(t: number, on: number, off: number, dur: number): number {
  return smooth(on, on + dur, t) * (1 - smooth(off, off + dur, t));
}

declare global {
  interface Window {
    __render?: (sec: number) => void;
  }
}

export default function LandingHero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const fA = document.createElement("canvas");
    const fB = document.createElement("canvas");
    const fACtx = fA.getContext("2d", { willReadFrequently: true });
    const fBCtx = fB.getContext("2d", { willReadFrequently: true });
    if (!fACtx || !fBCtx) return;

    let W = 0;
    let H = 0;
    let DPR = 1;
    let step = 7;
    let rowStep = 14.35;
    let cols = 0;
    let rows = 0;
    let R = 3.22;
    let seeds = new Float32Array(0);

    let tiles: {
      LA: HTMLCanvasElement;
      RA: HTMLCanvasElement;
      LB: HTMLCanvasElement;
      RB: HTMLCanvasElement;
    } | null = null;

    let rafId = 0;
    let disposed = false;

    function buildTile(
      img: HTMLImageElement,
      rect: RectTuple
    ): HTMLCanvasElement {
      const sx = rect[0] * img.naturalWidth;
      const sy = rect[1] * img.naturalHeight;
      const sw = rect[2] * img.naturalWidth;
      const sh = rect[3] * img.naturalHeight;
      const tw = 420;
      const th = Math.max(1, Math.round((tw * sh) / sw));
      const tile = document.createElement("canvas");
      tile.width = tw;
      tile.height = th;
      const tCtx = tile.getContext("2d");
      if (tCtx) {
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = "high";
        tCtx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
      }
      return tile;
    }

    function resize() {
      if (!hero || !canvas) return;
      W = hero.clientWidth || window.innerWidth;
      H = hero.clientHeight || window.innerHeight;
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(W * DPR));
      canvas.height = Math.max(1, Math.round(H * DPR));

      step = Math.max(5, W / 205);
      rowStep = step * 2.05;
      cols = Math.max(1, Math.ceil(W / step));
      rows = Math.max(1, Math.ceil(H / rowStep));
      R = step * 0.46;

      fA.width = cols;
      fA.height = rows;
      fB.width = cols;
      fB.height = rows;

      seeds = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          seeds[j * cols + i] =
            0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7);
        }
      }
    }

    function drawHand(
      fCtx: CanvasRenderingContext2D,
      tile: HTMLCanvasElement,
      isLeft: boolean,
      t: number
    ) {
      const LOOP = 20;
      const a = (2 * Math.PI * t) / LOOP;
      const ph = isLeft ? 0 : Math.PI;
      const portrait = H > W;
      const hw = W * (portrait ? 0.66 : 0.53);
      const hh = (hw * (0.4 * 1520)) / (0.47 * 2688);
      const cy = H * (portrait ? 0.66 : 0.54);
      const reach =
        (0.035 * Math.sin(a + ph) + 0.012 * Math.sin(2 * a + 1.3 + ph)) * W;
      const sc = 1 + 0.07 * Math.sin(a + 0.9 + ph);
      const rot = (isLeft ? 1 : -1) * 0.045 * Math.sin(a + 2.1 + ph);
      const x = isLeft ? reach - W * 0.045 : W - hw + W * 0.045 - reach;
      const pivotX = isLeft ? 0 : W;

      fCtx.save();
      fCtx.scale(cols / W, rows / H);
      fCtx.translate(pivotX, cy);
      fCtx.rotate(rot);
      fCtx.scale(sc, sc);
      fCtx.translate(-pivotX, -cy);
      fCtx.drawImage(tile, x, cy - hh / 2, hw, hh);
      fCtx.restore();
    }

    const LEVELS = [0, 0.26, 0.52, 0.78, 1];

    function render(rawSec: number) {
      if (!ctx || !fACtx || !fBCtx || !cols || !rows) return;
      const LOOP = 20;
      const t = ((rawSec % LOOP) + LOOP) % LOOP;

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (!tiles) return;

      fACtx.fillStyle = "#ffffff";
      fACtx.fillRect(0, 0, cols, rows);
      drawHand(fACtx, tiles.LA, true, t);
      drawHand(fACtx, tiles.RA, false, t);

      fBCtx.fillStyle = "#ffffff";
      fBCtx.fillRect(0, 0, cols, rows);
      drawHand(fBCtx, tiles.LB, true, t);
      drawHand(fBCtx, tiles.RB, false, t);

      const dA = fACtx.getImageData(0, 0, cols, rows).data;
      const dB = fBCtx.getImageData(0, 0, cols, rows).data;

      const mL = mixAt(t, 6.2, 14.6, 1.6);
      const mR = mixAt(t, 2.4, 10.4, 1.6);
      const tick = Math.floor(t * 7);
      const portrait = H > W;
      const qCenterY = portrait ? 0.33 : 0.385;
      const qWidthX = portrait ? 0.44 : 0.2;
      const halfCols = cols / 2;

      ctx.fillStyle = "#0d0d0d";
      ctx.beginPath();

      for (let j = 0; j < rows; j++) {
        const y = (j + 0.5) * rowStep;
        const ey = (y / H - qCenterY) / 0.085;
        const rowJump = hash(j, tick) > 0.965;
        const shift = rowJump ? Math.round((hash(tick, j) - 0.5) * 8) : 0;

        for (let i = 0; i < cols; i++) {
          const sx = clamp(i - shift, 0, cols - 1);
          const idx = j * cols + sx;
          const seed = seeds[idx];
          const m = sx < halfCols ? mL : mR;
          const useB = seed < m;
          const lum = (useB ? dB : dA)[idx * 4] / 255;

          let v = clamp((1 - lum - 0.16) / 0.42, 0, 1);
          if (v <= 0) continue;

          if (m > 0.001 && m < 0.999) {
            const dist = Math.abs(seed - m);
            if (dist < 0.12) {
              v *= dist / 0.12;
              if (hash(sx + tick, j) <= 0.4) {
                v *= 0.3;
              }
            }
          }

          v *= 0.86 + 0.14 * Math.sin(t * 3.2 + seed * 40);

          const x = (i + 0.5) * step;
          const cx = Math.abs((i + 0.5) / cols - 0.5);
          v *= smooth(0.035, 0.11, cx);

          const ex = cx / qWidthX;
          v *= smooth(0.85, 1.25, Math.hypot(ex, ey));

          let level = 0;
          for (let k = LEVELS.length - 1; k >= 1; k--) {
            if (v >= LEVELS[k] - 0.13) {
              level = LEVELS[k];
              break;
            }
          }
          if (level === 0) continue;

          const rad = R * (level === LEVELS[1] ? 0.38 : level);
          ctx.moveTo(x + rad, y);
          ctx.arc(x, y, rad, 0, Math.PI * 2);
        }
      }

      ctx.fill();
    }

    resize();
    window.addEventListener("resize", resize);
    window.__render = render;

    const t0 = performance.now();
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      tiles = {
        LA: buildTile(img, SRC.LA),
        RA: buildTile(img, SRC.RA),
        LB: buildTile(img, SRC.LB),
        RB: buildTile(img, SRC.RB),
      };
    };
    img.src = SHEET_URL;

    function loop(now: number) {
      if (disposed) return;
      render((now - t0) / 1000);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      if (window.__render === render) {
        delete window.__render;
      }
    };
  }, []);

  return (
    <section ref={heroRef} className="akshat-hero">
      <canvas id="dots" ref={canvasRef} className="akshat-hero-canvas" />

      <nav ref={navRef} className="akshat-hero-nav" aria-label="Primary">
        <Link href="/" className="akshat-hero-brand">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z"
              fill="currentColor"
            />
            <circle cx="12" cy="17.5" r="2" fill="currentColor" />
          </svg>
          <span>Akshat OS</span>
        </Link>

        {NAV_DROPDOWNS.map((group) => {
          const isOpen = openMenu === group.id;
          return (
            <div key={group.id} className="akshat-hero-menu-group">
              <button
                type="button"
                className="akshat-hero-nav-btn"
                aria-expanded={isOpen}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenMenu((prev) => (prev === group.id ? null : group.id))
                }
              >
                <span>{group.label}</span>
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 4.5L6 7.5L9 4.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {isOpen && (
                <div role="menu" className="akshat-hero-dropdown">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="akshat-hero-dropdown-link"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <Link href="/login" className="akshat-hero-signin">
          Sign In
        </Link>
      </nav>

      <div className="akshat-hero-copy">
        <h1 className="akshat-hero-h1">
          <span className="akshat-hero-h1-mute">Build your</span>
          best self.
        </h1>
        <p className="akshat-hero-sub">
          Your tasks, goals, projects and learning in one place. Real progress,
          no fake productivity.
        </p>
        <div className="akshat-hero-cta rainbow-cta">
          <Link href="/login?mode=signup" className="akshat-hero-cta-btn">
            Get started
          </Link>
        </div>
      </div>

      <div className="akshat-hero-logos" aria-label="Core sections">
        {FEATURE_PILLARS.map((pillar) => (
          <div key={pillar.label} className="akshat-hero-logo-item">
            <svg
              width="17"
              height="17"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={pillar.path} />
            </svg>
            <span>{pillar.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
