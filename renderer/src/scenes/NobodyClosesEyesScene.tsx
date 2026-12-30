import React, { useEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

import { Captions } from "../lib/Captions";
import { createCustomFaceTexture } from "../lib/faces";
import { dampedSpring, FilmicToneSetup, smootherstep, useGlbMap } from "../lib/motion";
import {
  makeFabricPack,
  makeKnitRibPack,
  makePlaidTweedPack,
  makeStoneBrickPack,
  makeWarmSkinTexture,
  makeWoodPlanksPack,
} from "../lib/pbr";
import { WORDS } from "./nobodyClosesEyesTimings";

const MODEL_MANIFEST = {
  leo: "models/nobody-closes-their-eyes/leo.glb",
  maya: "models/nobody-closes-their-eyes/maya.glb",
  sam: "models/nobody-closes-their-eyes/sam.glb",
  clara: "models/nobody-closes-their-eyes/clara.glb",
  watcher: "models/nobody-closes-their-eyes/watcher.glb",
  town: "models/nobody-closes-their-eyes/town_square.glb",
  watch: "models/nobody-closes-their-eyes/dropped_watch.glb",
} as const;

type FaceKey =
  | "wide_unblinking"
  | "wide_jittery"
  | "wide_cocky"
  | "wide_worried"
  | "dust_stinging"
  | "squeezed_shut"
  | "pure_terror"
  | "watcher_glow";

function buildStoryFaces(): Record<FaceKey, THREE.CanvasTexture> {
  const drawSweatDrop = (ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1.0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const grad = ctx.createLinearGradient(0, -18, 0, 22);
    grad.addColorStop(0, "#e0f2fe");
    grad.addColorStop(1, "#38bdf8");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#0369a1";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(18, 4, 0, 20);
    ctx.quadraticCurveTo(-18, 4, 0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Specular highlight
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(-4, 2, 3.2, 6.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawWideEye = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    pupilR: number,
    opts: {
      bloodshot?: "none" | "mild" | "heavy";
      bags?: "none" | "tired" | "exhausted";
      redRim?: boolean;
      watery?: boolean;
    } = {}
  ) => {
    const { bloodshot = "mild", bags = "tired", redRim = false, watery = false } = opts;

    // 1. Multi-layered tired purple-brown under-eye bags + crisp fatigue creases (clearly visible at wide & close shots!)
    if (bags !== "none") {
      const bagDepth = bags === "exhausted" ? 1.0 : 0.78;
      // Rich dark plum-brown shadow crescent directly beneath lower eyelid
      const bagGrad = ctx.createRadialGradient(cx, cy + ry * 0.58, rx * 0.20, cx, cy + ry * 0.58, rx * 1.25);
      bagGrad.addColorStop(0, `rgba(82, 40, 74, ${0.68 * bagDepth})`);
      bagGrad.addColorStop(0.58, `rgba(104, 54, 82, ${0.44 * bagDepth})`);
      bagGrad.addColorStop(1, "rgba(104, 54, 82, 0)");
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.66, rx * 1.22, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Primary bold dark fatigue crease line
      ctx.strokeStyle = `rgba(56, 26, 46, ${0.88 * bagDepth})`;
      ctx.lineWidth = bags === "exhausted" ? 9.5 : 7.5;
      ctx.beginPath();
      ctx.arc(cx, cy + ry * 0.16, rx * 1.08, Math.PI * 0.14, Math.PI * 0.86, false);
      ctx.stroke();

      // Secondary deeper tired crease underneath
      if (bags === "exhausted") {
        ctx.strokeStyle = "rgba(68, 32, 54, 0.68)";
        ctx.lineWidth = 6.0;
        ctx.beginPath();
        ctx.arc(cx, cy + ry * 0.34, rx * 0.96, Math.PI * 0.22, Math.PI * 0.78, false);
        ctx.stroke();
      }
    }

    // 2. Sclera with subtle warm upper shadow
    ctx.fillStyle = redRim ? "#fff5f5" : "#fcfbf7";
    ctx.strokeStyle = redRim ? "#6b1d28" : "#121016";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clip interior details inside the sclera
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
    ctx.clip();

    // Branching crimson bloodshot veins!
    if (bloodshot !== "none") {
      ctx.strokeStyle = bloodshot === "heavy" ? "rgba(218, 42, 48, 0.74)" : "rgba(204, 62, 62, 0.42)";
      ctx.lineWidth = bloodshot === "heavy" ? 3.8 : 2.8;
      // Left corner vein + fork
      ctx.beginPath();
      ctx.moveTo(cx - rx + 2, cy - 8);
      ctx.lineTo(cx - rx * 0.55, cy - 3);
      ctx.lineTo(cx - rx * 0.34, cy - 11);
      ctx.moveTo(cx - rx * 0.55, cy - 3);
      ctx.lineTo(cx - rx * 0.38, cy + 5);
      // Right corner vein + fork
      ctx.moveTo(cx + rx - 2, cy + 6);
      ctx.lineTo(cx + rx * 0.52, cy + 2);
      ctx.lineTo(cx + rx * 0.34, cy + 10);
      ctx.moveTo(cx + rx * 0.52, cy + 2);
      ctx.lineTo(cx + rx * 0.36, cy - 6);
      if (bloodshot === "heavy") {
        // Extra bottom tired vein
        ctx.moveTo(cx - 10, cy + ry - 2);
        ctx.lineTo(cx - 4, cy + ry * 0.54);
        ctx.moveTo(cx + 14, cy + ry - 4);
        ctx.lineTo(cx + 8, cy + ry * 0.58);
      }
      ctx.stroke();
    }

    // Glistening watery lower meniscus if stinging!
    if (watery) {
      ctx.fillStyle = "rgba(125, 211, 252, 0.52)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.65, rx * 0.85, ry * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp outer eye outline
    ctx.strokeStyle = "#121016";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pupil + subtle iris ring + bright catchlight
    ctx.fillStyle = "#100e14";
    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - pupilR * 0.35, cy - pupilR * 0.35, Math.max(4, pupilR * 0.34), 0, Math.PI * 2);
    ctx.fill();
  };

  const drawSubtleCheeks = (ctx: CanvasRenderingContext2D, alpha = 0.16) => {
    for (const cx of [116, 396]) {
      const g = ctx.createRadialGradient(cx, 294, 4, cx, 294, 34);
      g.addColorStop(0, `rgba(218, 108, 92, ${alpha})`);
      g.addColorStop(1, "rgba(218, 108, 92, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, 294, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  return {
    wide_unblinking: createCustomFaceTexture((ctx) => {
      drawSubtleCheeks(ctx, 0.14);
      // Tense strained eyebrows + subtle forehead tension lines
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(174, 168, 42, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(338, 168, 42, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      drawWideEye(ctx, 174, 224, 44, 52, 15, { bloodshot: "mild", bags: "exhausted" });
      drawWideEye(ctx, 338, 224, 44, 52, 15, { bloodshot: "mild", bags: "exhausted" });

      // Dry tense flat mouth with tiny corner dimples
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(210, 348);
      ctx.quadraticCurveTo(256, 342, 302, 348);
      ctx.stroke();
    }),

    wide_jittery: createCustomFaceTexture((ctx) => {
      drawSubtleCheeks(ctx, 0.22);
      // Sky-high wired brows + forehead stress lines
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(172, 152, 46, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(340, 152, 46, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      drawWideEye(ctx, 172, 222, 48, 56, 11, { bloodshot: "heavy", bags: "exhausted", redRim: true });
      drawWideEye(ctx, 340, 222, 48, 56, 11, { bloodshot: "heavy", bags: "exhausted", redRim: true });
      drawSweatDrop(ctx, 412, 164, 0.95);

      // Wired clenched espresso grin
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.roundRect(188, 322, 136, 58, 22);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(224, 324);
      ctx.lineTo(224, 378);
      ctx.moveTo(256, 324);
      ctx.lineTo(256, 378);
      ctx.moveTo(288, 324);
      ctx.lineTo(288, 378);
      ctx.stroke();
    }),

    wide_cocky: createCustomFaceTexture((ctx) => {
      drawSubtleCheeks(ctx, 0.16);
      // Cocky asymmetric brows (still has subtle tired eye bags because nobody sleeps!)
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(132, 154);
      ctx.lineTo(212, 168);
      ctx.moveTo(300, 162);
      ctx.quadraticCurveTo(340, 136, 382, 158);
      ctx.stroke();

      drawWideEye(ctx, 176, 224, 41, 47, 17, { bloodshot: "mild", bags: "tired" });
      drawWideEye(ctx, 336, 224, 41, 47, 17, { bloodshot: "mild", bags: "tired" });

      // Cocky smirk
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(204, 348);
      ctx.quadraticCurveTo(266, 372, 318, 320);
      ctx.stroke();
    }),

    wide_worried: createCustomFaceTexture((ctx) => {
      drawSubtleCheeks(ctx, 0.15);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(126, 168);
      ctx.quadraticCurveTo(174, 154, 212, 126);
      ctx.moveTo(386, 168);
      ctx.quadraticCurveTo(338, 154, 300, 126);
      ctx.stroke();

      drawWideEye(ctx, 174, 226, 44, 52, 14, { bloodshot: "mild", bags: "exhausted" });
      drawWideEye(ctx, 338, 226, 44, 52, 14, { bloodshot: "mild", bags: "exhausted" });
      drawSweatDrop(ctx, 102, 168, 0.85);

      // Worried tense teeth grimace
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(194, 374);
      ctx.quadraticCurveTo(192, 322, 256, 320);
      ctx.quadraticCurveTo(320, 322, 318, 374);
      ctx.quadraticCurveTo(256, 388, 194, 374);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    dust_stinging: createCustomFaceTexture((ctx) => {
      // Straining asymmetric brows
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(124, 162);
      ctx.lineTo(212, 140);
      ctx.moveTo(300, 156);
      ctx.lineTo(384, 178);
      ctx.stroke();

      // Left eye stretched wide in panic; Right eye red, watery, stinging!
      drawWideEye(ctx, 174, 224, 46, 54, 12, { bloodshot: "heavy", bags: "exhausted" });
      drawWideEye(ctx, 338, 226, 42, 35, 11, { bloodshot: "heavy", bags: "exhausted", redRim: true, watery: true });

      // Glistening blue teardrop rolling down cheek + nervous temple sweat!
      drawSweatDrop(ctx, 358, 294, 1.05);
      drawSweatDrop(ctx, 104, 166, 0.85);

      // Gritting panic mouth
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(194, 372);
      ctx.quadraticCurveTo(256, 320, 318, 372);
      ctx.quadraticCurveTo(256, 392, 194, 372);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    squeezed_shut: createCustomFaceTexture((ctx) => {
      // Exhausted under-eye shadows still visible beneath tightly squeezed shut lids!
      for (const cx of [174, 338]) {
        const g = ctx.createRadialGradient(cx, 252, 8, cx, 252, 46);
        g.addColorStop(0, "rgba(96, 52, 82, 0.42)");
        g.addColorStop(1, "rgba(96, 52, 82, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, 252, 46, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(130, 184);
      ctx.lineTo(214, 226);
      ctx.lineTo(130, 268);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(382, 184);
      ctx.lineTo(298, 226);
      ctx.lineTo(382, 268);
      ctx.stroke();

      drawSweatDrop(ctx, 412, 162, 1.0);
      drawSweatDrop(ctx, 358, 294, 0.9);

      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(202, 354);
      ctx.quadraticCurveTo(256, 326, 310, 354);
      ctx.stroke();
    }),

    pure_terror: createCustomFaceTexture((ctx) => {
      // High trembling horror brows
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(124, 150);
      ctx.quadraticCurveTo(174, 118, 214, 134);
      ctx.moveTo(388, 150);
      ctx.quadraticCurveTo(338, 118, 298, 134);
      ctx.stroke();

      // Maximum bulging bloodshot saucer eyes + heavy dark eye bags + pinpoint fear pupils!
      drawWideEye(ctx, 172, 222, 50, 58, 8.5, { bloodshot: "heavy", bags: "exhausted", redRim: true });
      drawWideEye(ctx, 340, 222, 50, 58, 8.5, { bloodshot: "heavy", bags: "exhausted", redRim: true });
      drawSweatDrop(ctx, 98, 162, 1.05);
      drawSweatDrop(ctx, 414, 174, 0.9);

      // Wide gasped scream oval
      ctx.fillStyle = "#1b0e18";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.ellipse(256, 358, 44, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbfaf6";
      ctx.beginPath();
      ctx.roundRect(228, 310, 56, 17, 6);
      ctx.fill();
    }),

    watcher_glow: createCustomFaceTexture((ctx) => {
      ctx.save();
      ctx.shadowColor = "#c084fc";
      ctx.shadowBlur = 32;
      ctx.fillStyle = "#e879f9";
      ctx.beginPath();
      ctx.moveTo(124, 206);
      ctx.quadraticCurveTo(176, 178, 222, 228);
      ctx.quadraticCurveTo(174, 260, 124, 206);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(388, 206);
      ctx.quadraticCurveTo(336, 178, 290, 228);
      ctx.quadraticCurveTo(338, 260, 388, 206);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(174, 218, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(338, 218, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#d8b4fe";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 298, 64, Math.PI * 0.14, Math.PI * 0.86, false);
      ctx.stroke();
      ctx.restore();
    }),
  };
}

function buildRuleSignTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#efe3c6";
  ctx.fillRect(0, 0, 1024, 640);
  for (let y = 0; y < 640; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? "rgba(110, 74, 38, 0.06)" : "rgba(255, 255, 255, 0.04)";
    ctx.fillRect(0, y, 1024, 4);
  }

  ctx.strokeStyle = "#8b1e24";
  ctx.lineWidth = 26;
  ctx.strokeRect(28, 28, 968, 584);
  ctx.strokeStyle = "#2b1b12";
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 52, 920, 536);

  // Corner iron bolt heads
  ctx.fillStyle = "#3a3234";
  for (const [bx, by] of [[78, 78], [946, 78], [78, 562], [946, 562]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized Giant Wide-Open Eye icon
  ctx.save();
  ctx.translate(512, 186);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1a1316";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(-148, 0);
  ctx.quadraticCurveTo(0, -110, 148, 0);
  ctx.quadraticCurveTo(0, 110, -148, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#7e22ce";
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#110d14";
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-14, -14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#8b1e24";
  ctx.font = "900 94px 'Arial Black', 'Segoe UI', sans-serif";
  ctx.fillText("DO NOT BLINK!", 512, 405);

  ctx.fillStyle = "#1e1714";
  ctx.font = "800 48px 'Segoe UI', sans-serif";
  ctx.fillText("BRIGHTWATCH TOWN LAW #1", 512, 492);

  ctx.fillStyle = "#5c3b28";
  ctx.font = "700 36px 'Segoe UI', sans-serif";
  ctx.fillText("KEEP EYES OPEN AT ALL TIMES", 512, 550);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 1024x1024 ornate 3:00 AM Roman-numeral clock / pocket-watch dial texture (with optional crack!). */
function buildClockDialTexture(cracked = false): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const cx = S / 2;
  const cy = S / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 500);
  grad.addColorStop(0, "#fdf8eb");
  grad.addColorStop(0.82, "#efe2c0");
  grad.addColorStop(1, "#cbb384");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Outer brass ring & minute ticks
  ctx.strokeStyle = "#3a2a18";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 465, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 430, 0, Math.PI * 2);
  ctx.stroke();

  const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  ctx.fillStyle = "#1f1610";
  ctx.font = "900 68px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(romans[i], cx + Math.cos(a) * 355, cy + Math.sin(a) * 355);
  }

  // Hands frozen at 3:00 AM!
  ctx.strokeStyle = "#1a1412";
  ctx.lineCap = "round";
  // Minute hand pointing to XII
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 40);
  ctx.lineTo(cx, cy - 295);
  ctx.stroke();
  // Hour hand pointing to III
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy);
  ctx.lineTo(cx + 210, cy);
  ctx.stroke();

  // Center brass rivet
  ctx.fillStyle = "#b8892c";
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();

  // Dramatic cracked crystal lines on Maya's dropped pocket watch!
  if (cracked) {
    ctx.strokeStyle = "rgba(45, 58, 72, 0.58)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 180, cy - 110);
    ctx.lineTo(cx - 20, cy + 12);
    ctx.lineTo(cx + 260, cy + 95);
    ctx.moveTo(cx - 20, cy + 12);
    ctx.lineTo(cx - 95, cy + 280);
    ctx.moveTo(cx - 20, cy + 12);
    ctx.lineTo(cx + 120, cy - 260);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

function makeSoftOrbTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, outerColor);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function setFaceOnRig(rig: THREE.Object3D | undefined, tex: THREE.CanvasTexture, emissive = false) {
  if (!rig) return;
  const decal = rig.getObjectByName("FaceDecal") as THREE.Mesh | undefined;
  if (!decal) return;
  let mat = decal.material as THREE.MeshStandardMaterial;
  if (!mat || !(mat instanceof THREE.MeshStandardMaterial) || !mat.userData.__faceReady) {
    mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.04,
      roughness: emissive ? 0.25 : 0.48,
      metalness: 0.0,
      emissive: emissive ? new THREE.Color("#e879f9") : new THREE.Color("#000000"),
      emissiveMap: emissive ? tex : null,
      emissiveIntensity: emissive ? 2.2 : 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    mat.userData.__faceReady = true;
    decal.material = mat;
  } else if (mat.map !== tex) {
    mat.map = tex;
    if (emissive) mat.emissiveMap = tex;
    mat.needsUpdate = true;
  }
}

interface RigHandles {
  root: THREE.Group;
  torso?: THREE.Object3D;
  head?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
}

function extractRig(group?: THREE.Group): RigHandles | undefined {
  if (!group) return undefined;
  return {
    root: group,
    torso: group.getObjectByName("Torso"),
    head: group.getObjectByName("Head"),
    leftArm: group.getObjectByName("LeftArm"),
    rightArm: group.getObjectByName("RightArm"),
    leftLeg: group.getObjectByName("LeftLeg"),
    rightLeg: group.getObjectByName("RightLeg"),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Starry twilight sky with glowing moon + atmospheric soft orbs (dust, coffee steam, shadow motes). */
const AtmosphereField: React.FC<{ frame: number }> = ({ frame }) => {
  const goldOrb = useMemo(() => makeSoftOrbTexture("rgba(255,232,165,0.95)", "rgba(245,180,92,0.35)"), []);
  const purpleOrb = useMemo(() => makeSoftOrbTexture("rgba(232,155,255,0.95)", "rgba(155,70,245,0.30)"), []);
  const steamOrb = useMemo(() => makeSoftOrbTexture("rgba(255,248,236,0.78)", "rgba(230,224,216,0.18)"), []);
  const dustOrb = useMemo(() => makeSoftOrbTexture("rgba(255,216,138,0.95)", "rgba(218,162,86,0.45)"), []);
  const starOrb = useMemo(() => makeSoftOrbTexture("rgba(255,252,240,0.95)", "rgba(190,210,255,0.22)"), []);

  const afterBlink = frame >= 638;
  const watcherBehind = frame >= 746;
  const t = frame / 30;

  // High starry twilight sky dots behind the archway
  const stars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 67) % 100) / 100 * 32 - 16,
        y: 12.5 + ((i * 43) % 100) / 100 * 11,
        z: -24 - (i % 5) * 2.5,
        size: 0.22 + (i % 4) * 0.11,
        phase: i * 1.4,
      })),
    []
  );

  // Ambient twilight fireflies / post-blink purple chill motes
  const ambientMotes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 73) % 100) / 100 * 12 - 6,
        y: 1.2 + ((i * 37) % 100) / 100 * 6.2,
        z: -11 + ((i * 53) % 100) / 100 * 17,
        speed: 0.4 + (i % 5) * 0.18,
        phase: i * 1.13,
        size: 0.16 + (i % 4) * 0.05,
      })),
    []
  );

  // Shadow Watcher aura motes
  const watcherMotes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        ang: (i / 14) * Math.PI * 2,
        rad: 1.05 + (i % 3) * 0.45,
        yBase: 1.2 + (i % 5) * 0.95,
        speed: 0.8 + (i % 3) * 0.35,
        size: 0.24 + (i % 3) * 0.08,
      })),
    []
  );

  // Swirling dust gust blowing straight toward Leo's eye in Beat 5 (frames 462..555)
  const dustActive = frame >= 460 && frame <= 565;
  const dustProg = smootherstep(462, 540, frame);

  // Coffee steam puffs rising from Leo's mug during Beat 2 (frames 165..285)
  const steamActive = frame >= 165 && frame <= 285;

  const watcherZ = watcherBehind ? -0.35 : lerp(-13.2, -11.3, smootherstep(300, 368, frame));
  const watcherX = watcherBehind ? -1.65 : 0.0;

  return (
    <group>
      {/* Glowing twilight moon perched above the archway skyline */}
      <mesh position={[4.6, 15.8, -26]}>
        <sphereGeometry args={[2.05, 28, 28]} />
        <meshBasicMaterial color={afterBlink ? "#c7d2fe" : "#fef3c7"} />
      </mesh>
      <sprite position={[4.6, 15.8, -25.8]} scale={[8.5, 8.5, 1]}>
        <spriteMaterial
          map={afterBlink ? purpleOrb : goldOrb}
          transparent
          opacity={afterBlink ? 0.32 : 0.38}
          depthWrite={false}
        />
      </sprite>

      {stars.map((s, idx) => (
        <sprite key={`st_${idx}`} position={[s.x, s.y, s.z]} scale={[s.size, s.size, 1]}>
          <spriteMaterial
            map={starOrb}
            transparent
            opacity={0.45 + 0.45 * Math.sin(t * 2.2 + s.phase)}
            depthWrite={false}
          />
        </sprite>
      ))}

      {ambientMotes.map((m, idx) => (
        <sprite
          key={`amb_${idx}`}
          position={[
            m.x + Math.sin(t * m.speed + m.phase) * 0.45,
            m.y + Math.cos(t * m.speed * 0.8 + m.phase) * 0.32,
            m.z,
          ]}
          scale={[m.size, m.size, 1]}
        >
          <spriteMaterial
            map={afterBlink ? purpleOrb : goldOrb}
            transparent
            opacity={afterBlink ? 0.65 : 0.55}
            depthWrite={false}
          />
        </sprite>
      ))}

      {(!afterBlink || watcherBehind) &&
        watcherMotes.map((m, idx) => {
          const a = m.ang + t * m.speed;
          const y = m.yBase + ((t * 0.6 + idx * 0.3) % 2.4);
          return (
            <sprite
              key={`wm_${idx}`}
              position={[watcherX + Math.cos(a) * m.rad, y, watcherZ + Math.sin(a) * m.rad]}
              scale={[m.size, m.size, 1]}
            >
              <spriteMaterial map={purpleOrb} transparent opacity={0.78} depthWrite={false} />
            </sprite>
          );
        })}

      {dustActive &&
        Array.from({ length: 18 }, (_, i) => {
          const offset = (i / 18) * 0.35;
          const p = Math.max(0, Math.min(1, (dustProg - offset) / 0.65));
          const x = lerp(1.4, -2.05, p) + Math.sin(p * 10 + i) * 0.16;
          const y = lerp(3.65, 4.35, p) + Math.cos(p * 8 + i * 2) * 0.16;
          const z = lerp(3.8, 2.55, p) + Math.sin(i * 1.7) * 0.25;
          const op = Math.sin(p * Math.PI) * 0.92;
          const sc = 0.10 + (i % 4) * 0.04;
          return (
            <sprite key={`dust_${i}`} position={[x, y, z]} scale={[sc, sc, 1]}>
              <spriteMaterial map={dustOrb} transparent opacity={op} depthWrite={false} />
            </sprite>
          );
        })}

      {steamActive &&
        Array.from({ length: 7 }, (_, i) => {
          const cyc = (t * 1.15 + i * 0.15) % 1;
          return (
            <sprite
              key={`steam_${i}`}
              position={[-1.15 + Math.sin(cyc * 5 + i) * 0.14, 3.4 + cyc * 1.5, 3.45]}
              scale={[0.25 + cyc * 0.38, 0.25 + cyc * 0.38, 1]}
            >
              <spriteMaterial map={steamOrb} transparent opacity={(1 - cyc) * 0.62} depthWrite={false} />
            </sprite>
          );
        })}
    </group>
  );
};

const StoryStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const models = useGlbMap(MODEL_MANIFEST);

  const faces = useMemo(() => buildStoryFaces(), []);
  const signTex = useMemo(() => buildRuleSignTexture(), []);
  const clockTex = useMemo(() => buildClockDialTexture(false), []);
  const watchDialTex = useMemo(() => buildClockDialTexture(true), []);

  const pbr = useMemo(
    () => ({
      skinLeo: makeWarmSkinTexture("#f2c9a0"),
      skinMaya: makeWarmSkinTexture("#f6d2ae"),
      skinSam: makeWarmSkinTexture("#eac096"),
      skinClara: makeWarmSkinTexture("#f0cab0"),
      leoKnit: makeKnitRibPack("#5d7b94", "#35495c", "#839fb7", 1.45),
      mayaPlaid: makePlaidTweedPack("#8a2b34", "rgba(42,10,16,0.45)", "rgba(238,186,98,0.68)", 1.5),
      samVest: makeFabricPack("#8f6f46", 2.2, 33),
      samShirt: makeFabricPack("#dfd8cc", 2.5, 41),
      claraKnit: makeKnitRibPack("#5a7e67", "#354e3e", "#81a48d", 1.45),
      darkPants: makeFabricPack("#2f333c", 2.0, 55),
      watcherCloak: makeFabricPack("#141022", 2.5, 99),
      cobble: makeStoneBrickPack("#27222b", [112, 102, 110], 14, 10, 6.5, 404),
      archStone: makeStoneBrickPack("#211f28", [94, 88, 102], 10, 6, 3.0, 505),
      wood: makeWoodPlanksPack("#5c3a22", "rgba(28,12,4,0.22)", "rgba(18,8,2,0.48)", true, 2, 2, 6, 21),
      plasterWarm: makeFabricPack("#dcc6a6", 3.0, 12),
      plasterSage: makeFabricPack("#a6b8a8", 3.0, 18),
      plasterOchre: makeFabricPack("#d8b07c", 3.0, 24),
      plasterBlue: makeFabricPack("#95a9bf", 3.0, 30),
    }),
    []
  );

  const lampMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const winMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const materialsAppliedRef = useRef(false);

  useEffect(() => {
    if (!models.leo || !models.maya || !models.sam || !models.clara || !models.watcher || !models.town) {
      return;
    }
    if (materialsAppliedRef.current) return;
    materialsAppliedRef.current = true;

    const enableShadows = (obj: THREE.Object3D) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    };

    const styleChar = (
      rig: THREE.Group,
      skinTex: THREE.CanvasTexture,
      torsoPack: ReturnType<typeof makeFabricPack>,
      sleevePack: ReturnType<typeof makeFabricPack>,
      pantsPack: ReturnType<typeof makeFabricPack>
    ) => {
      enableShadows(rig);
      rig.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const m = child as THREE.Mesh;
        const n = m.name;
        if (n === "HeadMesh" || n === "Neck" || n.endsWith("_Hand")) {
          m.material = new THREE.MeshPhysicalMaterial({
            map: skinTex,
            roughness: 0.48,
            metalness: 0.0,
            sheen: 0.14,
            sheenColor: new THREE.Color("#ffe0c2"),
          });
        } else if (n === "Torso_Mesh" || n === "Leo_Pocket") {
          m.material = new THREE.MeshStandardMaterial({
            map: torsoPack.map,
            bumpMap: torsoPack.bumpMap,
            bumpScale: 0.035,
            roughness: 0.84,
            metalness: 0.0,
          });
        } else if (n.endsWith("_Sleeve")) {
          m.material = new THREE.MeshStandardMaterial({
            map: sleevePack.map,
            bumpMap: sleevePack.bumpMap,
            bumpScale: 0.032,
            roughness: 0.82,
            metalness: 0.0,
          });
        } else if (n.endsWith("_Mesh") && n.includes("Leg")) {
          m.material = new THREE.MeshStandardMaterial({
            map: pantsPack.map,
            bumpMap: pantsPack.bumpMap,
            bumpScale: 0.025,
            roughness: 0.8,
            metalness: 0.0,
          });
        } else if (n.startsWith("Hair_") || n === "ClaraBun") {
          const orig = m.material as THREE.MeshStandardMaterial;
          orig.roughness = 0.77;
          orig.metalness = 0.0;
        }
      });
    };

    styleChar(models.leo, pbr.skinLeo, pbr.leoKnit, pbr.leoKnit, pbr.darkPants);
    styleChar(models.maya, pbr.skinMaya, pbr.mayaPlaid, pbr.mayaPlaid, pbr.darkPants);
    styleChar(models.sam, pbr.skinSam, pbr.samVest, pbr.samShirt, pbr.darkPants);
    styleChar(models.clara, pbr.skinClara, pbr.claraKnit, pbr.claraKnit, pbr.darkPants);

    enableShadows(models.watcher);
    models.watcher.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const m = child as THREE.Mesh;
      if (m.name === "CloakSkirt" || m.name === "ShoulderMantle" || m.name === "WatcherHood" || m.name.endsWith("_Sleeve")) {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.watcherCloak.map,
          bumpMap: pbr.watcherCloak.bumpMap,
          bumpScale: 0.04,
          roughness: 0.9,
          metalness: 0.04,
        });
      } else if (m.name === "HeadMesh") {
        m.material = new THREE.MeshStandardMaterial({
          color: "#07050c",
          roughness: 0.95,
          metalness: 0.0,
        });
      } else if (m.name === "WatcherEyeGem") {
        m.material = new THREE.MeshStandardMaterial({
          color: "#f0abfc",
          emissive: new THREE.Color("#c026d3"),
          emissiveIntensity: 2.2,
          roughness: 0.2,
        });
      }
    });

    const lamps: THREE.MeshStandardMaterial[] = [];
    const wins: THREE.MeshStandardMaterial[] = [];
    models.town.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const m = child as THREE.Mesh;
      m.castShadow = m.name !== "CobblePlaza";
      m.receiveShadow = true;

      if (m.name === "CobblePlaza") {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.cobble.map,
          bumpMap: pbr.cobble.bumpMap,
          bumpScale: 0.055,
          roughness: 0.86,
          metalness: 0.02,
        });
      } else if (m.name.startsWith("Arch") && m.name !== "ArchClockFace") {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.archStone.map,
          bumpMap: pbr.archStone.bumpMap,
          bumpScale: 0.045,
          roughness: 0.84,
        });
      } else if (m.name.startsWith("Sidewalk")) {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.archStone.map,
          bumpMap: pbr.archStone.bumpMap,
          bumpScale: 0.04,
          roughness: 0.84,
        });
      } else if (
        m.name.includes("_Door") ||
        m.name.includes("_Post_") ||
        m.name.includes("_MidBeam") ||
        m.name.startsWith("SignPost") ||
        m.name === "SignFrame" ||
        m.name === "CrateBody" ||
        m.name.startsWith("Bench") && !m.name.startsWith("BenchLeg")
      ) {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.wood.map,
          bumpMap: pbr.wood.bumpMap,
          bumpScale: 0.035,
          roughness: 0.78,
        });
      } else if (m.name === "RuleSignFace") {
        m.material = new THREE.MeshStandardMaterial({
          map: signTex,
          roughness: 0.52,
          metalness: 0.0,
        });
      } else if (m.name === "ArchClockFace") {
        m.material = new THREE.MeshStandardMaterial({
          map: clockTex,
          emissive: new THREE.Color("#ffeac2"),
          emissiveMap: clockTex,
          emissiveIntensity: 0.35,
          roughness: 0.42,
        });
      } else if (m.name === "Cottage_L1_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterWarm.map, bumpMap: pbr.plasterWarm.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_L2_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterSage.map, bumpMap: pbr.plasterSage.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_R1_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterOchre.map, bumpMap: pbr.plasterOchre.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_R2_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterBlue.map, bumpMap: pbr.plasterBlue.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name.startsWith("LampGlow_") || m.name.startsWith("StringLantern_")) {
        const lm = new THREE.MeshStandardMaterial({
          color: "#ffe4a0",
          emissive: new THREE.Color("#ffb84d"),
          emissiveIntensity: 2.1,
          roughness: 0.2,
        });
        m.material = lm;
        lamps.push(lm);
      } else if (m.name.includes("_WinGlow_")) {
        const wm = new THREE.MeshStandardMaterial({
          color: "#ffdf95",
          emissive: new THREE.Color("#ffa93a"),
          emissiveIntensity: 1.5,
          roughness: 0.25,
        });
        m.material = wm;
        wins.push(wm);
      }
    });
    lampMatsRef.current = lamps;
    winMatsRef.current = wins;

    if (models.watch) {
      enableShadows(models.watch);
      models.watch.traverse((child) => {
        if ((child as THREE.Mesh).isMesh && child.name === "WatchDialDisc") {
          (child as THREE.Mesh).material = new THREE.MeshStandardMaterial({
            map: watchDialTex,
            roughness: 0.35,
            metalness: 0.05,
          });
        }
      });
    }
  }, [models, pbr, signTex, clockTex, watchDialTex]);

  const leo = useMemo(() => extractRig(models.leo), [models.leo]);
  const maya = useMemo(() => extractRig(models.maya), [models.maya]);
  const sam = useMemo(() => extractRig(models.sam), [models.sam]);
  const clara = useMemo(() => extractRig(models.clara), [models.clara]);
  const watcher = useMemo(() => extractRig(models.watcher), [models.watcher]);

  // === DYNAMIC CHOREOGRAPHY PER FRAME ===
  const t = frame / 30;
  const afterBlink = frame >= 638;
  const watcherBehind = frame >= 746;
  const chillBlend = smootherstep(635, 656, frame);

  for (const lm of lampMatsRef.current) {
    lm.emissive.setRGB(lerp(1.0, 0.56, chillBlend), lerp(0.72, 0.45, chillBlend), lerp(0.30, 1.0, chillBlend));
    lm.emissiveIntensity = lerp(2.1, 1.6, chillBlend);
  }
  for (const wm of winMatsRef.current) {
    wm.emissive.setRGB(lerp(1.0, 0.14, chillBlend), lerp(0.66, 0.16, chillBlend), lerp(0.22, 0.28, chillBlend));
    wm.emissiveIntensity = lerp(1.5, 0.32, chillBlend);
  }

  // --- 1. LEO CHOREOGRAPHY (strictly clear of Maya: center-to-center = 4.66m!) ---
  if (leo) {
    leo.root.position.set(-2.15, 0, 2.2);
    leo.root.rotation.set(0, 0.18, 0);

    let leoFace: FaceKey = "wide_unblinking";
    if (frame >= 170 && frame < 277) leoFace = "wide_jittery";
    else if (frame >= 373 && frame < 466) leoFace = "wide_cocky";
    else if (frame >= 466 && frame < 622) leoFace = "dust_stinging";
    else if (frame >= 622 && frame < 648) leoFace = "squeezed_shut";
    else if (frame >= 648) leoFace = "pure_terror";
    setFaceOnRig(leo.root, faces[leoFace]);

    const jitter =
      frame >= 190 && frame < 275
        ? Math.sin(t * 36) * 0.03
        : frame >= 543 && frame < 625
          ? Math.sin(t * 42) * 0.025
          : frame >= 747
            ? Math.sin(t * 34) * 0.022
            : 0;

    if (leo.torso) {
      leo.torso.position.y = 1.88 + Math.sin(t * 2.6) * 0.03;
      leo.torso.rotation.set(0, 0, jitter * 0.6);
    }

    const mug = leo.root.getObjectByName("CoffeeMug");
    if (mug) mug.visible = !afterBlink;

    const chugLift = smootherstep(172, 194, frame) * (1 - smootherstep(262, 278, frame));
    const chugGulp = chugLift * (0.18 * Math.sin((frame - 185) * 0.35));
    const shrug = smootherstep(378, 396, frame) * (1 - smootherstep(444, 460, frame));
    const panicHands = smootherstep(478, 502, frame) * (1 - smootherstep(648, 668, frame));
    const lookAround =
      frame >= 654 && frame < 748
        ? Math.sin((frame - 654) * 0.14) * 0.68 * (1 - smootherstep(730, 748, frame))
        : 0;
    const slowTurn = smootherstep(758, 822, frame);
    const horrorGlance = slowTurn * 0.40 - smootherstep(840, 868, frame) * 0.34;

    if (leo.head) {
      leo.head.rotation.set(
        -0.14 * chugLift + 0.08 * panicHands + 0.04 * Math.sin(t * 2.2),
        lookAround + horrorGlance + jitter * 1.4,
        0.07 * shrug + jitter
      );
    }
    if (leo.rightArm) {
      leo.rightArm.rotation.set(
        -1.36 * chugLift - chugGulp - 0.55 * shrug - 1.32 * panicHands - 0.12 * Math.sin(t * 2.0),
        -0.32 * chugLift,
        0.10 - 0.24 * chugLift + 0.38 * shrug + 0.22 * panicHands
      );
    }
    if (leo.leftArm) {
      leo.leftArm.rotation.set(
        -0.55 * shrug - 1.32 * panicHands + 0.12 * Math.sin(t * 2.0 + 1.1),
        0,
        -0.10 - 0.38 * shrug - 0.22 * panicHands
      );
    }
    if (leo.leftLeg) leo.leftLeg.rotation.set(0.03 * Math.sin(t * 1.8), 0, 0);
    if (leo.rightLeg) leo.rightLeg.rotation.set(-0.03 * Math.sin(t * 1.8), 0, 0);
  }

  // --- 2. MAYA CHOREOGRAPHY (zero overlap: +2.15 X, +0.50 Z!) ---
  if (maya) {
    maya.root.visible = !afterBlink;
    maya.root.position.set(2.15, 0, 0.5);
    maya.root.rotation.set(0, -0.26, 0);

    const mayaFace: FaceKey = frame >= 373 ? "wide_worried" : "wide_unblinking";
    setFaceOnRig(maya.root, faces[mayaFace]);

    const warnGesture = smootherstep(382, 405, frame) * (1 - smootherstep(452, 468, frame));
    if (maya.torso) maya.torso.position.y = 1.88 + Math.sin(t * 2.4 + 0.9) * 0.025;
    if (maya.head) {
      maya.head.rotation.set(
        0.03 * Math.sin(t * 2.1),
        -0.18 * warnGesture + Math.sin(t * 6.5) * 0.12 * warnGesture,
        0
      );
    }
    if (maya.leftArm) {
      maya.leftArm.rotation.set(-0.42 - 0.80 * warnGesture + Math.sin(t * 3.0) * 0.06, 0, -0.14);
    }
    if (maya.rightArm) {
      maya.rightArm.rotation.set(-0.32 * warnGesture + Math.sin(t * 2.2) * 0.08, 0, 0.14 + 0.18 * warnGesture);
    }
  }

  // --- 3. SAM CHOREOGRAPHY (stiff wide-eyed walking, clear of Leo's silhouette!) ---
  if (sam) {
    sam.root.visible = !afterBlink;
    const walkPhase = t * 5.2;
    sam.root.position.set(-3.75, 0, -4.4 + Math.sin(t * 0.55) * 0.75);
    sam.root.rotation.set(0, 0.18, 0);
    setFaceOnRig(sam.root, faces.wide_unblinking);

    if (sam.torso) sam.torso.position.y = 1.88 + Math.abs(Math.sin(walkPhase)) * 0.07;
    if (sam.leftLeg) sam.leftLeg.rotation.set(Math.sin(walkPhase) * 0.48, 0, 0);
    if (sam.rightLeg) sam.rightLeg.rotation.set(-Math.sin(walkPhase) * 0.48, 0, 0);
    if (sam.leftArm) sam.leftArm.rotation.set(-Math.sin(walkPhase) * 0.42, 0, -0.08);
    if (sam.rightArm) sam.rightArm.rotation.set(Math.sin(walkPhase) * 0.42, 0, 0.08);
    if (sam.head) sam.head.rotation.set(0, 0, 0);
  }

  // --- 4. CLARA CHOREOGRAPHY (stiffly sweeping, well behind RuleSignpost & clear of Maya!) ---
  if (clara) {
    clara.root.visible = !afterBlink;
    clara.root.position.set(3.15, 0, -7.8);
    clara.root.rotation.set(0, -0.24, 0);
    setFaceOnRig(clara.root, faces.wide_unblinking);

    const sweep = Math.sin(t * 4.2);
    if (clara.torso) clara.torso.position.y = 1.88 + Math.sin(t * 2.1 + 1.5) * 0.025;
    if (clara.rightArm) clara.rightArm.rotation.set(-0.65 + sweep * 0.25, 0, 0.15 + sweep * 0.22);
    if (clara.leftArm) clara.leftArm.rotation.set(-0.32 - sweep * 0.14, 0, -0.10);
    if (clara.head) clara.head.rotation.set(0, 0.05, 0);
  }

  // --- 5. DROPPED CRACKED POCKET WATCH (right where Maya vanished!) ---
  if (models.watch) {
    models.watch.visible = afterBlink;
    models.watch.position.set(2.05, 0.02, 0.65);
    models.watch.scale.set(1.75, 1.75, 1.75);
    models.watch.rotation.set(0, 0.52, 0);
  }

  // --- 6. SHADOW WATCHER CHOREOGRAPHY (ΔZ >= 2.55m behind Leo -> ZERO shoulder/hand overlap!) ---
  if (watcher) {
    setFaceOnRig(watcher.root, faces.watcher_glow, true);

    if (!afterBlink) {
      watcher.root.visible = true;
      const stepFwd = smootherstep(300, 368, frame);
      watcher.root.position.set(0.0, 0, lerp(-13.2, -11.2, stepFwd));
      watcher.root.rotation.set(0, 0, 0);
      if (watcher.torso) watcher.torso.position.y = 2.5 + Math.sin(t * 1.8) * 0.06;
      if (watcher.head) watcher.head.rotation.set(0.08 * stepFwd, 0, 0.18 * stepFwd);
      if (watcher.leftArm) watcher.leftArm.rotation.set(-0.22 - 0.35 * stepFwd, 0, -0.14);
      if (watcher.rightArm) watcher.rightArm.rotation.set(-0.22 - 0.35 * stepFwd, 0, 0.14);
    } else if (!watcherBehind) {
      watcher.root.visible = false;
    } else {
      watcher.root.visible = true;
      const loomIn = smootherstep(746, 865, frame);
      const springPunch = dampedSpring(Math.max(0, (frame - 748) / 30), 6.0, 4.5);
      // Positioned cleanly behind Leo (ΔZ = 3.10m -> 2.55m, arms splayed wide so zero shoulder touching!)
      watcher.root.position.set(-1.58, 0, lerp(-0.90, -0.35, loomIn));
      watcher.root.rotation.set(0, 0.10, 0);
      if (watcher.torso) {
        watcher.torso.position.y = 2.5 + Math.sin(t * 2.2) * 0.05;
        watcher.torso.rotation.set(0.10 * loomIn, 0, 0);
      }
      if (watcher.head) {
        watcher.head.rotation.set(0.14 * loomIn, -0.08, 0.12 * springPunch);
      }
      if (watcher.leftArm) watcher.leftArm.rotation.set(-0.68 - 0.32 * loomIn, 0, -0.36);
      if (watcher.rightArm) watcher.rightArm.rotation.set(-0.66 - 0.34 * loomIn, 0, 0.36);
    }
  }

  // === WIDER, NON-ZOOMED 9:16 CAMERA DIRECTOR (fov = 50, generous headroom & side margins!) ===
  let camPos: [number, number, number] = [0.0, 4.2, 16.4];
  let camTarget: [number, number, number] = [0.0, 3.3, 1.0];

  if (frame < 86) {
    // Beat 0: Wide establishing push-in showing full Leo & Maya, cottages, espresso crate, clock archway, DO NOT BLINK sign!
    const p = smootherstep(0, 86, frame);
    camPos = lerpVec3([0.15, 4.55, 16.8], [0.05, 4.15, 14.4], p);
    camTarget = lerpVec3([0.05, 3.25, 0.6], [0.0, 3.35, 1.0], p);
  } else if (frame < 170) {
    // Beat 1: Spacious glide past Sam walking stiffly & Clara sweeping + DO NOT BLINK warning sign!
    const p = smootherstep(86, 170, frame);
    camPos = lerpVec3([-1.4, 4.15, 6.2], [0.45, 4.25, 4.8], p);
    camTarget = lerpVec3([-2.45, 3.35, -4.6], [2.45, 3.45, -5.2], p);
  } else if (frame < 277) {
    // Beat 2: Comfortable medium shot on Leo chugging espresso (full head, torso, mug + espresso crate & archway visible!)
    const p = smootherstep(170, 277, frame);
    camPos = lerpVec3([-1.25, 4.05, 11.4], [-1.72, 4.02, 10.1], p);
    camTarget = lerpVec3([-2.0, 3.45, 2.2], [-2.05, 3.55, 2.2], p);
  } else if (frame < 373) {
    // Beat 3: Dramatic glide toward the gothic clock archway & full tall Shadow Watcher!
    const p = smootherstep(277, 373, frame);
    camPos = lerpVec3([0.0, 4.45, -0.4], [0.0, 4.55, -2.6], p);
    camTarget = lerpVec3([0.0, 4.25, -13.2], [0.0, 4.35, -11.4], p);
  } else if (frame < 459) {
    // Beat 4: Wide zero-overlap two-shot — cocky Leo shrugging & worried Maya holding up her watch!
    const p = smootherstep(373, 459, frame);
    camPos = lerpVec3([0.05, 4.18, 15.2], [0.0, 4.12, 14.2], p);
    camTarget = lerpVec3([0.0, 3.45, 1.3], [0.0, 3.48, 1.3], p);
  } else if (frame < 543) {
    // Beat 5: Medium shot on Leo as swirling dust blows into his eye (full shoulders, frantic hands, clear headroom!)
    const p = smootherstep(459, 543, frame);
    camPos = lerpVec3([-1.75, 4.12, 10.6], [-1.95, 4.15, 9.5], p);
    camTarget = lerpVec3([-2.15, 3.65, 2.2], [-2.15, 3.78, 2.2], p);
  } else if (frame < 652) {
    // Beat 6: Controlled suspense push-in (never overly zoomed!) as Leo fights the sting -> blinks!
    const p = smootherstep(543, 645, frame);
    camPos = lerpVec3([-1.95, 4.15, 9.5], [-2.02, 4.20, 8.2], p);
    camTarget = lerpVec3([-2.15, 3.78, 2.2], [-2.15, 3.92, 2.2], p);
  } else if (frame < 747) {
    // Beat 7: Wide reveal of the EMPTY blue-lit square, DO NOT BLINK sign, bewildered Leo & cracked dropped pocket watch!
    const p = smootherstep(652, 747, frame);
    camPos = lerpVec3([-0.2, 4.65, 12.6], [1.45, 5.15, 14.4], p);
    camTarget = lerpVec3([0.0, 2.95, 1.2], [0.15, 2.45, 0.8], p);
  } else if (frame < 837) {
    // Beat 8: Spacious chilling reveal of Leo + FULL towering hooded Shadow Watcher standing behind him!
    const p = smootherstep(747, 837, frame);
    camPos = lerpVec3([-2.65, 4.65, 12.4], [-2.15, 4.68, 11.2], p);
    camTarget = lerpVec3([-1.95, 4.25, 1.0], [-1.92, 4.35, 0.8], p);
  } else {
    // Beat 9: Final cliffhanger slow push-in — full terrified Leo + full glowing-eyed hooded Watcher & outstretched arms!
    const p = smootherstep(837, 916, frame);
    camPos = lerpVec3([-2.15, 4.68, 11.2], [-1.98, 4.72, 9.85], p);
    camTarget = lerpVec3([-1.92, 4.35, 0.8], [-1.90, 4.45, 0.75], p);
  }

  const shake =
    frame >= 648 && frame < 668
      ? Math.sin(frame * 2.7) * 0.08 * (1 - smootherstep(648, 668, frame))
      : frame >= 837
        ? Math.sin(frame * 1.9) * 0.014
        : 0;

  camera.position.set(camPos[0] + shake, camPos[1] + shake * 0.5, camPos[2]);
  camera.lookAt(camTarget[0], camTarget[1], camTarget[2]);

  const skyHex = afterBlink ? "#0f0d20" : "#252342";
  const fogHex = afterBlink ? "#120f26" : "#2b2848";

  return (
    <>
      <FilmicToneSetup exposure={afterBlink ? 0.98 : 1.06} />
      <color attach="background" args={[skyHex]} />
      <fog attach="fog" args={[fogHex, 14, 44]} />

      <hemisphereLight
        args={[
          afterBlink ? "#7e78c8" : "#ffe1be",
          afterBlink ? "#1e1a36" : "#4a3c36",
          afterBlink ? 0.65 : 0.86,
        ]}
      />

      <directionalLight
        position={[7.5, 14, 9.5]}
        intensity={afterBlink ? 1.18 : 1.72}
        color={afterBlink ? "#b8c4ff" : "#ffe6c4"}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={44}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={16}
        shadow-camera-bottom={-15}
        shadow-bias={-0.00025}
        shadow-normalBias={0.022}
      />

      <directionalLight
        position={[-6, 6.5, 9]}
        intensity={afterBlink ? 0.80 : 0.92}
        color={afterBlink ? "#d2dcff" : "#fff0d8"}
      />

      <pointLight
        position={[-3.9, 5.4, 3.2]}
        intensity={afterBlink ? 8 : 16}
        distance={15}
        decay={1.8}
        color={afterBlink ? "#9884ff" : "#ffbe6b"}
      />
      <pointLight
        position={[3.9, 5.4, 2.5]}
        intensity={afterBlink ? 8 : 16}
        distance={15}
        decay={1.8}
        color={afterBlink ? "#9884ff" : "#ffbe6b"}
      />

      <pointLight
        position={watcherBehind ? [-1.65, 5.6, -1.2] : [0, 5.4, -12.6]}
        intensity={watcherBehind ? 22 : afterBlink ? 6 : 22}
        distance={14}
        decay={1.8}
        color="#c06bff"
      />

      {models.town && <primitive object={models.town} />}
      {models.leo && <primitive object={models.leo} />}
      {models.maya && <primitive object={models.maya} />}
      {models.sam && <primitive object={models.sam} />}
      {models.clara && <primitive object={models.clara} />}
      {models.watcher && <primitive object={models.watcher} />}
      {models.watch && <primitive object={models.watch} />}

      <AtmosphereField frame={frame} />
    </>
  );
};

