import React, { useMemo } from "react";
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
  makeWarmSkinTexture,
} from "../lib/pbr";
import { WORDS } from "./midnightMoonwalkTimings";

const MODEL_MANIFEST = {
  eli: "models/midnight-moonwalk-neon/eli_80s.glb",
  chloe: "models/midnight-moonwalk-neon/chloe_80s.glb",
  arthur: "models/midnight-moonwalk-neon/arthur_80s.glb",
  briggs: "models/midnight-moonwalk-neon/briggs_80s.glb",
  sentinel: "models/midnight-moonwalk-neon/dj_sentinel.glb",
  crowd: "models/midnight-moonwalk-neon/crowd_80s.glb",
  cruiser: "models/midnight-moonwalk-neon/retro_cruiser.glb",
  boulevard: "models/midnight-moonwalk-neon/neon_boulevard.glb",
  cane: "models/midnight-moonwalk-neon/dropped_cane.glb",
} as const;

type FaceKey =
  | "eli_cocky"
  | "eli_tired"
  | "eli_dizzy"
  | "eli_panic"
  | "eli_groove"
  | "eli_cheer"
  | "chloe_stressed"
  | "chloe_groove"
  | "chloe_cheer"
  | "arthur_tired"
  | "arthur_pro"
  | "briggs_stern"
  | "briggs_groove"
  | "sentinel_visor"
  | "sentinel_happy"
  | "crowd_groove";

type CountdownKey = "11:55" | "11:56" | "11:57" | "11:58" | "11:59" | "12:00" | "10/10";

interface CharParts {
  root: THREE.Group;
  torso?: THREE.Object3D;
  head?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  fedora?: THREE.Object3D;
  cane?: THREE.Object3D;
  keytar?: THREE.Object3D;
  laserBaton?: THREE.Object3D;
  scorePaddle?: THREE.Object3D;
  faceMat?: THREE.MeshStandardMaterial;
  hoverVinylL?: THREE.Object3D;
  hoverVinylR?: THREE.Object3D;
  chestEQ: THREE.Object3D[];
}

interface TileHandle {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  gx: number;
  gy: number;
  wx: number;
  wz: number;
  dist: number;
}

interface BoulevardHandles {
  tiles: TileHandle[];
  eqLeft: THREE.Object3D[];
  eqRight: THREE.Object3D[];
  vinylPivot?: THREE.Object3D;
  searchlightL?: THREE.Object3D;
  searchlightR?: THREE.Object3D;
  discoPivot?: THREE.Object3D;
  discoHalo?: THREE.Object3D;
  countdownMat?: THREE.MeshStandardMaterial;
  cinemaMat?: THREE.MeshStandardMaterial;
  dinerMat?: THREE.MeshStandardMaterial;
  stageNeonRingMat?: THREE.MeshStandardMaterial;
}

function makeCanvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

function buildSignTextures() {
  const cinemaMarquee = makeCanvasTex(1024, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 1024, 256);
    g.addColorStop(0, "#1d0936");
    g.addColorStop(0.5, "#3b0a5e");
    g.addColorStop(1, "#1d0936");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 28, 968, 200);

    // Bulb lights top & bottom
    for (let x = 44; x < 990; x += 48) {
      for (const y of [22, 234]) {
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#ec4899";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 76px 'Arial Black', 'Segoe UI', sans-serif";
    ctx.fillText("STARLIGHT CINEMA", 512, 98);
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 38px 'Segoe UI', sans-serif";
    ctx.fillText("★  MIDNIGHT SHOW: MOONWALK OR FREEZE  ★", 512, 178);
  });

  const dinerSign = makeCanvasTex(1024, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 1024, 0);
    g.addColorStop(0, "#083344");
    g.addColorStop(0.5, "#0f172a");
    g.addColorStop(1, "#4a044e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 996, 228);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 70px 'Arial Black', 'Segoe UI', sans-serif";
    ctx.fillText("MOONWALK 24H DINER", 512, 100);
    ctx.shadowColor = "#f472b6";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#f9a8d4";
    ctx.font = "800 38px 'Segoe UI', sans-serif";
    ctx.fillText("★  SHAKES • NEON • OPEN ALL NIGHT  ★", 512, 178);
  });

  const scorePaddle = makeCanvasTex(1024, 640, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 1024, 640);
    g.addColorStop(0, "#12052c");
    g.addColorStop(0.5, "#2b0d58");
    g.addColorStop(1, "#091b3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 26;
    ctx.strokeRect(20, 20, 984, 600);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 10;
    ctx.strokeRect(48, 48, 928, 544);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 32;
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 260px 'Arial Black', sans-serif";
    ctx.fillText("10 / 10", 512, 290);

    ctx.shadowColor = "#f472b6";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 66px 'Segoe UI', sans-serif";
    ctx.fillText("★ SMOOTH CRIMINAL ★", 512, 498);
  });

  const makeCountdown = (time: string, sub: string, mainCol: string, glowCol: string) =>
    makeCanvasTex(1024, 512, (ctx) => {
      ctx.fillStyle = "#090414";
      ctx.fillRect(0, 0, 1024, 512);

      // Subtle LED pixel scanlines
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      for (let y = 0; y < 512; y += 16) ctx.fillRect(0, y, 1024, 4);
      for (let x = 0; x < 1024; x += 16) ctx.fillRect(x, 0, 3, 512);

      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 20;
      ctx.strokeRect(18, 18, 988, 476);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, 952, 440);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 34;
      ctx.fillStyle = mainCol;
      ctx.font = "900 228px 'Arial Black', monospace";
      ctx.fillText(time, 512, 224);

      ctx.shadowBlur = 16;
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "900 54px 'Segoe UI', sans-serif";
      ctx.fillText(sub, 512, 398);
    });

  const countdowns: Record<CountdownKey, THREE.CanvasTexture> = {
    "11:55": makeCountdown("11:55", "★ MIDNIGHT DANCE LAW ACTIVE ★", "#67e8f9", "#ec4899"),
    "11:56": makeCountdown("11:56", "★ WARM UP YOUR LOAFERS ★", "#67e8f9", "#ec4899"),
    "11:57": makeCountdown("11:57", "★ 3 MINUTES TO SHOWTIME ★", "#fde047", "#f472b6"),
    "11:58": makeCountdown("11:58", "★ SENTINEL INCOMING ★", "#fde047", "#22d3ee"),
    "11:59": makeCountdown("11:59", "⚠ DISCO ORB DROPPING NOW ⚠", "#fda4af", "#ef4444"),
    "12:00": makeCountdown("12:00", "★ MOONWALK TIME! ★", "#fef08a", "#22d3ee"),
    "10/10": makeCountdown("10 / 10", "★ ELI PASSED MIDNIGHT! ★", "#fef08a", "#f472b6"),
  };

  return { cinemaMarquee, dinerSign, scorePaddle, countdowns };
}