export const NobodyClosesEyesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const closeAmt = smootherstep(624, 634, frame);
  const openAmt = smootherstep(640, 649, frame);
  const eyelidPct = Math.max(0, Math.min(1, closeAmt - openAmt));
  const afterBlink = frame >= 638;

  return (
    <AbsoluteFill style={{ backgroundColor: "#14121d" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        dpr={1}
        camera={{ fov: 50, near: 0.1, far: 140, position: [0.15, 4.55, 16.8] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <StoryStage />
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: afterBlink
            ? "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(16,8,34,0.60) 100%)"
            : "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(18,12,10,0.42) 100%)",
        }}
      />

      {eyelidPct > 0.005 && (
        <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: `${eyelidPct * 54}%`,
              background: "linear-gradient(to bottom, #050408 78%, #150b24 100%)",
              boxShadow: "0 24px 60px rgba(0,0,0,0.95)",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: `${eyelidPct * 54}%`,
              background: "linear-gradient(to top, #050408 78%, #150b24 100%)",
              boxShadow: "0 -24px 60px rgba(0,0,0,0.95)",
            }}
          />
        </AbsoluteFill>
      )}

      <Captions words={WORDS} bottom={400} fontSize={94} />

      <Audio src={staticFile("audio/nobody-closes-their-eyes.wav")} />
    </AbsoluteFill>
  );
};