function buildFaces(): Record<FaceKey, THREE.CanvasTexture> {
  const drawSweat = (ctx: CanvasRenderingContext2D, x: number, y: number, s = 1.0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, -18, 0, 22);
    g.addColorStop(0, "#e0f2fe");
    g.addColorStop(1, "#38bdf8");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#0369a1";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(17, 4, 0, 20);
    ctx.quadraticCurveTo(-17, 4, 0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.ellipse(-4, 2, 3, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawEyeBags = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, depth = 0.92) => {
    const bg = ctx.createRadialGradient(cx, cy + ry * 0.56, rx * 0.2, cx, cy + ry * 0.56, rx * 1.25);
    bg.addColorStop(0, `rgba(74, 34, 72, ${0.72 * depth})`);
    bg.addColorStop(0.58, `rgba(104, 48, 86, ${0.42 * depth})`);
    bg.addColorStop(1, "rgba(104, 48, 86, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.64, rx * 1.22, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(48, 22, 48, ${0.88 * depth})`;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.arc(cx, cy + ry * 0.16, rx * 1.08, Math.PI * 0.15, Math.PI * 0.85, false);
    ctx.stroke();
    // Second subtle fatigue crease
    ctx.strokeStyle = `rgba(74, 32, 66, ${0.52 * depth})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy + ry * 0.34, rx * 0.82, Math.PI * 0.22, Math.PI * 0.78, false);
    ctx.stroke();
  };

  const drawWhiteEye = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    pr: number,
    veins = false
  ) => {
    ctx.fillStyle = "#fcfbf7";
    ctx.strokeStyle = "#121016";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (veins) {
      ctx.strokeStyle = "rgba(220, 38, 38, 0.68)";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx - rx + 5, cy - 6);
      ctx.lineTo(cx - rx * 0.48, cy - 2);
      ctx.lineTo(cx - rx * 0.35, cy + 8);
      ctx.moveTo(cx + rx - 5, cy + 6);
      ctx.lineTo(cx + rx * 0.46, cy + 2);
      ctx.lineTo(cx + rx * 0.36, cy - 7);
      ctx.stroke();
    }
    ctx.strokeStyle = "#121016";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#100e14";
    ctx.beginPath();
    ctx.arc(cx, cy, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - pr * 0.34, cy - pr * 0.34, Math.max(4, pr * 0.34), 0, Math.PI * 2);
    ctx.fill();
  };

  const drawShades = (ctx: CanvasRenderingContext2D, tint = "#0f172a", glint = "#22d3ee") => {
    ctx.fillStyle = tint;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 8;
    // Left lens
    ctx.beginPath();
    ctx.moveTo(116, 186);
    ctx.lineTo(238, 186);
    ctx.quadraticCurveTo(238, 268, 178, 272);
    ctx.quadraticCurveTo(118, 268, 116, 186);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right lens
    ctx.beginPath();
    ctx.moveTo(274, 186);
    ctx.lineTo(396, 186);
    ctx.quadraticCurveTo(394, 268, 334, 272);
    ctx.quadraticCurveTo(274, 268, 274, 186);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bridge
    ctx.beginPath();
    ctx.moveTo(238, 198);
    ctx.lineTo(274, 198);
    ctx.stroke();
    // Neon diagonal glint
    ctx.strokeStyle = glint;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(136, 204);
    ctx.lineTo(164, 246);
    ctx.moveTo(296, 204);
    ctx.lineTo(324, 246);
    ctx.stroke();
  };

  const drawBlush = (ctx: CanvasRenderingContext2D, alpha = 0.22) => {
    for (const cx of [118, 394]) {
      const g = ctx.createRadialGradient(cx, 294, 4, cx, 294, 34);
      g.addColorStop(0, `rgba(232, 96, 128, ${alpha})`);
      g.addColorStop(1, "rgba(232, 96, 128, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, 294, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawMustache = (ctx: CanvasRenderingContext2D, color = "#1f2937") => {
    ctx.fillStyle = color;
    ctx.strokeStyle = "#0b0f19";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 286);
    ctx.bezierCurveTo(222, 268, 166, 282, 160, 322);
    ctx.quadraticCurveTo(208, 328, 256, 308);
    ctx.quadraticCurveTo(304, 328, 352, 322);
    ctx.bezierCurveTo(346, 282, 290, 268, 256, 286);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  return {
    eli_cocky: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.16);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(132, 174);
      ctx.quadraticCurveTo(176, 154, 214, 172);
      ctx.moveTo(298, 152);
      ctx.quadraticCurveTo(338, 128, 384, 162);
      ctx.stroke();
      drawWhiteEye(ctx, 180, 224, 30, 34, 15);
      drawWhiteEye(ctx, 332, 224, 30, 34, 15);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(194, 332);
      ctx.quadraticCurveTo(264, 356, 324, 308);
      ctx.stroke();
    }),

    eli_tired: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 178, 224, 42, 46, 0.9);
      drawEyeBags(ctx, 334, 224, 42, 46, 0.9);
      drawWhiteEye(ctx, 180, 222, 30, 28, 12, true);
      drawWhiteEye(ctx, 332, 222, 30, 28, 12, true);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(196, 340);
      ctx.quadraticCurveTo(256, 328, 316, 342);
      ctx.stroke();
    }),

    eli_dizzy: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.25);
      drawEyeBags(ctx, 178, 226, 40, 44, 0.7);
      drawEyeBags(ctx, 334, 226, 40, 44, 0.7);
      // Bold X-eyes + spirals
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 20;
      for (const cx of [180, 332]) {
        ctx.beginPath();
        ctx.moveTo(cx - 28, 198);
        ctx.lineTo(cx + 28, 250);
        ctx.moveTo(cx + 28, 198);
        ctx.lineTo(cx - 28, 250);
        ctx.stroke();
      }
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(196, 342);
      ctx.bezierCurveTo(222, 316, 246, 368, 274, 322);
      ctx.bezierCurveTo(294, 348, 314, 320, 328, 344);
      ctx.stroke();
      drawSweat(ctx, 108, 174, 1.0);
    }),

    eli_panic: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 178, 228, 44, 48, 1.0);
      drawEyeBags(ctx, 334, 228, 44, 48, 1.0);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(126, 152);
      ctx.lineTo(208, 118);
      ctx.moveTo(386, 152);
      ctx.lineTo(304, 118);
      ctx.stroke();
      drawWhiteEye(ctx, 180, 224, 38, 44, 9, true);
      drawWhiteEye(ctx, 332, 224, 38, 44, 9, true);
      // Gritted wide trembling mouth
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.roundRect(184, 314, 144, 68, 22);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(232, 314);
      ctx.lineTo(232, 382);
      ctx.moveTo(280, 314);
      ctx.lineTo(280, 382);
      ctx.moveTo(184, 348);
      ctx.lineTo(328, 348);
      ctx.stroke();
      drawSweat(ctx, 104, 160, 1.25);
      drawSweat(ctx, 408, 198, 1.05);
      drawSweat(ctx, 422, 258, 0.85);
    }),

    eli_groove: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.14);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(132, 166);
      ctx.lineTo(212, 184);
      ctx.moveTo(380, 166);
      ctx.lineTo(300, 184);
      ctx.stroke();
      drawWhiteEye(ctx, 180, 224, 31, 35, 16);
      drawWhiteEye(ctx, 332, 224, 31, 35, 16);
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(192, 318);
      ctx.quadraticCurveTo(256, 308, 320, 318);
      ctx.bezierCurveTo(320, 388, 192, 388, 192, 318);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    eli_cheer: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.28);
      drawShades(ctx, "#0b1120", "#facc15");
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(182, 312);
      ctx.quadraticCurveTo(256, 302, 330, 312);
      ctx.bezierCurveTo(324, 404, 188, 404, 182, 312);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    chloe_stressed: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 178, 224, 46, 50, 1.0);
      drawEyeBags(ctx, 334, 224, 46, 50, 1.0);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(126, 152);
      ctx.quadraticCurveTo(176, 138, 212, 114);
      ctx.moveTo(386, 152);
      ctx.quadraticCurveTo(336, 138, 300, 114);
      ctx.stroke();
      drawWhiteEye(ctx, 180, 222, 35, 39, 10, true);
      drawWhiteEye(ctx, 332, 222, 35, 39, 10, true);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(192, 376);
      ctx.quadraticCurveTo(188, 314, 256, 312);
      ctx.quadraticCurveTo(324, 314, 320, 376);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSweat(ctx, 98, 178, 1.25);
      drawSweat(ctx, 412, 168, 1.1);
      drawSweat(ctx, 112, 256, 0.9);
    }),

    chloe_groove: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.24);
      drawWhiteEye(ctx, 180, 222, 32, 36, 15);
      drawWhiteEye(ctx, 332, 222, 32, 36, 15);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(256, 294, 58, Math.PI * 0.16, Math.PI * 0.84, false);
      ctx.stroke();
    }),

    chloe_cheer: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.30);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.arc(176, 232, 36, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(336, 232, 36, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(192, 316);
      ctx.quadraticCurveTo(256, 306, 320, 316);
      ctx.bezierCurveTo(318, 396, 194, 396, 192, 316);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    arthur_tired: createCustomFaceTexture((ctx) => {
      // Grandpa Arthur already has a sculpted 3D mustache mesh!
      drawEyeBags(ctx, 178, 222, 42, 44, 0.95);
      drawEyeBags(ctx, 334, 222, 42, 44, 0.95);
      drawWhiteEye(ctx, 180, 218, 28, 26, 12, true);
      drawWhiteEye(ctx, 332, 218, 28, 26, 12, true);
      // Bushy white eyebrows
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(132, 162);
      ctx.lineTo(222, 168);
      ctx.moveTo(290, 168);
      ctx.lineTo(380, 162);
      ctx.stroke();
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 356, 34, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }),

    arthur_pro: createCustomFaceTexture((ctx) => {
      drawShades(ctx, "#090b10", "#38bdf8");
      ctx.strokeStyle = "#f1f5f9";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(130, 162);
      ctx.lineTo(216, 172);
      ctx.moveTo(296, 172);
      ctx.lineTo(382, 162);
      ctx.stroke();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(256, 348, 42, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
    }),

    briggs_stern: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 178, 224, 38, 40, 0.72);
      drawEyeBags(ctx, 334, 224, 38, 40, 0.72);
      drawWhiteEye(ctx, 180, 220, 28, 30, 12);
      drawWhiteEye(ctx, 332, 220, 28, 30, 12);
      drawMustache(ctx, "#1e293b");
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(212, 344);
      ctx.lineTo(300, 344);
      ctx.stroke();
    }),

    briggs_groove: createCustomFaceTexture((ctx) => {
      drawShades(ctx, "#0c182c", "#f472b6");
      drawMustache(ctx, "#1e293b");
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(256, 334, 48, Math.PI * 0.08, Math.PI * 0.92, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    sentinel_visor: createCustomFaceTexture((ctx) => {
      // Glowing cyan-to-magenta equalizer visor across dark chrome face!
      const vg = ctx.createLinearGradient(88, 210, 424, 210);
      vg.addColorStop(0, "#22d3ee");
      vg.addColorStop(0.5, "#f472b6");
      vg.addColorStop(1, "#22d3ee");
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 24;
      ctx.fillStyle = "#090418";
      ctx.strokeStyle = vg;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.roundRect(78, 174, 356, 120, 28);
      ctx.fill();
      ctx.stroke();

      const bars = [24, 52, 82, 46, 92, 60, 88, 38, 66, 30];
      bars.forEach((h, i) => {
        ctx.fillStyle = i % 2 === 0 ? "#22d3ee" : "#f472b6";
        ctx.fillRect(108 + i * 30, 234 - h * 0.5, 20, h);
      });
    }),

    sentinel_happy: createCustomFaceTexture((ctx) => {
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 28;
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 132px 'Arial Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★  ★", 256, 224);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(256, 286, 86, Math.PI * 0.14, Math.PI * 0.86, false);
      ctx.stroke();
    }),

    crowd_groove: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.22);
      drawShades(ctx, "#0b1120", "#f472b6");
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(256, 300, 56, Math.PI * 0.14, Math.PI * 0.86, false);
      ctx.stroke();
    }),
  };
}

function extractCharParts(root: THREE.Group, skinHex: string, fabricHex: string, seed: number): CharParts {
  const skinTex = makeWarmSkinTexture(skinHex);
  const fabricPack = makeFabricPack(fabricHex, 2, seed);
  const ribPack = makeKnitRibPack(fabricHex, "#1f2937", "#cbd5e1", 1.2);
  const tweedPack = makePlaidTweedPack("#64748b", "#334155", "#94a3b8", 1.6);

  const parts: CharParts = { root, chestEQ: [] };
  root.traverse((obj) => {
    const n = obj.name;
    if (n === "Torso") parts.torso = obj;
    else if (n === "Head") parts.head = obj;
    else if (n === "LeftArm") parts.leftArm = obj;
    else if (n === "RightArm") parts.rightArm = obj;
    else if (n === "LeftLeg") parts.leftLeg = obj;
    else if (n === "RightLeg") parts.rightLeg = obj;
    else if (n === "Fedora") parts.fedora = obj;
    else if (n === "WalkingCane") parts.cane = obj;
    else if (n === "Keytar") parts.keytar = obj;
    else if (n === "LaserBaton") parts.laserBaton = obj;
    else if (n === "ScorePaddle") parts.scorePaddle = obj;
    else if (n === "HoverVinyl_L") parts.hoverVinylL = obj;
    else if (n === "HoverVinyl_R") parts.hoverVinylR = obj;
    else if (n.startsWith("ChestEQ_")) parts.chestEQ.push(obj);

    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = obj.material as THREE.MeshStandardMaterial;
      if (n === "FaceDecal") {
        const fm = new THREE.MeshStandardMaterial({
          transparent: true,
          alphaTest: 0.04,
          roughness: 0.42,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        obj.material = fm;
        parts.faceMat = fm;
      } else if (n === "HeadMesh" || n.endsWith("_Hand") || n === "Neck") {
        if (!n.includes("DJ_Head")) {
          obj.material = new THREE.MeshPhysicalMaterial({
            map: skinTex,
            roughness: 0.48,
            metalness: 0.0,
            sheen: 0.14,
            sheenColor: new THREE.Color("#ffe0c2"),
          });
        }
      } else if (n === "Torso_Mesh" && mat) {
        const cloned = mat.clone();
        cloned.bumpMap = seed % 2 === 0 ? fabricPack.bumpMap : tweedPack.bumpMap;
        cloned.bumpScale = 0.03;
        obj.material = cloned;
      } else if (n.endsWith("_Sleeve") && mat) {
        const cloned = mat.clone();
        cloned.bumpMap = ribPack.bumpMap;
        cloned.bumpScale = 0.025;
        obj.material = cloned;
      }
    }
  });
  return parts;
}

function resetRig(p: CharParts | undefined) {
  if (!p) return;
  p.root.rotation.order = "YXZ";
  p.root.rotation.set(0, 0, 0);
  p.root.scale.set(1, 1, 1);
  if (p.torso) {
    p.torso.position.y = p.root.name === "DJSentinel" ? 2.75 : 1.88;
    p.torso.rotation.order = "YXZ";
    p.torso.rotation.set(0, 0, 0);
  }
  if (p.head) p.head.rotation.set(0, 0, 0);
  if (p.leftArm) p.leftArm.rotation.set(0, 0, 0);
  if (p.rightArm) p.rightArm.rotation.set(0, 0, 0);
  if (p.leftLeg) p.leftLeg.rotation.set(0, 0, 0);
  if (p.rightLeg) p.rightLeg.rotation.set(0, 0, 0);
  if (p.fedora) {
    p.fedora.rotation.set(-0.14, 0.09, 0);
  }
  if (p.cane) p.cane.visible = true;
}

function makeLightCone(radiusTop: number, radiusBottom: number, height: number, color: string, opacity: number) {
  const geo = new THREE.ConeGeometry(radiusBottom, height, 28, 1, true);
  // Shift apex to origin (0,0,0), flaring toward +Y
  geo.translate(0, -height * 0.5, 0);
  geo.rotateX(Math.PI);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  if (radiusTop > 0) {
    // Kept for API symmetry
    void radiusTop;
  }
  return mesh;
}

function makeStarfieldTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#050211");
  g.addColorStop(0.52, "#190a38");
  g.addColorStop(0.84, "#3e1152");
  g.addColorStop(1, "#0b1430");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle synthwave magenta-cyan horizon glow band
  const hg = ctx.createRadialGradient(512, 415, 20, 512, 415, 420);
  hg.addColorStop(0, "rgba(236, 72, 153, 0.34)");
  hg.addColorStop(0.5, "rgba(34, 211, 238, 0.14)");
  hg.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 1024, 512);

  let s = 4219;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 220; i++) {
    const x = rnd() * 1024;
    const y = rnd() * 340;
    const r = 0.8 + rnd() * 2.1;
    ctx.fillStyle = i % 5 === 0 ? "#a5f3fc" : i % 7 === 0 ? "#fbcfe8" : "#ffffff";
    ctx.globalAlpha = 0.45 + rnd() * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const CROWD_SPOTS = [
  { x: -8.0, z: 3.8, yaw: 1.15, tint: "#06b6d4", phase: 0.0 },
  { x: -7.9, z: -2.6, yaw: 0.92, tint: "#ec4899", phase: 1.4 },
  { x: -7.8, z: -5.2, yaw: 0.72, tint: "#facc15", phase: 2.3 },
  { x: 8.0, z: 2.0, yaw: -1.18, tint: "#a855f7", phase: 0.8 },
  { x: 8.0, z: -2.0, yaw: -0.95, tint: "#f43f5e", phase: 1.9 },
  { x: 7.8, z: 5.5, yaw: -1.45, tint: "#2dd4bf", phase: 3.1 },
] as const;

const NeonSceneInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const models = useGlbMap(MODEL_MANIFEST);

  const t = frame / fps;
  const beatHz = 124 / 60;
  const beatPhase = t * beatHz * Math.PI * 2;
  const beatPulse = Math.pow(Math.max(0, Math.sin(beatPhase * 0.5)), 4);

  const signs = useMemo(() => buildSignTextures(), []);
  const faces = useMemo(() => buildFaces(), []);
  const skyTex = useMemo(() => makeStarfieldTex(), []);

  // Extract hero rigs deterministically inside useMemo (zero useEffect lag!)
  const eli = useMemo(
    () => (models.eli ? extractCharParts(models.eli, "#f2c9a0", "#dc2626", 11) : undefined),
    [models.eli]
  );
  const chloe = useMemo(
    () => (models.chloe ? extractCharParts(models.chloe, "#f6d2ae", "#0891b2", 22) : undefined),
    [models.chloe]
  );
  const arthur = useMemo(
    () => (models.arthur ? extractCharParts(models.arthur, "#eec49b", "#e2e8f0", 33) : undefined),
    [models.arthur]
  );
  const briggs = useMemo(
    () => (models.briggs ? extractCharParts(models.briggs, "#e5b58a", "#3b82f6", 44) : undefined),
    [models.briggs]
  );
  const sentinel = useMemo(() => {
    if (!models.sentinel) return undefined;
    const p = extractCharParts(models.sentinel, "#1e293b", "#1e1b4b", 55);
    p.root.traverse((o) => {
      if (o.name === "ScorePaddleFace" && o instanceof THREE.Mesh) {
        o.material = new THREE.MeshStandardMaterial({
          map: signs.scorePaddle,
          emissiveMap: signs.scorePaddle,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 0.75,
          roughness: 0.25,
          side: THREE.DoubleSide,
        });
      }
    });
    // Attach translucent neon targeting beam cone to LaserBaton!
    if (p.laserBaton && !p.laserBaton.getObjectByName("SentinelBeamCone")) {
      const cone = makeLightCone(0.18, 2.9, 13.0, "#22d3ee", 0.28);
      cone.name = "SentinelBeamCone";
      cone.position.set(0, 1.78, 0);
      p.laserBaton.add(cone);
    }
    return p;
  }, [models.sentinel, signs.scorePaddle]);

  // Clone 6 tinted background crowd dancers along left/right sidewalks!
  const crowdDancers = useMemo(() => {
    if (!models.crowd) return [];
    return CROWD_SPOTS.map((spot, idx) => {
      const clone = models.crowd!.clone(true);
      const parts = extractCharParts(clone, idx % 2 === 0 ? "#f2c9a0" : "#e8be94", spot.tint, 60 + idx);
      clone.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.name === "Torso_Mesh" || o.name.endsWith("_Sleeve"))) {
          const m = (o.material as THREE.MeshStandardMaterial).clone();
          m.color.set(spot.tint);
          o.material = m;
        }
      });
      if (parts.faceMat) parts.faceMat.map = faces.crowd_groove;
      return { spot, parts };
    });
  }, [models.crowd, faces.crowd_groove]);

  // Extract Retro Cruiser animated wheel handles + headlight beams!
  const cruiserHandles = useMemo(() => {
    if (!models.cruiser) return undefined;
    const wheels: THREE.Object3D[] = [];
    let body: THREE.Object3D | undefined;
    models.cruiser.traverse((o) => {
      if (o.name.startsWith("Wheel_")) wheels.push(o);
      if (o.name === "CarBodyGroup") body = o;
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    if (body && !body.getObjectByName("CruiserHeadConeL")) {
      for (const sz of [-0.88, 0.88]) {
        const cone = makeLightCone(0.15, 1.8, 7.4, "#fef08a", 0.08);
        cone.name = sz < 0 ? "CruiserHeadConeL" : "CruiserHeadConeR";
        cone.position.set(3.2, 0.68, sz);
        cone.rotation.z = -Math.PI * 0.5;
        body.add(cone);
      }
    }
    return { root: models.cruiser, wheels, body };
  }, [models.cruiser]);

  // Extract Neon Boulevard interactive handles inside useMemo!
  const boulev = useMemo<BoulevardHandles | undefined>(() => {
    if (!models.boulevard) return undefined;
    const h: BoulevardHandles = { tiles: [], eqLeft: [], eqRight: [] };
    models.boulevard.traverse((o) => {
      const n = o.name;
      if (n.startsWith("DanceTile_") && o instanceof THREE.Mesh) {
        const [, gxS, gyS] = n.split("_");
        const gx = Number(gxS);
        const gy = Number(gyS);
        const wx = (gx - 2) * 1.72;
        const wz = -(0.5 + (gy - 2) * 1.72);
        const m = new THREE.MeshStandardMaterial({
          color: "#1e1b38",
          roughness: 0.24,
          metalness: 0.25,
          emissive: new THREE.Color("#06b6d4"),
          emissiveIntensity: 0.16,
        });
        o.material = m;
        // Lift tiles clearly above StageRimOuter & leave crisp beveled grid seams!
        o.position.y += 0.06;
        o.scale.set(0.93, 1.0, 0.93);
        o.receiveShadow = true;
        h.tiles.push({ mesh: o, mat: m, gx, gy, wx, wz, dist: Math.hypot(wx, wz + 0.5) });
      } else if (n === "StageRimOuter") {
        o.position.y -= 0.08;
      } else if (n === "StageNeonRing") {
        // Hide solid cylinder cap that was covering all 24 glowing DanceTiles!
        o.visible = false;
      } else if (n.startsWith("EQBar_L_")) {
        h.eqLeft.push(o);
      } else if (n.startsWith("EQBar_R_")) {
        h.eqRight.push(o);
      } else if (n === "SpinningVinylPivot") {
        h.vinylPivot = o;
      } else if (n === "Searchlight_L") {
        h.searchlightL = o;
      } else if (n === "Searchlight_R") {
        h.searchlightR = o;
      } else if (n === "DiscoOrbPivot") {
        h.discoPivot = o;
      } else if (n === "DiscoHaloRing") {
        // Hide solid disc cylinder so full mirror disco ball shines cleanly!
        o.visible = false;
      } else if (n === "CountdownBoardFace" && o instanceof THREE.Mesh) {
        const cm = new THREE.MeshStandardMaterial({
          map: signs.countdowns["11:55"],
          emissiveMap: signs.countdowns["11:55"],
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 1.08,
          roughness: 0.25,
          side: THREE.DoubleSide,
        });
        o.material = cm;
        h.countdownMat = cm;
      } else if (n === "CinemaMarqueeFace" && o instanceof THREE.Mesh) {
        const cm = new THREE.MeshStandardMaterial({
          map: signs.cinemaMarquee,
          emissiveMap: signs.cinemaMarquee,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 0.95,
          roughness: 0.3,
          side: THREE.DoubleSide,
        });
        o.material = cm;
        h.cinemaMat = cm;
      } else if (n === "DinerSignFace" && o instanceof THREE.Mesh) {
        const dm = new THREE.MeshStandardMaterial({
          map: signs.dinerSign,
          emissiveMap: signs.dinerSign,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 0.95,
          roughness: 0.3,
          side: THREE.DoubleSide,
        });
        o.material = dm;
        h.dinerMat = dm;
      }
      if (o instanceof THREE.Mesh) {
        o.receiveShadow = true;
        if (!n.includes("Asphalt") && !n.includes("Sidewalk") && !n.includes("Tile")) {
          o.castShadow = true;
        }
      }
    });

    // Add crisp hollow glowing neon torus ring around the circular stage perimeter!
    if (!models.boulevard.getObjectByName("HollowStageRing")) {
      const ringGeo = new THREE.TorusGeometry(6.32, 0.11, 16, 72);
      ringGeo.rotateX(Math.PI * 0.5);
      const ringMat = new THREE.MeshStandardMaterial({
        color: "#ec4899",
        emissive: new THREE.Color("#ec4899"),
        emissiveIntensity: 1.65,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.name = "HollowStageRing";
      ring.position.set(0, 0.15, -0.5);
      models.boulevard.add(ring);
      h.stageNeonRingMat = ringMat;
    }

    // Add sleek hollow neon Saturn torus ring to DiscoOrbPivot!
    if (h.discoPivot && !h.discoPivot.getObjectByName("HollowDiscoTorus")) {
      const tGeo = new THREE.TorusGeometry(1.76, 0.065, 16, 56);
      tGeo.rotateX(Math.PI * 0.42);
      const tMat = new THREE.MeshStandardMaterial({
        color: "#22d3ee",
        emissive: new THREE.Color("#22d3ee"),
        emissiveIntensity: 1.9,
        roughness: 0.15,
      });
      const torus = new THREE.Mesh(tGeo, tMat);
      torus.name = "HollowDiscoTorus";
      h.discoPivot.add(torus);
      h.discoHalo = torus;
    }

    // Attach volumetric sky searchlight beams to Searchlight_L & Searchlight_R!
    for (const [sl, col] of [
      [h.searchlightL, "#22d3ee"],
      [h.searchlightR, "#f472b6"],
    ] as const) {
      if (sl && !sl.getObjectByName("SkyBeamCone")) {
        const beam = makeLightCone(0.45, 3.8, 28.0, col, 0.14);
        beam.name = "SkyBeamCone";
        beam.position.set(0, 0.9, 0);
        sl.add(beam);
      }
    }
    return h;
  }, [models.boulevard, signs]);

  // --- LIVE STORY STATE BY FRAME (exact 23-beat timings!) ---
  const isMidnight = frame >= 1750;
  const isFreezeBeat = frame >= 729 && frame < 841;
  const isPanic = frame >= 2110 && frame < 2367;
  const isEliMoonwalk = frame >= 2367 && frame < 2493;
  const isEliSpin = frame >= 2493 && frame < 2596;
  const isFinale = frame >= 2596;
  const isDiscoDropping = frame >= 1396;
  const isArthurLean = frame >= 1868 && frame < 1986;

  // Countdown Billboard sync
  let cdKey: CountdownKey = "11:55";
  if (frame >= 2596) cdKey = "10/10";
  else if (frame >= 1750) cdKey = "12:00";
  else if (frame >= 1396) cdKey = "11:59";
  else if (frame >= 1156) cdKey = "11:58";
  else if (frame >= 841) cdKey = "11:57";
  else if (frame >= 489) cdKey = "11:56";

  // --- INTERACTIVE BACKGROUND ANIMATION ---
  if (boulev) {
    if (boulev.countdownMat) {
      const targetTex = signs.countdowns[cdKey];
      if (boulev.countdownMat.map !== targetTex) {
        boulev.countdownMat.map = targetTex;
        boulev.countdownMat.emissiveMap = targetTex;
        boulev.countdownMat.needsUpdate = true;
      }
    }

    // Spinning rooftop 3D vinyl record on Moonwalk Diner!
    if (boulev.vinylPivot) {
      boulev.vinylPivot.rotation.x = t * (isMidnight ? 3.2 : 1.15);
    }

    // Pumping 3D LED Equalizer Bars atop both Speaker Towers!
    const eqEnergy = isMidnight ? 1.55 : isDiscoDropping ? 1.05 : 0.65;
    boulev.eqLeft.forEach((b, i) => {
      const wave = 0.35 + Math.abs(Math.sin(beatPhase * 0.5 + i * 0.85)) * eqEnergy;
      b.scale.y = Math.max(0.22, wave);
    });
    boulev.eqRight.forEach((b, i) => {
      const wave = 0.35 + Math.abs(Math.cos(beatPhase * 0.5 + i * 0.72)) * eqEnergy;
      b.scale.y = Math.max(0.22, wave);
    });

    // Dual Sky Searchlights sweeping overhead!
    if (boulev.searchlightL) {
      boulev.searchlightL.rotation.z = 0.36 * Math.sin(t * 0.95) - 0.14;
      boulev.searchlightL.rotation.x = 0.24 * Math.cos(t * 0.72);
    }
    if (boulev.searchlightR) {
      boulev.searchlightR.rotation.z = -0.36 * Math.sin(t * 0.95 + 1.1) + 0.14;
      boulev.searchlightR.rotation.x = 0.24 * Math.sin(t * 0.68);
    }

    // Retractable Neon Disco Orb — tucked completely OUT OF SIGHT before Beat 12 (frame 1396)!
    if (boulev.discoPivot) {
      if (!isDiscoDropping) {
        boulev.discoPivot.visible = false;
        boulev.discoPivot.position.y = 28;
      } else {
        boulev.discoPivot.visible = true;
        const dropP = smootherstep(1396, 1495, frame);
        // Keep Disco Orb cleanly above the 12:00 / 10/10 billboard face on Beats 15 & 22!
        const targetY = frame >= 1750 ? 12.2 : 9.8;
        const finaleLift = isFinale ? 0.35 * smootherstep(2596, 2650, frame) : 0;
        boulev.discoPivot.position.y = THREE.MathUtils.lerp(22.0, targetY, dropP) + finaleLift;
        boulev.discoPivot.rotation.y = t * (isMidnight ? 2.4 : 1.1);
        if (boulev.discoHalo) {
          boulev.discoHalo.rotation.z = Math.sin(t * 1.8) * 0.24;
        }
      }
    }

    // Reactive Billie Jean Stage Tiles (saturated, crisp checkerboard contrast!)
    if (boulev.stageNeonRingMat) {
      boulev.stageNeonRingMat.emissive.set(
        isFreezeBeat ? "#38bdf8" : isMidnight ? "#facc15" : "#ec4899"
      );
      boulev.stageNeonRingMat.emissiveIntensity = isMidnight ? 1.8 + beatPulse * 0.7 : 1.35;
    }

    for (const tile of boulev.tiles) {
      let emColor = "#1e1b4b";
      let emInt = 0.22;

      if (isFreezeBeat) {
        emColor = (tile.gx + tile.gy) % 2 === 0 ? "#0ea5e9" : "#0284c7";
        emInt = 1.25 + 0.25 * Math.sin(t * 12);
      } else if (frame >= 612 && frame < 729) {
        const wave = Math.sin(tile.dist * 1.4 - t * 6.5);
        emColor = wave > 0 ? "#eab308" : "#db2777";
        emInt = wave > 0 ? 1.45 : 0.45;
      } else if (isEliMoonwalk || isEliSpin || isFinale) {
        const eliX = isEliMoonwalk
          ? THREE.MathUtils.lerp(-2.2, 1.8, smootherstep(2367, 2493, frame))
          : 0.2;
        const dEli = Math.hypot(tile.wx - eliX, tile.wz - 0.5);
        const checker = (tile.gx + tile.gy) % 2 === 0;
        if (dEli < 2.2) {
          emColor = checker ? "#facc15" : "#f59e0b";
          emInt = 1.65;
        } else if (isFinale) {
          emColor = checker ? "#eab308" : "#db2777";
          emInt = checker ? 1.25 + beatPulse * 0.4 : 0.85;
        } else {
          emColor = checker ? "#db2777" : "#0891b2";
          emInt = 0.55 + beatPulse * 0.35;
        }
      } else if (isMidnight) {
        const checker = (tile.gx + tile.gy) % 2 === 0;
        const ring = Math.floor(tile.dist * 0.9 + t * 3.0) % 2 === 0;
        emColor = ring ? (checker ? "#eab308" : "#f59e0b") : checker ? "#db2777" : "#06b6d4";
        emInt = ring ? 1.25 + beatPulse * 0.35 : 0.45;
      } else if (frame >= 1986 && frame < 2110) {
        emColor = (tile.gx + tile.gy) % 2 === 0 ? "#eab308" : "#0891b2";
        emInt = 0.95 + 0.35 * Math.sin(tile.wx - t * 5);
      } else {
        const alt = (tile.gx + tile.gy) % 2 === 0;
        emColor = alt ? "#06b6d4" : "#db2777";
        emInt = 0.32 + 0.22 * Math.max(0, Math.sin(beatPhase * 0.5 + tile.dist * 0.7));
      }
      tile.mat.emissive.set(emColor);
      tile.mat.emissiveIntensity = emInt;
    }
  }

  // Cruising 1980s Retro Convertible across the background boulevard (Z = -10.5)!
  if (cruiserHandles) {
    const cycle = (t * 0.14) % 2.0; // smooth back-and-forth loop
    const goingRight = cycle < 1.0;
    const p = goingRight ? cycle : 2.0 - cycle;
    const carX = THREE.MathUtils.lerp(-23, 23, p);
    cruiserHandles.root.position.set(carX, 0.0, -10.5);
    cruiserHandles.root.rotation.y = goingRight ? 0 : Math.PI;
    const wheelSpin = t * 9.2 * (goingRight ? -1 : 1);
    cruiserHandles.wheels.forEach((w) => {
      w.rotation.z = wheelSpin;
    });
    if (cruiserHandles.body) {
      cruiserHandles.body.position.y = 0.65 + beatPulse * 0.045;
    }
  }

  // Background Sidewalk Crowd Dancers (6 varied neon townsfolk!)
  crowdDancers.forEach(({ spot, parts }) => {
    resetRig(parts);
    parts.root.position.set(spot.x, 0.24, spot.z);
    parts.root.rotation.y = spot.yaw;
    const energy = isMidnight || isFinale ? 1.0 : 0.45;
    const bounce = Math.abs(Math.sin(beatPhase * 0.5 + spot.phase)) * 0.18 * energy;
    if (parts.torso) {
      parts.torso.position.y = 1.88 + bounce;
      parts.torso.rotation.y = Math.sin(beatPhase * 0.5 + spot.phase) * 0.18 * energy;
    }
    if (parts.leftArm && parts.rightArm) {
      if (isFinale || isEliSpin) {
        // Cheer hands high!
        parts.leftArm.rotation.x = -2.45 + Math.sin(t * 10 + spot.phase) * 0.25;
        parts.rightArm.rotation.x = -2.45 - Math.sin(t * 10 + spot.phase) * 0.25;
      } else {
        parts.leftArm.rotation.x = -0.65 + Math.sin(beatPhase + spot.phase) * 0.42 * energy;
        parts.rightArm.rotation.x = -0.65 - Math.sin(beatPhase + spot.phase) * 0.42 * energy;
      }
    }
    if (parts.leftLeg && parts.rightLeg) {
      parts.leftLeg.rotation.x = Math.sin(beatPhase + spot.phase) * 0.22 * energy;
      parts.rightLeg.rotation.x = -Math.sin(beatPhase + spot.phase) * 0.22 * energy;
    }
  });

  // --- ZERO-OVERLAP HERO CHOREOGRAPHY (≥ 4.0m spacing between all characters!) ---
  const setFace = (p: CharParts | undefined, key: FaceKey) => {
    if (p?.faceMat) {
      p.faceMat.map = faces[key];
      p.faceMat.needsUpdate = true;
    }
  };

  // Base non-overlapping hero positions (circular stage top Y = 0.12)
  let eliPos: [number, number, number] = [0.0, 0.12, 0.5];
  let chloePos: [number, number, number] = [-4.3, 0.12, -0.8];
  let arthurPos: [number, number, number] = [4.4, 0.12, -0.4];
  let briggsPos: [number, number, number] = [2.6, 0.12, -4.1];
  let sentPos: [number, number, number] = [-1.8, 0.28, -4.9];

  // Shift Eli & Chloe slightly left during Grandpa's Beat 16 45° lean so camera sightline is 100% open!
  if (isArthurLean) {
    eliPos = [-1.8, 0.12, 0.4];
    chloePos = [-4.8, 0.12, -1.6];
  }

  // ---- ELI (Red Thriller Moto Jacket + Curly Puff + Silver Glove + Black Fedora) ----
  if (eli) {
    resetRig(eli);
    let eliYaw = 0.18;
    let eliFace: FaceKey = "eli_cocky";

    if (frame < 729) {
      // Curious newcomer watching town
      eliYaw = 0.15 + Math.sin(t * 0.8) * 0.12;
      eliFace = "eli_tired";
      if (eli.torso) eli.torso.position.y = 1.88 + Math.sin(t * 2.2) * 0.04;
      if (eli.rightArm) eli.rightArm.rotation.x = -0.2;
    } else if (isFreezeBeat) {
      // Frozen icy pose
      eliFace = "eli_panic";
      if (eli.leftArm) eli.leftArm.rotation.set(-0.9, 0, -0.4);
      if (eli.rightArm) eli.rightArm.rotation.set(-1.3, 0, 0.5);
    } else if (frame >= 841 && frame < 1030) {
      // Beat 7-8: Cocky Eli thinks it's a prank!
      eliFace = "eli_cocky";
      eliYaw = 0.12;
      if (eli.rightArm) eli.rightArm.rotation.set(-0.55, 0, 0.35);
      if (eli.leftArm) eli.leftArm.rotation.set(-0.18, 0, -0.18);
      if (eli.head) eli.head.rotation.z = Math.sin(t * 2.4) * 0.08;
    } else if (frame >= 1030 && frame < 1269) {
      // Beat 9-10: Chloe warns him & tosses silver glove!
      eliYaw = -0.58;
      eliFace = frame >= 1156 ? "eli_panic" : "eli_tired";
      const catchT = smootherstep(1180, 1218, frame);
      if (eli.rightArm) eli.rightArm.rotation.x = -0.4 - catchT * 1.1;
      if (eli.leftArm) eli.leftArm.rotation.x = -0.45 - catchT * 0.8;
    } else if (frame >= 1269 && frame < 1396) {
      // Beat 11: Comedic practice slide wipeout!
      const slipP = smootherstep(1305, 1345, frame);
      eliFace = "eli_dizzy";
      eliPos = [THREE.MathUtils.lerp(0.0, -0.8, slipP), 0.12 + Math.sin(slipP * Math.PI) * 0.35, 0.5];
      eli.root.rotation.z = -slipP * 1.18;
      eli.root.rotation.x = -slipP * 0.35;
      if (eli.leftArm) eli.leftArm.rotation.set(-2.0, 0, -0.6);
      if (eli.rightArm) eli.rightArm.rotation.set(-1.6, 0, 0.7);
      if (eli.leftLeg) eli.leftLeg.rotation.x = -0.75 * slipP;
      if (eli.rightLeg) eli.rightLeg.rotation.x = 0.65 * slipP;
    } else if (frame >= 1396 && frame < 1750) {
      // Nervous watching clock/disco ball drop
      eliFace = "eli_tired";
      if (eli.head) eli.head.rotation.x = -0.28;
      if (eli.leftArm) eli.leftArm.rotation.x = -0.3;
    } else if (frame >= 1750 && frame < 2110) {
      // Midnight begins — wide-eyed hyped groove with pros!
      eliFace = "eli_groove";
      if (eli.torso) eli.torso.rotation.y = Math.sin(beatPhase) * 0.16;
      if (eli.leftLeg) eli.leftLeg.rotation.x = Math.sin(beatPhase) * 0.18;
      if (eli.rightLeg) eli.rightLeg.rotation.x = -Math.sin(beatPhase) * 0.18;
      if (eli.leftArm) eli.leftArm.rotation.x = -0.45 + Math.sin(beatPhase) * 0.3;
      if (eli.rightArm) eli.rightArm.rotation.x = -0.45 - Math.sin(beatPhase) * 0.3;
    } else if (isPanic) {
      // Beats 18-19: Caught in blinding spotlight — sweating panic!
      eliFace = "eli_panic";
      eliYaw = 0.05;
      const tremble = Math.sin(t * 28) * 0.04;
      if (eli.torso) eli.torso.rotation.z = tremble;
      if (eli.leftArm) eli.leftArm.rotation.set(-1.55, 0, -0.45);
      if (eli.rightArm) eli.rightArm.rotation.set(-1.65, 0, 0.45);
      if (eli.head) eli.head.rotation.x = -0.18 + Math.sin(t * 16) * 0.05;
    } else if (isEliMoonwalk) {
      // Beat 20: Silky side-profile Michael Jackson MOONWALK across the plaza!
      const mwP = smootherstep(2367, 2493, frame);
      eliPos = [THREE.MathUtils.lerp(-2.2, 2.0, mwP), 0.12, 0.5];
      eliYaw = -Math.PI * 0.46; // facing left while gliding smoothly RIGHT backward!
      eliFace = "eli_groove";
      const stride = Math.sin(t * 10.5);
      if (eli.leftLeg) eli.leftLeg.rotation.x = stride * 0.52;
      if (eli.rightLeg) eli.rightLeg.rotation.x = -stride * 0.52;
      if (eli.torso) {
        eli.torso.rotation.x = 0.14;
        eli.torso.position.y = 1.88 + Math.abs(stride) * 0.08;
      }
      if (eli.head) eli.head.rotation.x = Math.sin(t * 10.5) * 0.08; // smooth MJ head pop!
      if (eli.leftArm) eli.leftArm.rotation.set(-0.65, 0, -0.22);
      if (eli.rightArm) eli.rightArm.rotation.set(0.35, 0, 0.28);
    } else if (isEliSpin) {
      // Beat 21: Fast 720° spin → toe-stand → fedora tip!
      const spinP = smootherstep(2493, 2555, frame);
      eliPos = [1.8, 0.12 + (spinP > 0.85 ? 0.24 : 0), 0.5];
      eliYaw = spinP * Math.PI * 4 + 0.18;
      eliFace = "eli_cheer";
      const tip = smootherstep(2545, 2585, frame);
      if (eli.rightArm) eli.rightArm.rotation.set(-2.35 * tip - 0.8 * (1 - tip), 0, 0.25);
      if (eli.leftArm) eli.leftArm.rotation.set(-0.9, 0, -0.6);
      if (eli.fedora) eli.fedora.rotation.x = -0.14 - tip * 0.35;
    } else if (isFinale) {
      // Beat 22: Champion cool MJ pose!
      eliPos = [0.2, 0.12, 0.8];
      eliYaw = 0.12;
      eliFace = "eli_cheer";
      if (eli.rightArm) eli.rightArm.rotation.set(-2.15, 0, 0.3);
      if (eli.leftArm) eli.leftArm.rotation.set(-0.5, 0, -0.4);
      if (eli.torso) eli.torso.position.y = 1.88 + beatPulse * 0.09;
    }

    eli.root.position.set(...eliPos);
    eli.root.rotation.y = eliYaw;
    setFace(eli, eliFace);
  }

  // ---- CHLOE (Twin Space-Buns + Teal/Gold Varsity Bomber + Magenta Skirt + Neon Keytar!) ----
  if (chloe) {
    resetRig(chloe);
    let chloeFace: FaceKey = frame >= 1030 && frame < 1396 ? "chloe_stressed" : isMidnight ? "chloe_groove" : "chloe_stressed";
    let chloeYaw = 0.42;

    if (frame >= 1030 && frame < 1269) {
      // Facing Eli earnestly, warning & tossing glove!
      chloeYaw = 1.15;
      const toss = smootherstep(1162, 1205, frame);
      if (chloe.rightArm) chloe.rightArm.rotation.x = -0.6 - Math.sin(toss * Math.PI) * 1.65;
      if (chloe.torso) chloe.torso.position.y = 1.88 + Math.sin(t * 7) * 0.04;
    } else if (isFreezeBeat) {
      chloeFace = "chloe_stressed";
      if (chloe.rightArm) chloe.rightArm.rotation.set(-1.1, 0, 0.35);
    } else if (isMidnight && !isFinale) {
      // Playing glowing Neon Keytar & spinning!
      chloeFace = "chloe_groove";
      chloeYaw = frame >= 1868 && frame < 1940 ? t * 7.5 : 0.45 + Math.sin(beatPhase * 0.5) * 0.28;
      if (chloe.torso) chloe.torso.position.y = 1.88 + beatPulse * 0.14;
      if (chloe.leftArm) chloe.leftArm.rotation.set(-1.05, 0.35, -0.15);
      if (chloe.rightArm) chloe.rightArm.rotation.set(-1.15, -0.25, Math.sin(t * 14) * 0.12);
    } else if (isFinale) {
      chloeFace = "chloe_cheer";
      chloeYaw = 0.36;
      if (chloe.rightArm) chloe.rightArm.rotation.set(-2.3, 0, 0.35);
      if (chloe.leftArm) chloe.leftArm.rotation.set(-1.05, 0.35, -0.15);
    } else {
      if (chloe.leftArm) chloe.leftArm.rotation.set(-0.95, 0.28, -0.15);
    }
    chloe.root.position.set(...chloePos);
    chloe.root.rotation.y = chloeYaw;
    setFace(chloe, chloeFace);
  }

  // ---- GRANDPA ARTHUR (Silver Pompadour + 3D Mustache + All-White Smooth Criminal Suit!) ----
  if (arthur) {
    resetRig(arthur);
    let arthurFace: FaceKey = frame >= 1534 ? "arthur_pro" : "arthur_tired";
    let arthurYaw = -0.36;
    const caneDitched = frame >= 1568;
    if (arthur.cane) arthur.cane.visible = !caneDitched;

    if (frame >= 1534 && frame < 1637) {
      // Beat 13: Ditches cane & cracks knuckles!
      arthurFace = "arthur_pro";
      const ditchP = smootherstep(1555, 1600, frame);
      if (arthur.rightArm) arthur.rightArm.rotation.x = -1.2 * ditchP;
      if (arthur.leftArm) arthur.leftArm.rotation.x = -1.1 * ditchP;
    } else if (isArthurLean) {
      // Beat 16: ICONIC 45° SMOOTH CRIMINAL ANTI-GRAVITY LEAN — completely unobstructed!
      arthurFace = "arthur_pro";
      arthurYaw = -Math.PI * 0.48; // clean side profile facing left toward center stage!
      const leanAmt = smootherstep(1875, 1922, frame) * 0.72; // crisp ~41° forward tilt!
      arthur.root.rotation.x = leanAmt;
      if (arthur.leftArm) arthur.leftArm.rotation.set(-0.18, 0, -0.15);
      if (arthur.rightArm) arthur.rightArm.rotation.set(-0.35, 0, 0.22);
      if (arthur.fedora) arthur.fedora.rotation.x = -0.25;
    } else if (isMidnight && !isFreezeBeat) {
      arthurFace = "arthur_pro";
      if (arthur.torso) {
        arthur.torso.position.y = 1.88 + beatPulse * 0.14;
        arthur.torso.rotation.y = Math.sin(beatPhase * 0.5) * 0.25;
      }
      if (arthur.rightArm) arthur.rightArm.rotation.set(-1.6 + Math.sin(beatPhase) * 0.35, 0, 0.35);
      if (arthur.leftArm) arthur.leftArm.rotation.set(-0.6, 0, -0.3);
    } else if (isFinale) {
      arthurFace = "arthur_pro";
      if (arthur.rightArm) arthur.rightArm.rotation.set(-2.2, 0, 0.3);
    }
    arthur.root.position.set(...arthurPos);
    arthur.root.rotation.y = arthurYaw;
    setFace(arthur, arthurFace);
  }

  // Dropped wooden cane prop on the stage right floor once Grandpa ditches it!
  const showDroppedCane = frame >= 1568 && models.cane;

  // ---- OFFICER BRIGGS (Flat-top + Peaked Patrol Visor Cap + 80s Sky-Blue Uniform!) ----
  if (briggs) {
    resetRig(briggs);
    let briggsFace: FaceKey = frame >= 1637 ? "briggs_groove" : "briggs_stern";
    let briggsYaw = -0.22;

    if (frame >= 1637 && frame < 1750) {
      // Beat 14: Tips peaked patrol cap low & pops up on toes!
      const tipP = smootherstep(1655, 1705, frame);
      briggsPos = [2.6, 0.12 + tipP * 0.22, -4.1];
      if (briggs.rightArm) briggs.rightArm.rotation.set(-2.15 * tipP, 0, 0.25);
      if (briggs.fedora) briggs.fedora.rotation.x = -0.14 - tipP * 0.38;
    } else if (frame >= 1986 && frame < 2110) {
      // Beat 17: Officer Briggs moonwalks sideways across the glowing gold tiles!
      const mwP = smootherstep(1986, 2110, frame);
      briggsPos = [THREE.MathUtils.lerp(4.2, -1.0, mwP), 0.12, -3.5];
      briggsYaw = Math.PI * 0.45;
      const st = Math.sin(t * 10.2);
      if (briggs.leftLeg) briggs.leftLeg.rotation.x = st * 0.48;
      if (briggs.rightLeg) briggs.rightLeg.rotation.x = -st * 0.48;
      if (briggs.leftArm) briggs.leftArm.rotation.set(-0.5, 0, -0.25);
      if (briggs.rightArm) briggs.rightArm.rotation.set(0.3, 0, 0.25);
    } else if (isMidnight && !isFreezeBeat) {
      if (briggs.torso) briggs.torso.position.y = 1.88 + beatPulse * 0.13;
      if (briggs.leftArm) briggs.leftArm.rotation.x = -0.7 + Math.sin(beatPhase) * 0.35;
      if (briggs.rightArm) briggs.rightArm.rotation.x = -0.7 - Math.sin(beatPhase) * 0.35;
    }
    briggs.root.position.set(...briggsPos);
    briggs.root.rotation.y = briggsYaw;
    setFace(briggs, briggsFace);
  }

  // ---- LEVITATING CHROME-NEON DJ SENTINEL (Hover Disc + Orbiting Vinyls + Chest EQ + 10/10 Paddle!) ----
  if (sentinel) {
    resetRig(sentinel);
    const riseP = smootherstep(373, 470, frame);
    const hoverY = THREE.MathUtils.lerp(-1.2, 0.85, riseP) + Math.sin(t * 3.1) * 0.22;
    sentinel.root.visible = frame >= 370;
    sentinel.root.position.set(sentPos[0], hoverY, sentPos[2]);
    sentinel.root.rotation.y = 0.22 + Math.sin(t * 0.85) * 0.1;

    // Spin orbiting shoulder vinyl discs & pulse chest equalizer bars!
    if (sentinel.hoverVinylL) {
      sentinel.hoverVinylL.rotation.z = t * 2.8;
      sentinel.hoverVinylL.rotation.y = Math.sin(t * 1.9) * 0.35;
    }
    if (sentinel.hoverVinylR) {
      sentinel.hoverVinylR.rotation.z = -t * 2.8;
      sentinel.hoverVinylR.rotation.y = -Math.sin(t * 1.9) * 0.35;
    }
    sentinel.chestEQ.forEach((b, i) => {
      const sy = 0.35 + Math.abs(Math.sin(beatPhase + i * 0.9)) * 0.55;
      b.scale.y = sy;
      // Keep bottom anchored cleanly inside chrome chest frame (no chin poking!)
      b.position.y = (1 - sy) * 0.94;
    });

    const beamCone = sentinel.laserBaton?.getObjectByName("SentinelBeamCone") as THREE.Mesh | undefined;
    if (beamCone) {
      const bm = beamCone.material as THREE.MeshBasicMaterial;
      const showBeam = (frame >= 489 && frame < 729) || isPanic || (isFinale && false);
      beamCone.visible = showBeam;
      if (isPanic) {
        bm.color.set("#facc15");
        bm.opacity = 0.34 + 0.1 * Math.sin(t * 18);
      } else {
        bm.color.set("#22d3ee");
        bm.opacity = 0.22;
      }
    }

    if (sentinel.rightArm) {
      if (isPanic) {
        // Lock blinding laser straight down toward Eli!
        sentinel.rightArm.rotation.set(-0.62, 0.28, -0.15);
      } else if (frame >= 489 && frame < 729) {
        sentinel.rightArm.rotation.set(-0.72, Math.sin(t * 2.4) * 0.65, 0.15);
      } else {
        sentinel.rightArm.rotation.set(-0.35 + Math.sin(t * 2) * 0.14, 0, 0.2);
      }
    }

    // Score Paddle raised high above Chloe's arm & facing straight at camera (+Z) at Beat 22!
    if (sentinel.scorePaddle) {
      sentinel.scorePaddle.visible = isFinale;
      if (isFinale) {
        sentinel.scorePaddle.position.set(0.35, -0.55, 0.92);
        sentinel.scorePaddle.rotation.set(0, 0, 0.08);
      }
    }
    if (sentinel.leftArm) {
      if (isFinale) {
        const up = dampedSpring((frame - 2596) / 30, 8.5, 5.0);
        sentinel.leftArm.rotation.set(0, 0, -0.32 * up);
      } else {
        sentinel.leftArm.rotation.set(-0.25 + Math.sin(beatPhase * 0.5) * 0.15, 0, -0.2);
      }
    }
    setFace(sentinel, isFinale ? "sentinel_happy" : "sentinel_visor");
  }

  // ---- Tossed Silver Glove Arc (Beat 10: frames 1168–1220) ----
  const showFlyingGlove = frame >= 1168 && frame <= 1222;
  const gloveP = smootherstep(1168, 1222, frame);
  const gloveX = THREE.MathUtils.lerp(-3.5, -0.5, gloveP);
  const gloveY = THREE.MathUtils.lerp(2.7, 2.5, gloveP) + Math.sin(gloveP * Math.PI) * 2.4;
  const gloveZ = THREE.MathUtils.lerp(-0.6, 0.4, gloveP);

  // ---- DYNAMIC MOVING CAMERA & PURPOSEFUL 9:16 VERTICAL FOV (42°–58°) ----
  // Calibrated for 1080x1920 vertical aspect (0.5625) so every wide, two-shot, billboard,
  // hero lean, lateral moonwalk, and finale has generous headroom and ZERO edge cropping!
  let camPos: [number, number, number] = [0, 6.2, 20.5];
  let camLook: [number, number, number] = [0, 2.8, -1.5];
  let camFov = 54;
  let camRoll = 0;

  if (frame < 118) {
    // Beat 0: Sweeping High-to-Low Crane Dive over the 80s Neon Boulevard!
    const p = smootherstep(0, 118, frame);
    camPos = [
      THREE.MathUtils.lerp(-5.6, 2.2, p),
      THREE.MathUtils.lerp(13.2, 6.2, p),
      THREE.MathUtils.lerp(22.5, 18.2, p),
    ];
    camLook = [0, 3.2, -2.5];
    camFov = THREE.MathUtils.lerp(58, 52, p);
  } else if (frame < 237) {
    // Beat 1: Lateral Tracking Dolly showcasing Officer Briggs & Grandpa Arthur!
    const p = smootherstep(118, 237, frame);
    camPos = [THREE.MathUtils.lerp(-1.2, 5.4, p), 4.0, THREE.MathUtils.lerp(14.0, 12.6, p)];
    camLook = [THREE.MathUtils.lerp(1.4, 3.8, p), 2.8, THREE.MathUtils.lerp(-3.0, -0.4, p)];
    camFov = THREE.MathUtils.lerp(52, 48, p);
  } else if (frame < 373) {
    // Beat 2: Unobstructed Elevated Tilt-Up onto Giant 11:55 LED Countdown Billboard + EQ Towers + Cruiser!
    const p = smootherstep(237, 373, frame);
    camPos = [THREE.MathUtils.lerp(-2.2, 2.2, p), 7.4, THREE.MathUtils.lerp(13.8, 11.4, p)];
    camLook = [0, THREE.MathUtils.lerp(7.6, 10.2, p), -15.5];
    camFov = THREE.MathUtils.lerp(56, 48, p);
  } else if (frame < 489) {
    // Beat 3: Heroic Low-Angle Rise & Orbital Arc around Levitating DJ Sentinel!
    const p = smootherstep(373, 489, frame);
    const ang = THREE.MathUtils.lerp(-0.55, 0.35, p);
    camPos = [-1.8 + Math.sin(ang) * 12.8, THREE.MathUtils.lerp(2.8, 5.4, p), -4.9 + Math.cos(ang) * 13.8];
    camLook = [-1.8, 4.0, -4.9];
    camFov = THREE.MathUtils.lerp(54, 48, p);
  } else if (frame < 612) {
    // Beat 4: High Diagonal Sweep tracking Sentinel's sweeping neon laser!
    const p = smootherstep(489, 612, frame);
    camPos = [THREE.MathUtils.lerp(6.4, -6.2, p), 10.2, 13.8];
    camLook = [0, 2.4, -3.5];
    camFov = 54;
  } else if (frame < 729) {
    // Beat 5: Low Footwork Glide along pulsing gold Billie Jean tiles!
    const p = smootherstep(612, 729, frame);
    camPos = [THREE.MathUtils.lerp(-5.6, 5.6, p), 2.4, 11.8];
    camLook = [0, 1.0, -0.5];
    camFov = 52;
  } else if (frame < 841) {
    // Beat 6: Dutch-Angle Icy Freeze-Flash Wide Shot!
    const p = smootherstep(729, 841, frame);
    camPos = [THREE.MathUtils.lerp(-1.4, 1.6, p), 5.6, 17.8];
    camLook = [0, 2.6, -1.2];
    camFov = THREE.MathUtils.lerp(54, 49, p);
    camRoll = 0.085;
  } else if (frame < 1030) {
    // Beats 7-8: Smooth Zoom-In + Subtle Orbit introducing Eli!
    const p = smootherstep(841, 1030, frame);
    const ang = THREE.MathUtils.lerp(-0.42, 0.25, p);
    camPos = [Math.sin(ang) * 10.2, THREE.MathUtils.lerp(4.0, 3.3, p), 0.5 + Math.cos(ang) * 10.2];
    camLook = [0, 2.6, 0.5];
    camFov = THREE.MathUtils.lerp(50, 44, p);
  } else if (frame < 1156) {
    // Beat 9: Tight Reaction Angle on Sweating, Eyebagged Chloe!
    const p = smootherstep(1030, 1156, frame);
    camPos = [THREE.MathUtils.lerp(-0.6, -1.2, p), 3.4, THREE.MathUtils.lerp(8.2, 6.8, p)];
    camLook = [-4.3, 2.9, -0.8];
    camFov = THREE.MathUtils.lerp(49, 43, p);
  } else if (frame < 1269) {
    // Beat 10: Wide Two-Shot framing Chloe's Silver Glove toss arc to Eli with generous margins!
    const p = smootherstep(1156, 1269, frame);
    camPos = [THREE.MathUtils.lerp(-2.2, -1.8, p), 4.0, THREE.MathUtils.lerp(13.8, 12.6, p)];
    camLook = [-2.1, 2.8, -0.2];
    camFov = 52;
  } else if (frame < 1396) {
    // Beat 11: Comedic Dutch-Angle Whip-Zoom on Eli's wipeout!
    const p = smootherstep(1269, 1396, frame);
    camPos = [THREE.MathUtils.lerp(3.2, -0.4, p), 3.2, THREE.MathUtils.lerp(11.8, 10.2, p)];
    camLook = [-0.4, 1.8, 0.5];
    camFov = THREE.MathUtils.lerp(52, 46, p);
    camRoll = -0.10;
  } else if (frame < 1534) {
    // Beat 12: Crane Tilt-Up Orbital Arc around Dropping Neon Disco Orb (11:59)!
    const p = smootherstep(1396, 1534, frame);
    const ang = THREE.MathUtils.lerp(-0.45, 0.45, p);
    camPos = [Math.sin(ang) * 16.5, THREE.MathUtils.lerp(4.6, 7.6, p), -0.5 + Math.cos(ang) * 17.5];
    camLook = [0, 8.6, -1.5];
    camFov = 55;
  } else if (frame < 1637) {
    // Beat 13: Crisp Medium Hero Zoom-In on Grandpa Arthur ditching his cane!
    const p = smootherstep(1534, 1637, frame);
    camPos = [THREE.MathUtils.lerp(6.4, 5.4, p), 3.4, THREE.MathUtils.lerp(10.6, 9.2, p)];
    camLook = [4.4, 2.6, -0.4];
    camFov = THREE.MathUtils.lerp(50, 44, p);
  } else if (frame < 1750) {
    // Beat 14: Low-Angle Hero Arc on Officer Briggs tipping peaked cap!
    const p = smootherstep(1637, 1750, frame);
    camPos = [THREE.MathUtils.lerp(0.6, 4.2, p), 2.8, 6.2];
    camLook = [2.6, 2.8, -4.1];
    camFov = THREE.MathUtils.lerp(50, 44, p);
  } else if (frame < 1868) {
    // Beat 15: Grand Sweeping 12:00 AM Explosion Crane Arc across Entire Neon City!
    const p = smootherstep(1750, 1868, frame);
    const ang = THREE.MathUtils.lerp(-0.32, 0.32, p);
    camPos = [Math.sin(ang) * 19.5, THREE.MathUtils.lerp(9.8, 6.8, p), Math.cos(ang) * 20.5];
    camLook = [0, 3.6, -2.5];
    camFov = THREE.MathUtils.lerp(58, 53, p);
  } else if (frame < 1986) {
    // Beat 16: UNOBSTRUCTED Full-Body Side-Profile Arc on Grandpa Arthur's 45° Smooth Criminal Lean!
    const p = smootherstep(1868, 1986, frame);
    camPos = [THREE.MathUtils.lerp(4.6, 3.0, p), 2.75, THREE.MathUtils.lerp(12.0, 11.4, p)];
    camLook = [2.85, 2.35, -0.4];
    camFov = THREE.MathUtils.lerp(54, 50, p);
  } else if (frame < 2110) {
    // Beat 17: Low Tracking Glide pacing Officer Briggs' backward moonwalk!
    const p = smootherstep(1986, 2110, frame);
    camPos = [THREE.MathUtils.lerp(5.2, -0.6, p), 2.8, 7.6];
    camLook = [THREE.MathUtils.lerp(3.2, -0.8, p), 2.3, -3.5];
    camFov = 50;
  } else if (frame < 2236) {
    // Beat 18: Dramatic Beam Lock-On Reverse Low Angle (Sentinel -> Eli)!
    const p = smootherstep(2110, 2236, frame);
    camPos = [THREE.MathUtils.lerp(5.8, 4.2, p), 3.6, THREE.MathUtils.lerp(12.2, 10.6, p)];
    camLook = [-0.6, 3.2, -1.8];
    camFov = 52;
  } else if (frame < 2367) {
    // Beat 19: Suspenseful Dutch-Angle Zoom-In on Panicked Sweating Eli (5 seconds left)!
    const p = smootherstep(2236, 2367, frame);
    camPos = [THREE.MathUtils.lerp(1.2, 0.4, p), 3.4, THREE.MathUtils.lerp(11.4, 8.8, p)];
    camLook = [0, 2.7, 0.5];
    camFov = THREE.MathUtils.lerp(49, 42, p);
    camRoll = 0.08 * Math.sin(p * Math.PI);
  } else if (frame < 2493) {
    // Beat 20: Sweeping Side-Profile Tracking Dolly pacing Eli's Full-Body Silky Moonwalk!
    const p = smootherstep(2367, 2493, frame);
    const eliX = THREE.MathUtils.lerp(-2.2, 2.0, p);
    camPos = [eliX + 0.3, THREE.MathUtils.lerp(2.6, 3.0, p), 11.4];
    camLook = [eliX, 2.4, 0.5];
    camFov = 50;
  } else if (frame < 2596) {
    // Beat 21: Fast Orbital Arc around Eli's 720° Spin, Toe-Stand & Fedora Tip!
    const p = smootherstep(2493, 2596, frame);
    const ang = THREE.MathUtils.lerp(-0.65, 0.65, p);
    camPos = [1.8 + Math.sin(ang) * 10.4, THREE.MathUtils.lerp(2.8, 3.6, p), 0.5 + Math.cos(ang) * 10.4];
    camLook = [1.8, 2.7, 0.5];
    camFov = 50;
  } else {
    // Beat 22: Grand Pull-Back Finale showing ALL 5 Heroes, 10/10 Paddle, Unblocked Billboard, Crowd & Cruiser!
    const p = smootherstep(2596, 2711, frame);
    camPos = [
      THREE.MathUtils.lerp(-2.2, 0.4, p),
      THREE.MathUtils.lerp(4.6, 6.2, p),
      THREE.MathUtils.lerp(18.5, 22.0, p),
    ];
    camLook = [0, 3.8, -3.2];
    camFov = THREE.MathUtils.lerp(52, 57, p);
  }

  // Apply dynamic position, target, roll, and FOV directly to PerspectiveCamera!
  const pCam = camera as THREE.PerspectiveCamera;
  pCam.position.set(...camPos);
  pCam.up.set(Math.sin(camRoll), Math.cos(camRoll), 0);
  pCam.lookAt(...camLook);
  if (Math.abs(pCam.fov - camFov) > 0.01) {
    pCam.fov = camFov;
    pCam.updateProjectionMatrix();
  }

  // Dynamic neon party lighting synced to story beat!
  const keyColor = isFreezeBeat ? "#7dd3fc" : isMidnight ? "#fef08a" : "#e2e8f0";
  const rimColor = isFreezeBeat ? "#0284c7" : isMidnight ? "#ec4899" : "#22d3ee";

  return (
    <>
      <FilmicToneSetup exposure={1.06} />
      <color attach="background" args={[isFreezeBeat ? "#07182b" : "#0b061d"]} />
      <fog attach="fog" args={[isFreezeBeat ? "#07182b" : "#12082b", 26, 62]} />

      {/* Synthwave starry night dome */}
      <mesh>
        <sphereGeometry args={[58, 32, 16]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} />
      </mesh>

      {/* Rich 3-Point Neon Boulevard Lighting */}
      <hemisphereLight args={["#93c5fd", "#3b0764", isMidnight ? 0.92 : 0.72]} />
      <directionalLight
        castShadow
        position={[12, 22, 14]}
        intensity={isMidnight ? 2.35 : 1.95}
        color={keyColor}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.00025}
        shadow-normalBias={0.022}
      />
      <directionalLight position={[-14, 12, -10]} intensity={1.45} color={rimColor} />
      <pointLight
        position={[0, 7.5, -0.5]}
        intensity={isMidnight ? 38 + beatPulse * 18 : 22}
        color={isMidnight ? "#fde047" : "#f472b6"}
        distance={26}
      />
      <pointLight position={[-10, 5.5, 1.5]} intensity={16} color="#f472b6" distance={20} />
      <pointLight position={[10, 5.5, 1.5]} intensity={16} color="#22d3ee" distance={20} />

      {/* 100% Fresh 1980s Neon Boulevard & Amphitheater */}
      {models.boulevard && <primitive object={models.boulevard} />}

      {/* Animated Cruising Retro Convertible */}
      {models.cruiser && <primitive object={models.cruiser} />}

      {/* 5 Brand-New Articulated Hero Rigs */}
      {models.eli && <primitive object={models.eli} />}
      {models.chloe && <primitive object={models.chloe} />}
      {models.arthur && <primitive object={models.arthur} />}
      {models.briggs && <primitive object={models.briggs} />}
      {models.sentinel && <primitive object={models.sentinel} />}

      {/* 6 Interactive Background Crowd Dancers */}
      {crowdDancers.map(({ parts }, idx) => (
        <primitive key={idx} object={parts.root} />
      ))}

      {/* Dropped Cane Prop (visible after Grandpa ditches it at Beat 13!) */}
      {showDroppedCane && (
        <primitive
          object={models.cane!}
          position={[5.8, 0.14, -1.6]}
          rotation={[0, 0.65, 0]}
        />
      )}

      {/* Sparking Tossed Silver Glove (Beat 10!) */}
      {showFlyingGlove && (
        <group position={[gloveX, gloveY, gloveZ]} rotation={[t * 14, t * 9, 0]}>
          <mesh>
            <boxGeometry args={[0.56, 0.56, 0.28]} />
            <meshStandardMaterial
              color="#f8fafc"
              emissive="#bae6fd"
              emissiveIntensity={1.6}
              metalness={0.95}
              roughness={0.1}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.52, 16, 12]} />
            <meshBasicMaterial
              color="#7dd3fc"
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <pointLight intensity={10} color="#e0f2fe" distance={6} />
        </group>
      )}
    </>
  );
};

export const MidnightMoonwalkNeonScene: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b061d" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ position: [-7.2, 9.6, 13.8], fov: 54, near: 0.15, far: 160 }}
      >
        <NeonSceneInner />
      </ThreeCanvas>

      {/* Subtle bottom vignette for crisp caption legibility */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to top, rgba(6,3,18,0.52) 0%, rgba(6,3,18,0) 32%, rgba(6,3,18,0) 88%, rgba(6,3,18,0.28) 100%)",
          pointerEvents: "none",
        }}
      />

      <Captions words={WORDS} bottom={390} fontSize={92} />
      <Audio src={staticFile("audio/midnight-moonwalk.wav")} />
    </AbsoluteFill>
  );
};
