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
import { WORDS } from "./midnightMoonwalkTimings";

const MODEL_MANIFEST = {
  eli: "models/midnight-moonwalk/eli.glb",
  chloe: "models/midnight-moonwalk/chloe.glb",
  arthur: "models/midnight-moonwalk/arthur.glb",
  briggs: "models/midnight-moonwalk/briggs.glb",
  sentinel: "models/midnight-moonwalk/sentinel.glb",
  square: "models/midnight-moonwalk/moonwalk_square.glb",
  cane: "models/midnight-moonwalk/dropped_cane.glb",
} as const;

type FaceKey =
  | "midnight_tired"
  | "chloe_stressed"
  | "eli_cocky"
  | "eli_dizzy"
  | "eli_panic"
  | "groove_cool"
  | "groove_cheer"
  | "arthur_tired"
  | "arthur_pro"
  | "briggs_stern"
  | "briggs_groove"
  | "sentinel_visor"
  | "sentinel_happy";

function buildMJFaces(): Record<FaceKey, THREE.CanvasTexture> {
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
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(-4, 2, 3, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawEyeBags = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, depth = 0.85) => {
    const bg = ctx.createRadialGradient(cx, cy + ry * 0.56, rx * 0.2, cx, cy + ry * 0.56, rx * 1.2);
    bg.addColorStop(0, `rgba(82, 42, 74, ${0.62 * depth})`);
    bg.addColorStop(0.6, `rgba(104, 54, 82, ${0.36 * depth})`);
    bg.addColorStop(1, "rgba(104, 54, 82, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.64, rx * 1.18, ry * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(56, 26, 46, ${0.82 * depth})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy + ry * 0.16, rx * 1.05, Math.PI * 0.16, Math.PI * 0.84, false);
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
      ctx.strokeStyle = "rgba(212, 54, 54, 0.55)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - rx + 6, cy - 5);
      ctx.lineTo(cx - rx * 0.45, cy - 2);
      ctx.moveTo(cx + rx - 6, cy + 5);
      ctx.lineTo(cx + rx * 0.45, cy + 2);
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

  const drawMustache = (ctx: CanvasRenderingContext2D, color: string, outline: string) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(256, 294);
    ctx.bezierCurveTo(222, 272, 162, 286, 154, 326);
    ctx.quadraticCurveTo(206, 332, 256, 314);
    ctx.quadraticCurveTo(306, 332, 358, 326);
    ctx.bezierCurveTo(350, 286, 290, 272, 256, 294);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const drawBlush = (ctx: CanvasRenderingContext2D, alpha = 0.2) => {
    for (const cx of [118, 394]) {
      const g = ctx.createRadialGradient(cx, 292, 4, cx, 292, 34);
      g.addColorStop(0, `rgba(228, 108, 102, ${alpha})`);
      g.addColorStop(1, "rgba(228, 108, 102, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, 292, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  return {
    midnight_tired: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.14);
      drawEyeBags(ctx, 176, 224, 42, 48, 0.9);
      drawEyeBags(ctx, 336, 224, 42, 48, 0.9);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(176, 170, 40, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(336, 170, 40, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      drawWhiteEye(ctx, 176, 224, 40, 46, 15, true);
      drawWhiteEye(ctx, 336, 224, 40, 46, 15, true);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(214, 346);
      ctx.quadraticCurveTo(256, 338, 298, 346);
      ctx.stroke();
    }),

    chloe_stressed: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.2);
      drawEyeBags(ctx, 174, 224, 44, 50, 1.0);
      drawEyeBags(ctx, 338, 224, 44, 50, 1.0);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(126, 166);
      ctx.quadraticCurveTo(174, 154, 212, 128);
      ctx.moveTo(386, 166);
      ctx.quadraticCurveTo(338, 154, 300, 128);
      ctx.stroke();
      drawWhiteEye(ctx, 174, 224, 44, 50, 13, true);
      drawWhiteEye(ctx, 338, 224, 44, 50, 13, true);
      drawSweat(ctx, 98, 166, 1.0);
      drawSweat(ctx, 412, 182, 0.85);
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.roundRect(194, 322, 124, 58, 24);
      ctx.fill();
      ctx.stroke();
    }),

    eli_cocky: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.16);
      drawEyeBags(ctx, 178, 224, 38, 42, 0.55);
      drawEyeBags(ctx, 334, 224, 38, 42, 0.55);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(136, 158);
      ctx.lineTo(214, 170);
      ctx.moveTo(298, 166);
      ctx.quadraticCurveTo(338, 138, 380, 160);
      ctx.stroke();
      ctx.fillStyle = "#121016";
      ctx.beginPath();
      ctx.ellipse(180, 226, 26, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(332, 226, 26, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(172, 214, 8, 0, Math.PI * 2);
      ctx.arc(324, 214, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(206, 344);
      ctx.quadraticCurveTo(266, 368, 318, 316);
      ctx.stroke();
    }),

    eli_dizzy: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.35);
      ctx.strokeStyle = "#141118";
      ctx.lineWidth = 15;
      // Hilarious X / spiral tripped eyes!
      for (const cx of [176, 336]) {
        ctx.beginPath();
        ctx.moveTo(cx - 32, 198);
        ctx.lineTo(cx + 32, 256);
        ctx.moveTo(cx + 32, 198);
        ctx.lineTo(cx - 32, 256);
        ctx.stroke();
      }
      drawSweat(ctx, 410, 162, 1.0);
      // Wobbly embarrassed wave mouth
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(192, 348);
      ctx.quadraticCurveTo(224, 326, 256, 348);
      ctx.quadraticCurveTo(288, 370, 320, 348);
      ctx.stroke();
    }),

    eli_panic: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 172, 222, 48, 56, 1.0);
      drawEyeBags(ctx, 340, 222, 48, 56, 1.0);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(124, 152);
      ctx.quadraticCurveTo(174, 118, 214, 136);
      ctx.moveTo(388, 152);
      ctx.quadraticCurveTo(338, 118, 298, 136);
      ctx.stroke();
      drawWhiteEye(ctx, 172, 222, 48, 56, 9, true);
      drawWhiteEye(ctx, 340, 222, 48, 56, 9, true);
      drawSweat(ctx, 96, 164, 1.1);
      drawSweat(ctx, 416, 170, 1.05);
      drawSweat(ctx, 404, 232, 0.78);
      ctx.fillStyle = "#1b0e18";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.ellipse(256, 358, 44, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbfaf6";
      ctx.beginPath();
      ctx.roundRect(228, 312, 56, 16, 6);
      ctx.fill();
    }),

    groove_cool: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.18);
      // Focused confident MJ groove brows + sleek half-lidded smooth eyes
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(132, 168);
      ctx.lineTo(214, 186);
      ctx.moveTo(380, 168);
      ctx.lineTo(298, 186);
      ctx.stroke();
      ctx.fillStyle = "#121016";
      ctx.beginPath();
      ctx.ellipse(180, 230, 28, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(332, 230, 28, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(172, 220, 9, 0, Math.PI * 2);
      ctx.arc(324, 220, 9, 0, Math.PI * 2);
      ctx.fill();
      // Confident gleaming grin
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(192, 320);
      ctx.quadraticCurveTo(256, 310, 320, 320);
      ctx.bezierCurveTo(318, 392, 194, 392, 192, 320);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    groove_cheer: createCustomFaceTexture((ctx) => {
      drawBlush(ctx, 0.28);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 22;
      // Happy joyful arc eyes!
      ctx.beginPath();
      ctx.arc(174, 236, 40, Math.PI * 1.14, Math.PI * 1.86, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(338, 236, 40, Math.PI * 1.14, Math.PI * 1.86, false);
      ctx.stroke();
      ctx.fillStyle = "#fbfaf6";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(186, 314);
      ctx.quadraticCurveTo(256, 304, 326, 314);
      ctx.bezierCurveTo(324, 404, 188, 404, 186, 314);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    arthur_tired: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 176, 220, 42, 46, 0.9);
      drawEyeBags(ctx, 336, 220, 42, 46, 0.9);
      // Bushy white eyebrows
      ctx.strokeStyle = "#e6e8f0";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(132, 166);
      ctx.quadraticCurveTo(176, 148, 214, 164);
      ctx.moveTo(380, 166);
      ctx.quadraticCurveTo(336, 148, 298, 164);
      ctx.stroke();
      drawWhiteEye(ctx, 176, 220, 38, 42, 15, false);
      drawWhiteEye(ctx, 336, 220, 38, 42, 15, false);
      // Gold round spectacles!
      ctx.strokeStyle = "#b8892c";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(176, 220, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(336, 220, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(226, 220);
      ctx.lineTo(286, 220);
      ctx.stroke();
      drawMustache(ctx, "#eaecf4", "#7a7d8a");
    }),

    arthur_pro: createCustomFaceTexture((ctx) => {
      // Bushy white determined eyebrows + sleek dark sunglasses for the 45-deg Smooth Criminal lean!!
      ctx.strokeStyle = "#eaecf4";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(130, 158);
      ctx.lineTo(216, 176);
      ctx.moveTo(382, 158);
      ctx.lineTo(296, 176);
      ctx.stroke();
      // Iconic gold-rimmed cool sunglasses!
      ctx.fillStyle = "#11131a";
      ctx.strokeStyle = "#e0b43c";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(118, 186, 118, 72, 24);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(276, 186, 118, 72, 24);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(236, 212);
      ctx.lineTo(276, 212);
      ctx.stroke();
      // Lens diagonal reflection shine
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(142, 242);
      ctx.lineTo(176, 200);
      ctx.moveTo(300, 242);
      ctx.lineTo(334, 200);
      ctx.stroke();

      drawMustache(ctx, "#f0f2f8", "#6f7484");
      // Triumphant grin underneath mustache
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(256, 336, 46, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    briggs_stern: createCustomFaceTexture((ctx) => {
      drawEyeBags(ctx, 178, 224, 38, 42, 0.72);
      drawEyeBags(ctx, 334, 224, 38, 42, 0.72);
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(132, 162);
      ctx.lineTo(214, 188);
      ctx.moveTo(380, 162);
      ctx.lineTo(298, 188);
      ctx.stroke();
      ctx.fillStyle = "#121016";
      ctx.beginPath();
      ctx.ellipse(180, 228, 25, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(332, 228, 25, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      drawMustache(ctx, "#1b2030", "#0b0d14");
    }),

    briggs_groove: createCustomFaceTexture((ctx) => {
      // Officer Briggs breaking into pure MJ joy!
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(178, 176, 38, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(334, 176, 38, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = "#121016";
      ctx.beginPath();
      ctx.ellipse(180, 228, 26, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(332, 228, 26, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(172, 218, 9, 0, Math.PI * 2);
      ctx.arc(324, 218, 9, 0, Math.PI * 2);
      ctx.fill();
      drawMustache(ctx, "#1b2030", "#0b0d14");
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = "#121016";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(256, 336, 46, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    sentinel_visor: createCustomFaceTexture((ctx) => {
      ctx.save();
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 32;
      // Sleek glowing cyan-to-magenta futuristic disco visor!
      const vg = ctx.createLinearGradient(104, 210, 408, 240);
      vg.addColorStop(0, "#22d3ee");
      vg.addColorStop(0.5, "#e879f9");
      vg.addColorStop(1, "#22d3ee");
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.roundRect(104, 184, 304, 78, 32);
      ctx.fill();
      // White scanline bar
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(132, 216, 248, 14);
      // Stern glowing judge line mouth
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(206, 338);
      ctx.lineTo(306, 338);
      ctx.stroke();
      ctx.restore();
    }),

    sentinel_happy: createCustomFaceTexture((ctx) => {
      ctx.save();
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 34;
      const vg = ctx.createLinearGradient(104, 210, 408, 240);
      vg.addColorStop(0, "#fde047");
      vg.addColorStop(0.5, "#f472b6");
      vg.addColorStop(1, "#38bdf8");
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.roundRect(104, 184, 304, 78, 32);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 54px 'Arial Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★ 10 ★", 256, 224);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(256, 308, 56, Math.PI * 0.16, Math.PI * 0.84, false);
      ctx.stroke();
      ctx.restore();
    }),
  };
}

function makeCanvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

function buildSignTextures() {
  const ruleSign = makeCanvasTex(1024, 640, (ctx) => {
    ctx.fillStyle = "#f2e6ca";
    ctx.fillRect(0, 0, 1024, 640);
    ctx.strokeStyle = "#6d28d9";
    ctx.lineWidth = 26;
    ctx.strokeRect(26, 26, 972, 588);
    ctx.strokeStyle = "#1e1b2e";
    ctx.lineWidth = 6;
    ctx.strokeRect(50, 50, 924, 540);

    // Drawn MJ Fedora silhouette icon at top!
    ctx.save();
    ctx.translate(512, 165);
    ctx.fillStyle = "#181524";
    ctx.beginPath();
    ctx.ellipse(0, 34, 140, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-78, 32);
    ctx.lineTo(-56, -54);
    ctx.quadraticCurveTo(0, -34, 56, -54);
    ctx.lineTo(78, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-72, 8, 144, 18);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#6d28d9";
    ctx.font = "900 84px 'Arial Black', 'Segoe UI', sans-serif";
    ctx.fillText("MOONWALK AT 12 AM!", 512, 345);
    ctx.fillStyle = "#181524";
    ctx.font = "800 50px 'Segoe UI', sans-serif";
    ctx.fillText("MIDNIGHT LAW #1", 512, 445);
    ctx.fillStyle = "#b91c1c";
    ctx.font = "800 40px 'Segoe UI', sans-serif";
    ctx.fillText("NO STIFF FEET ALLOWED", 512, 520);
  });

  const clockFace = makeCanvasTex(1024, 1024, (ctx) => {
    const cx = 512, cy = 512;
    const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 500);
    g.addColorStop(0, "#fffdf5");
    g.addColorStop(0.84, "#f4e7c6");
    g.addColorStop(1, "#cfb782");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = "#2b1e14";
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(cx, cy, 466, 0, Math.PI * 2);
    ctx.stroke();

    const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = i === 0 ? "#b91c1c" : "#1c1512";
      ctx.font = i === 0 ? "900 84px Georgia, serif" : "900 66px Georgia, serif";
      ctx.fillText(romans[i], cx + Math.cos(a) * 355, cy + Math.sin(a) * 355);
    }
  });

  const scorePaddle = makeCanvasTex(1024, 680, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 1024, 680);
    g.addColorStop(0, "#fef08a");
    g.addColorStop(1, "#f59e0b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 680);
    ctx.strokeStyle = "#4c1d95";
    ctx.lineWidth = 28;
    ctx.strokeRect(24, 24, 976, 632);
    ctx.textAlign = "center";
    ctx.fillStyle = "#4c1d95";
    ctx.font = "900 260px 'Arial Black', sans-serif";
    ctx.fillText("10 / 10", 512, 415);
    ctx.fillStyle = "#9d174d";
    ctx.font = "900 68px 'Segoe UI', sans-serif";
    ctx.fillText("★ SMOOTH CRIMINAL ★", 512, 575);
  });

  const shopL = makeCanvasTex(1024, 280, (ctx) => {
    ctx.fillStyle = "#1e1633";
    ctx.fillRect(0, 0, 1024, 280);
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 18;
    ctx.strokeRect(16, 16, 992, 248);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 72px 'Arial Black', sans-serif";
    ctx.fillText("HEE-HEE ACADEMY", 512, 130);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 44px 'Segoe UI', sans-serif";
    ctx.fillText("FREE MOONWALK LESSONS", 512, 215);
  });

  const shopR = makeCanvasTex(1024, 280, (ctx) => {
    ctx.fillStyle = "#1b1e34";
    ctx.fillRect(0, 0, 1024, 280);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 18;
    ctx.strokeRect(16, 16, 992, 248);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 68px 'Arial Black', sans-serif";
    ctx.fillText("GLOVES & LOAFERS", 512, 130);
    ctx.fillStyle = "#facc15";
    ctx.font = "800 44px 'Segoe UI', sans-serif";
    ctx.fillText("OPEN UNTIL 11:59 PM!", 512, 215);
  });

  return { ruleSign, clockFace, scorePaddle, shopL, shopR };
}

function makeSoftOrb(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, inner);
  g.addColorStop(0.45, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function setFace(rig: THREE.Object3D | undefined, tex: THREE.CanvasTexture, emissive = false) {
  if (!rig) return;
  const decal = rig.getObjectByName("FaceDecal") as THREE.Mesh | undefined;
  if (!decal) return;
  let mat = decal.material as THREE.MeshStandardMaterial;
  if (!mat || !(mat instanceof THREE.MeshStandardMaterial) || !mat.userData.__faceReady) {
    mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.04,
      roughness: emissive ? 0.2 : 0.46,
      metalness: 0.0,
      emissive: emissive ? new THREE.Color("#ffffff") : new THREE.Color("#000000"),
      emissiveMap: emissive ? tex : null,
      emissiveIntensity: emissive ? 2.1 : 0.0,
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

interface DancerRig {
  root: THREE.Group;
  torso?: THREE.Object3D;
  head?: THREE.Object3D;
  fedora?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  silverGlove?: THREE.Object3D;
  boombox?: THREE.Object3D;
  cane?: THREE.Object3D;
  scorePaddle?: THREE.Object3D;
}

function extractDancer(g?: THREE.Group): DancerRig | undefined {
  if (!g) return undefined;
  return {
    root: g,
    torso: g.getObjectByName("Torso"),
    head: g.getObjectByName("Head"),
    fedora: g.getObjectByName("Fedora"),
    leftArm: g.getObjectByName("LeftArm"),
    rightArm: g.getObjectByName("RightArm"),
    leftLeg: g.getObjectByName("LeftLeg"),
    rightLeg: g.getObjectByName("RightLeg"),
    silverGlove: g.getObjectByName("SilverGlove"),
    boombox: g.getObjectByName("Boombox"),
    cane: g.getObjectByName("WalkingCane"),
    scorePaddle: g.getObjectByName("ScorePaddle"),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Starry midnight sky, full moon, disco sparkles, and flying glove/confetti FX! */
const DiscoAtmosphere: React.FC<{ frame: number }> = ({ frame }) => {
  const goldOrb = useMemo(() => makeSoftOrb("rgba(255,235,140,0.95)", "rgba(250,180,50,0.35)"), []);
  const cyanOrb = useMemo(() => makeSoftOrb("rgba(150,245,255,0.95)", "rgba(34,211,238,0.35)"), []);
  const pinkOrb = useMemo(() => makeSoftOrb("rgba(255,165,245,0.95)", "rgba(232,121,249,0.35)"), []);
  const starOrb = useMemo(() => makeSoftOrb("rgba(255,252,240,0.95)", "rgba(190,210,255,0.22)"), []);

  const t = frame / 30;
  const isMidnight = frame >= 1750 || (frame >= 373 && frame < 729);
  const discoSpinning = frame >= 1410;
  const celebration = frame >= 2480;

  const stars = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        x: ((i * 67) % 100) / 100 * 36 - 18,
        y: 13.5 + ((i * 43) % 100) / 100 * 11,
        z: -26 - (i % 5) * 2.5,
        size: 0.24 + (i % 4) * 0.11,
        phase: i * 1.4,
      })),
    []
  );

  const sparkles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        ang: (i / 28) * Math.PI * 2,
        rad: 1.8 + (i % 5) * 1.2,
        yBase: 1.4 + (i % 6) * 1.15,
        speed: 0.55 + (i % 4) * 0.22,
        colorIdx: i % 3,
        size: 0.18 + (i % 3) * 0.08,
      })),
    []
  );

  // Beat 10 (1165..1210): Sparkling silver glove tossed through the air from Chloe (+2.35, 3.2, 1.0) -> Eli (-2.3, 3.0, 2.6)!
  const gloveToss = frame >= 1165 && frame <= 1212;
  const tossP = smootherstep(1165, 1210, frame);

  // Spotlight cone target X/Z
  const spotVisible = (frame >= 485 && frame < 835) || (frame >= 1755 && frame < 2680);
  let spotTargetX = Math.sin(t * 1.8) * 3.4;
  let spotTargetZ = -1.5;
  let spotColor = "#e879f9";
  if (frame >= 2110 && frame < 2367) {
    // Locked tightly onto panicked Eli!
    spotTargetX = -2.3;
    spotTargetZ = 2.6;
    spotColor = "#f43f5e";
  } else if (frame >= 2367) {
    // Tracks Eli's legendary moonwalk & turns blazing celebration GOLD!
    const mw = smootherstep(2385, 2490, frame);
    spotTargetX = lerp(-2.3, -0.35, mw);
    spotTargetZ = lerp(2.8, -1.8, mw);
    spotColor = "#facc15";
  }

  return (
    <group>
      {/* Full midnight moon above the Clock Tower */}
      <mesh position={[5.6, 17.5, -28]}>
        <sphereGeometry args={[2.2, 28, 28]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      <sprite position={[5.6, 17.5, -27.8]} scale={[9.2, 9.2, 1]}>
        <spriteMaterial map={goldOrb} transparent opacity={0.36} depthWrite={false} />
      </sprite>

      {stars.map((s, idx) => (
        <sprite key={`st_${idx}`} position={[s.x, s.y, s.z]} scale={[s.size, s.size, 1]}>
          <spriteMaterial
            map={starOrb}
            transparent
            opacity={0.48 + 0.44 * Math.sin(t * 2.1 + s.phase)}
            depthWrite={false}
          />
        </sprite>
      ))}

      {/* Swirling Disco Sparkle Motes when disco ball spins or Sentinel rises */}
      {(isMidnight || discoSpinning) &&
        sparkles.map((m, idx) => {
          const a = m.ang + t * m.speed;
          const tex = m.colorIdx === 0 ? goldOrb : m.colorIdx === 1 ? cyanOrb : pinkOrb;
          const boost = celebration ? 1.5 : 1.0;
          return (
            <sprite
              key={`sp_${idx}`}
              position={[Math.cos(a) * m.rad, m.yBase + Math.sin(t * 2.4 + idx) * 0.4, -1.2 + Math.sin(a) * m.rad]}
              scale={[m.size * boost, m.size * boost, 1]}
            >
              <spriteMaterial map={tex} transparent opacity={celebration ? 0.88 : 0.65} depthWrite={false} />
            </sprite>
          );
        })}

      {/* Volumetric Translucent Neon Spotlight Cone shining down onto the dance floor! */}
      {spotVisible && (
        <group position={[spotTargetX, 0, spotTargetZ]}>
          <mesh position={[0, 5.2, 0]}>
            <cylinderGeometry args={[0.45, 2.35, 10.4, 28, 1, true]} />
            <meshBasicMaterial
              color={spotColor}
              transparent
              opacity={frame >= 2110 && frame < 2367 ? 0.24 : 0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <circleGeometry args={[2.25, 32]} />
            <meshBasicMaterial color={spotColor} transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Tossed Sparkling Silver Glove flying in an arc from Chloe -> Eli in Beat 10! */}
      {gloveToss && (
        <group
          position={[
            lerp(2.1, -1.6, tossP),
            lerp(3.2, 3.0, tossP) + Math.sin(tossP * Math.PI) * 2.2,
            lerp(1.1, 2.5, tossP),
          ]}
          rotation={[tossP * 8, tossP * 10, 0]}
        >
          <mesh>
            <boxGeometry args={[0.46, 0.55, 0.36]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.92} roughness={0.14} emissive="#94a3b8" emissiveIntensity={0.6} />
          </mesh>
          <sprite scale={[1.3, 1.3, 1]}>
            <spriteMaterial map={cyanOrb} transparent opacity={0.7} depthWrite={false} />
          </sprite>
        </group>
      )}
    </group>
  );
};

const MoonwalkStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const models = useGlbMap(MODEL_MANIFEST);

  const faces = useMemo(() => buildMJFaces(), []);
  const signs = useMemo(() => buildSignTextures(), []);

  const pbr = useMemo(
    () => ({
      skinEli: makeWarmSkinTexture("#f2c9a0"),
      skinChloe: makeWarmSkinTexture("#f6d2ae"),
      skinArthur: makeWarmSkinTexture("#f0cab0"),
      skinBriggs: makeWarmSkinTexture("#e6bc92"),
      eliJacket: makeFabricPack("#c4232a", 2.0, 11),
      chloeBlazer: makeFabricPack("#1c1a26", 3.0, 22),
      arthurVest: makePlaidTweedPack("#745236", "rgba(38,20,10,0.44)", "rgba(232,178,94,0.62)", 1.5),
      arthurShirt: makeFabricPack("#eeeae0", 2.4, 31),
      briggsUni: makeFabricPack("#253963", 2.2, 44),
      darkPants: makeFabricPack("#1d1e26", 2.0, 55),
      cobble: makeStoneBrickPack("#221e2c", [96, 88, 108], 14, 10, 7.0, 404),
      towerStone: makeStoneBrickPack("#1c1a26", [86, 82, 100], 10, 6, 3.2, 505),
      wood: makeWoodPlanksPack("#5c3a22", "rgba(28,12,4,0.22)", "rgba(18,8,2,0.48)", true, 2, 2, 6, 21),
      plasterA: makeFabricPack("#dcc6a6", 3.0, 12),
      plasterB: makeFabricPack("#9bb2c4", 3.0, 18),
      plasterC: makeFabricPack("#d8aa8a", 3.0, 24),
      plasterD: makeFabricPack("#a6bba8", 3.0, 30),
    }),
    []
  );

  // Extract animated square handles via useMemo so they are 100% ready on the very first render pass!
  const squareHandles = useMemo(() => {
    if (!models.square) {
      return {
        tiles: [] as Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; wx: number; wz: number }>,
        lamps: [] as THREE.MeshStandardMaterial[],
        clockHour: undefined as THREE.Object3D | undefined,
        clockMin: undefined as THREE.Object3D | undefined,
        discoBall: undefined as THREE.Object3D | undefined,
      };
    }
    const tiles: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; wx: number; wz: number }> = [];
    const lamps: THREE.MeshStandardMaterial[] = [];
    let clockHour: THREE.Object3D | undefined;
    let clockMin: THREE.Object3D | undefined;
    let discoBall: THREE.Object3D | undefined;

    models.square.traverse((c) => {
      if (c.name === "ClockHourHand") clockHour = c;
      if (c.name === "ClockMinuteHand") clockMin = c;
      if (c.name === "DiscoBallPivot") discoBall = c;

      if (!(c as THREE.Mesh).isMesh) return;
      const m = c as THREE.Mesh;
      m.castShadow = m.name !== "CobblePlaza" && !m.name.startsWith("DanceTile_");
      m.receiveShadow = true;

      if (m.name === "CobblePlaza") {
        m.material = new THREE.MeshStandardMaterial({
          map: pbr.cobble.map,
          bumpMap: pbr.cobble.bumpMap,
          bumpScale: 0.055,
          roughness: 0.85,
        });
      } else if (m.name.startsWith("DanceTile_")) {
        const parts = m.name.split("_");
        const gx = Number(parts[1]);
        const gy = Number(parts[2]);
        const wx = (gx - 2.5) * 1.5;
        const wz = -((gy - 2.5) * 1.5);
        const checker = (gx + gy) % 2 === 0;
        const tm = new THREE.MeshStandardMaterial({
          color: checker ? "#2a2540" : "#1c1830",
          emissive: new THREE.Color("#000000"),
          emissiveIntensity: 0.0,
          roughness: 0.28,
          metalness: 0.18,
        });
        m.material = tm;
        tiles.push({ mesh: m, mat: tm, wx, wz });
      } else if (m.name.startsWith("Tower") && m.name !== "TowerClockFace" && m.name !== "TowerSpire") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.towerStone.map, bumpMap: pbr.towerStone.bumpMap, bumpScale: 0.045, roughness: 0.84 });
      } else if (m.name.startsWith("Sidewalk") || m.name.startsWith("ArchBlock")) {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.towerStone.map, bumpMap: pbr.towerStone.bumpMap, bumpScale: 0.04, roughness: 0.82 });
      } else if (m.name === "RuleSignFace") {
        m.material = new THREE.MeshStandardMaterial({ map: signs.ruleSign, roughness: 0.5 });
      } else if (m.name === "TowerClockFace") {
        m.material = new THREE.MeshStandardMaterial({
          map: signs.clockFace,
          emissive: new THREE.Color("#fff3c4"),
          emissiveMap: signs.clockFace,
          emissiveIntensity: 0.52,
          roughness: 0.35,
        });
      } else if (m.name === "ShopSign_L") {
        m.material = new THREE.MeshStandardMaterial({ map: signs.shopL, emissive: new THREE.Color("#ffffff"), emissiveMap: signs.shopL, emissiveIntensity: 0.35, roughness: 0.42 });
      } else if (m.name === "ShopSign_R") {
        m.material = new THREE.MeshStandardMaterial({ map: signs.shopR, emissive: new THREE.Color("#ffffff"), emissiveMap: signs.shopR, emissiveIntensity: 0.35, roughness: 0.42 });
      } else if (m.name.includes("_Door") || m.name.includes("_Post_") || m.name.includes("_MidBeam") || m.name.startsWith("SignPost") || m.name === "SignFrame" || m.name === "CrateBox" || (m.name.startsWith("Bench") && !m.name.startsWith("BenchLeg"))) {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.wood.map, bumpMap: pbr.wood.bumpMap, bumpScale: 0.035, roughness: 0.78 });
      } else if (m.name === "Cottage_L1_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterA.map, bumpMap: pbr.plasterA.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_L2_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterD.map, bumpMap: pbr.plasterD.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_R1_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterC.map, bumpMap: pbr.plasterC.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "Cottage_R2_Body") {
        m.material = new THREE.MeshStandardMaterial({ map: pbr.plasterB.map, bumpMap: pbr.plasterB.bumpMap, bumpScale: 0.02, roughness: 0.86 });
      } else if (m.name === "DiscoBallMesh") {
        m.material = new THREE.MeshStandardMaterial({
          color: "#f1f5f9",
          emissive: new THREE.Color("#7c6ea8"),
          emissiveIntensity: 0.55,
          roughness: 0.14,
          metalness: 0.85,
          flatShading: true,
        });
      } else if (m.name.startsWith("LampGlow_") || m.name.startsWith("StringLantern_")) {
        const lm = new THREE.MeshStandardMaterial({ color: "#ffe8a6", emissive: new THREE.Color("#ffb84d"), emissiveIntensity: 2.0, roughness: 0.2 });
        m.material = lm;
        lamps.push(lm);
      }
    });
    return { tiles, lamps, clockHour, clockMin, discoBall };
  }, [models.square, pbr, signs]);

  const appliedRef = useRef(false);

  useEffect(() => {
    if (!models.eli || !models.chloe || !models.arthur || !models.briggs || !models.sentinel) {
      return;
    }
    if (appliedRef.current) return;
    appliedRef.current = true;

    const enableShadows = (obj: THREE.Object3D) => {
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
    };

    const styleDancer = (
      rig: THREE.Group,
      skinTex: THREE.CanvasTexture,
      torsoPack: ReturnType<typeof makeFabricPack>,
      sleevePack: ReturnType<typeof makeFabricPack>
    ) => {
      enableShadows(rig);
      rig.traverse((c) => {
        if (!(c as THREE.Mesh).isMesh) return;
        const m = c as THREE.Mesh;
        const n = m.name;
        if (n === "HeadMesh" || n === "Neck" || n.endsWith("_Hand")) {
          m.material = new THREE.MeshPhysicalMaterial({
            map: skinTex,
            roughness: 0.48,
            metalness: 0.0,
            sheen: 0.14,
            sheenColor: new THREE.Color("#ffe0c2"),
          });
        } else if (n === "Torso_Mesh") {
          m.material = new THREE.MeshStandardMaterial({
            map: torsoPack.map,
            bumpMap: torsoPack.bumpMap,
            bumpScale: 0.032,
            roughness: 0.78,
          });
        } else if (n.endsWith("_Sleeve")) {
          m.material = new THREE.MeshStandardMaterial({
            map: sleevePack.map,
            bumpMap: sleevePack.bumpMap,
            bumpScale: 0.03,
            roughness: 0.78,
          });
        } else if (n.endsWith("_Mesh") && n.includes("Leg")) {
          m.material = new THREE.MeshStandardMaterial({
            map: pbr.darkPants.map,
            bumpMap: pbr.darkPants.bumpMap,
            bumpScale: 0.024,
            roughness: 0.76,
          });
        } else if (n === "SilverGlove") {
          m.material = new THREE.MeshStandardMaterial({
            color: "#f8fafc",
            roughness: 0.16,
            metalness: 0.92,
            emissive: new THREE.Color("#94a3b8"),
            emissiveIntensity: 0.35,
          });
        } else if (n.startsWith("Hair_")) {
          const orig = m.material as THREE.MeshStandardMaterial;
          orig.roughness = 0.77;
          orig.metalness = 0.0;
        }
      });
    };

    styleDancer(models.eli, pbr.skinEli, pbr.eliJacket, pbr.eliJacket);
    styleDancer(models.chloe, pbr.skinChloe, pbr.chloeBlazer, pbr.chloeBlazer);
    styleDancer(models.arthur, pbr.skinArthur, pbr.arthurVest, pbr.arthurShirt);
    styleDancer(models.briggs, pbr.skinBriggs, pbr.briggsUni, pbr.briggsUni);

    enableShadows(models.sentinel);
    models.sentinel.traverse((c) => {
      if (!(c as THREE.Mesh).isMesh) return;
      const m = c as THREE.Mesh;
      if (m.name === "ScorePaddleFace") {
        m.material = new THREE.MeshStandardMaterial({
          map: signs.scorePaddle,
          emissive: new THREE.Color("#fef08a"),
          emissiveMap: signs.scorePaddle,
          emissiveIntensity: 0.45,
          roughness: 0.35,
        });
      }
    });

    if (models.cane) enableShadows(models.cane);
  }, [models, pbr, signs]);

  const eli = useMemo(() => extractDancer(models.eli), [models.eli]);
  const chloe = useMemo(() => extractDancer(models.chloe), [models.chloe]);
  const arthur = useMemo(() => extractDancer(models.arthur), [models.arthur]);
  const briggs = useMemo(() => extractDancer(models.briggs), [models.briggs]);
  const sentinel = useMemo(() => extractDancer(models.sentinel), [models.sentinel]);

  // === CHOREOGRAPHY TIMING & ICONIC MJ DANCE PHYSICS ===
  const t = frame / 30;
  const groove = t * 7.8; // Crisp 112-120 BPM MJ funk beat!
  const midnightHit = frame >= 1750;
  const discoMode = frame >= 1400;

  // 1. Animate Clock Tower Hands: 11:55 -> 11:59 -> straight-up 12:00 AM at frame 1750!
  if (squareHandles.clockHour && squareHandles.clockMin) {
    let minutesBefore12 = 5.0;
    if (frame < 1396) {
      minutesBefore12 = lerp(5.0, 1.0, smootherstep(240, 1396, frame));
    } else if (frame < 1750) {
      minutesBefore12 = lerp(1.0, 0.0, smootherstep(1396, 1750, frame));
    } else {
      minutesBefore12 = 0.0;
    }
    squareHandles.clockMin.rotation.z = (minutesBefore12 / 60) * Math.PI * 2;
    squareHandles.clockHour.rotation.z = ((minutesBefore12 / 60) / 12) * Math.PI * 2;
  }

  // 2. Animate Giant Overhead Disco Ball dropping at 11:59 PM (Beat 12) & spinning — stays hidden above frame before 11:59 so Clock Tower is 100% clear!
  if (squareHandles.discoBall) {
    squareHandles.discoBall.visible = frame >= 1390;
    const drop = smootherstep(1396, 1485, frame);
    squareHandles.discoBall.position.set(0, lerp(18.5, 7.25, drop), -3.8);
    squareHandles.discoBall.rotation.y = discoMode ? t * 1.45 : 0;
  }

  // Shift streetlamps warmer-to-disco vibrant magenta/gold pulse at midnight!
  const discoPulse = midnightHit ? 0.5 + 0.5 * Math.sin(groove) : 0;
  for (const lm of squareHandles.lamps) {
    if (midnightHit) {
      lm.emissive.setRGB(lerp(1.0, 0.96, discoPulse), lerp(0.75, 0.35, discoPulse), lerp(0.32, 0.95, discoPulse));
      lm.emissiveIntensity = 2.2;
    } else {
      lm.emissive.setRGB(1.0, 0.72, 0.32);
      lm.emissiveIntensity = 2.0;
    }
  }

  // Track active dancers' foot XZ positions to light up Billie Jean gold floor tiles!
  const activeDancerFeet: Array<[number, number, boolean]> = [];

  // --- 1. ELI (PROTAGONIST) ---
  let eliPos: [number, number, number] = [-2.3, 0, 2.6];
  if (eli) {
    // Toggle glove & fedora when Chloe tosses him gear at Beat 10 (frame 1205)!
    const hasGear = frame >= 1205;
    if (eli.silverGlove) eli.silverGlove.visible = hasGear;
    if (eli.fedora) eli.fedora.visible = hasGear;

    let eliFace: FaceKey = "midnight_tired";
    if (frame >= 841 && frame < 1030) eliFace = "eli_cocky";
    else if (frame >= 1278 && frame < 1396) eliFace = "eli_dizzy";
    else if (frame >= 2110 && frame < 2378) eliFace = "eli_panic";
    else if (frame >= 2378 && frame < 2520) eliFace = "groove_cool";
    else if (frame >= 2520) eliFace = "groove_cheer";
    setFace(eli.root, faces[eliFace]);

    // Beat 11 (1269-1396): Practice slide & hilarious trip!
    const tripIn = smootherstep(1292, 1322, frame) * (1 - smootherstep(1370, 1395, frame));
    // Beat 20 (2367-2493): THE LEGENDARY MOONWALK GLIDE!
    const moonwalkP = smootherstep(2376, 2492, frame);
    const isMoonwalking = frame >= 2376 && frame < 2495;
    // Beat 21 (2493-2596): 720-degree MJ Spin + Toe-Stand + Fedora Tip!
    const spinP = smootherstep(2495, 2545, frame);
    const toeStand = smootherstep(2542, 2562, frame);
    // Beat 18-19 (2110-2367): Frozen trembling panic under spotlight!
    const panicShiver = frame >= 2120 && frame < 2368 ? Math.sin(t * 42) * 0.032 : 0;

    if (frame >= 2376) {
      eliPos = [lerp(-2.3, -0.35, moonwalkP), toeStand * 0.24, lerp(2.6, -1.8, moonwalkP)];
    } else {
      eliPos = [-2.3 + tripIn * 0.55, -tripIn * 0.65, 2.6 + tripIn * 0.45];
    }
    eli.root.position.set(eliPos[0], eliPos[1], eliPos[2]);

    const rotY = isMoonwalking
      ? 0.68
      : frame >= 2495
        ? lerp(0.68, 0.08, smootherstep(2495, 2550, frame)) + spinP * Math.PI * 4
        : 0.22;
    eli.root.rotation.set(tripIn * 0.72, rotY, tripIn * 0.28 + panicShiver * 0.5);

    if (eli.torso) {
      eli.torso.position.y = 1.88 + (isMoonwalking ? Math.abs(Math.sin(groove * 1.1)) * 0.07 : Math.sin(t * 2.5) * 0.025);
      eli.torso.rotation.set(isMoonwalking ? 0.08 : 0, 0, isMoonwalking ? Math.sin(groove) * 0.08 : 0);
    }
    if (eli.head) {
      eli.head.rotation.set(
        toeStand * 0.16 + tripIn * 0.35,
        panicShiver * 1.8 + (isMoonwalking ? -0.32 : 0),
        panicShiver
      );
    }
    if (eli.fedora) {
      // Tips his black fedora low on Beat 21!
      eli.fedora.rotation.set(-0.14 + toeStand * 0.38, 0.08, 0);
    }
    if (eli.leftLeg && eli.rightLeg) {
      if (isMoonwalking) {
        // Silky MJ Moonwalk alternating sliding heel-pop leg cadence!
        const cyc = Math.sin(groove * 1.25);
        eli.leftLeg.rotation.set(cyc * 0.52, 0, 0);
        eli.rightLeg.rotation.set(-cyc * 0.52, 0, 0);
      } else if (tripIn > 0.02) {
        eli.leftLeg.rotation.set(-0.85 * tripIn, 0, -0.18 * tripIn);
        eli.rightLeg.rotation.set(0.65 * tripIn, 0, 0.22 * tripIn);
      } else if (toeStand > 0.02) {
        eli.leftLeg.rotation.set(0.10 * toeStand, 0, -0.05);
        eli.rightLeg.rotation.set(-0.10 * toeStand, 0, 0.05);
      } else {
        eli.leftLeg.rotation.set(0, 0, 0);
        eli.rightLeg.rotation.set(0, 0, 0);
      }
    }
    if (eli.rightArm && eli.leftArm) {
      if (toeStand > 0.02) {
        // Iconic MJ pose: silver-gloved right hand reaches up to tip fedora brim, left arm extended!
        eli.rightArm.rotation.set(-2.25 * toeStand, -0.35 * toeStand, -0.25 * toeStand);
        eli.leftArm.rotation.set(-0.45 * toeStand, 0, -0.82 * toeStand);
      } else if (isMoonwalking) {
        eli.rightArm.rotation.set(-0.55 + Math.sin(groove * 1.25) * 0.35, 0, 0.26);
        eli.leftArm.rotation.set(-0.55 - Math.sin(groove * 1.25) * 0.35, 0, -0.26);
      } else if (tripIn > 0.02) {
        eli.rightArm.rotation.set(-1.6 * tripIn, 0, 0.75 * tripIn);
        eli.leftArm.rotation.set(-1.4 * tripIn, 0, -0.75 * tripIn);
      } else if (frame >= 2120 && frame < 2368) {
        eli.rightArm.rotation.set(-0.65, 0, 0.28);
        eli.leftArm.rotation.set(-0.65, 0, -0.28);
      } else {
        eli.rightArm.rotation.set(Math.sin(t * 2.1) * 0.08, 0, 0.1);
        eli.leftArm.rotation.set(-Math.sin(t * 2.1) * 0.08, 0, -0.1);
      }
    }
    if (isMoonwalking || frame >= 2493) {
      activeDancerFeet.push([eliPos[0], eliPos[2], true]);
    }
  }

  // --- 2. CHLOE (DANCE CAPTAIN — ZERO OVERLAP: +2.45 X, +0.90 Z) ---
  if (chloe) {
    const chloeDancing = midnightHit || (frame >= 540 && frame < 729);
    const chloeSpin = smootherstep(1872, 1940, frame);
    const chloeCheer = frame >= 2510;
    const chloeX = chloeCheer ? 3.25 : 2.45;
    const chloeZ = chloeCheer ? 0.45 : 0.90;

    chloe.root.position.set(
      chloeX,
      chloeCheer ? Math.abs(Math.sin(groove * 1.2)) * 0.32 : chloeDancing ? Math.abs(Math.sin(groove)) * 0.12 : 0,
      chloeZ
    );
    chloe.root.rotation.set(0, -0.26 + chloeSpin * Math.PI * 2, 0);

    let chloeFace: FaceKey = "midnight_tired";
    if (frame >= 1020 && frame < 1396) chloeFace = "chloe_stressed";
    else if (chloeCheer) chloeFace = "groove_cheer";
    else if (chloeDancing) chloeFace = "groove_cool";
    setFace(chloe.root, faces[chloeFace]);

    if (chloe.boombox) chloe.boombox.visible = !chloeDancing;

    const warnWave = smootherstep(1035, 1065, frame) * (1 - smootherstep(1245, 1270, frame));
    if (chloe.torso) chloe.torso.position.y = 1.88 + Math.sin(t * 2.4 + 0.5) * 0.025;
    if (chloe.rightArm && chloe.leftArm) {
      if (chloeCheer) {
        chloe.rightArm.rotation.set(-2.5 + Math.sin(groove * 1.4) * 0.25, 0, 0.38);
        chloe.leftArm.rotation.set(-2.5 - Math.sin(groove * 1.4) * 0.25, 0, -0.38);
      } else if (chloeDancing) {
        chloe.rightArm.rotation.set(-0.95 + Math.sin(groove) * 0.45, 0, 0.42);
        chloe.leftArm.rotation.set(-0.95 - Math.sin(groove) * 0.45, 0, -0.42);
      } else if (warnWave > 0.02) {
        chloe.rightArm.rotation.set(-1.35 * warnWave + Math.sin(t * 10) * 0.25 * warnWave, 0, 0.32 * warnWave);
        chloe.leftArm.rotation.set(-0.35, 0, -0.14);
      } else {
        chloe.rightArm.rotation.set(0.06 * Math.sin(t * 2), 0, 0.12);
        chloe.leftArm.rotation.set(-0.22, 0, -0.14);
      }
    }
    if (chloe.leftLeg && chloe.rightLeg) {
      if (chloeDancing && !chloeCheer) {
        chloe.leftLeg.rotation.set(Math.sin(groove) * 0.42, 0, 0);
        chloe.rightLeg.rotation.set(-Math.sin(groove) * 0.42, 0, 0);
      } else {
        chloe.leftLeg.rotation.set(0, 0, 0);
        chloe.rightLeg.rotation.set(0, 0, 0);
      }
    }
    if (chloeDancing) activeDancerFeet.push([chloeX, chloeZ, true]);
  }

  // --- 3. GRANDPA ARTHUR (80YO SMOOTH CRIMINAL LEGEND — -3.4 X, -4.2 Z) ---
  if (arthur) {
    const ditchedCane = frame >= 1548;
    const arthurDancing = midnightHit || (frame >= 140 && frame < 237) || (frame >= 612 && frame < 729);
    const lean45 = smootherstep(1890, 1930, frame) * (1 - smootherstep(1995, 2035, frame));
    const arthurCheer = frame >= 2510;

    if (arthur.cane) arthur.cane.visible = !ditchedCane;
    if (arthur.fedora) arthur.fedora.visible = ditchedCane || (frame >= 140 && frame < 237);

    const arthurFace: FaceKey = arthurCheer || ditchedCane || arthurDancing ? "arthur_pro" : "arthur_tired";
    setFace(arthur.root, faces[arthurFace]);

    const ax = -3.35;
    const az = -4.2;
    arthur.root.position.set(
      ax,
      arthurCheer ? Math.abs(Math.sin(groove * 1.15 + 0.6)) * 0.28 : 0,
      az
    );
    // THE ICONIC 45-DEGREE ANTI-GRAVITY SMOOTH CRIMINAL FORWARD LEAN!
    arthur.root.rotation.set(lean45 * 0.64, 0.24, 0);

    if (arthur.torso) arthur.torso.position.y = 1.88 + Math.sin(t * 2.2) * 0.025;
    if (arthur.rightArm && arthur.leftArm) {
      if (lean45 > 0.05) {
        // Right hand holds white fedora brim while leaning 45 degrees forward!
        arthur.rightArm.rotation.set(-2.15 * lean45, -0.3 * lean45, -0.18 * lean45);
        arthur.leftArm.rotation.set(0.18 * lean45, 0, -0.25 * lean45);
      } else if (frame >= 1555 && frame < 1637) {
        // Cracking his knuckles like a pro!
        arthur.rightArm.rotation.set(-1.15, -0.45, -0.18);
        arthur.leftArm.rotation.set(-1.15, 0.45, 0.18);
      } else if (arthurCheer) {
        arthur.rightArm.rotation.set(-2.45 + Math.sin(groove * 1.3) * 0.25, 0, 0.35);
        arthur.leftArm.rotation.set(-2.45 - Math.sin(groove * 1.3) * 0.25, 0, -0.35);
      } else if (arthurDancing) {
        arthur.rightArm.rotation.set(-0.75 + Math.sin(groove) * 0.45, 0, 0.32);
        arthur.leftArm.rotation.set(-0.75 - Math.sin(groove) * 0.45, 0, -0.32);
      } else {
        arthur.rightArm.rotation.set(-0.32, 0, 0.12);
        arthur.leftArm.rotation.set(0.05, 0, -0.10);
      }
    }
    if (arthur.leftLeg && arthur.rightLeg) {
      if (arthurDancing && lean45 < 0.05 && !arthurCheer) {
        arthur.leftLeg.rotation.set(Math.sin(groove) * 0.45, 0, 0);
        arthur.rightLeg.rotation.set(-Math.sin(groove) * 0.45, 0, 0);
      } else {
        arthur.leftLeg.rotation.set(0, 0, 0);
        arthur.rightLeg.rotation.set(0, 0, 0);
      }
    }
    if (arthurDancing || lean45 > 0.05) activeDancerFeet.push([ax, az, true]);
  }

  // Dropped Wooden Cane lying beside Grandpa Arthur once he ditches it!
  if (models.cane) {
    models.cane.visible = frame >= 1548;
    models.cane.position.set(-4.85, 0.02, -3.15);
    models.cane.rotation.set(0, 0.62, 0);
  }

  // --- 4. OFFICER BRIGGS (MOONWALKING PATROLMAN — +3.3 X, glides backward on Beat 17!) ---
  if (briggs) {
    const briggsToe = smootherstep(1655, 1690, frame) * (1 - smootherstep(1742, 1765, frame));
    const briggsGlide = smootherstep(1990, 2110, frame);
    const briggsDancing = midnightHit || (frame >= 140 && frame < 237) || (frame >= 612 && frame < 729);
    const briggsCheer = frame >= 2510;

    setFace(briggs.root, faces[briggsDancing || briggsToe > 0.05 ? "briggs_groove" : "briggs_stern"]);

    const bx = 3.25;
    const bz = frame >= 1986 ? lerp(-0.8, -5.2, briggsGlide) : frame >= 1637 ? -0.8 : -4.8;
    briggs.root.position.set(
      bx,
      briggsToe * 0.28 + (briggsCheer ? Math.abs(Math.sin(groove * 1.2 + 1.1)) * 0.28 : 0),
      bz
    );
    briggs.root.rotation.set(0, frame >= 1986 && frame < 2115 ? -0.45 : -0.22, 0);

    if (briggs.fedora) briggs.fedora.rotation.set(-0.14 + briggsToe * 0.34, 0.06, 0);
    if (briggs.rightArm && briggs.leftArm) {
      if (briggsToe > 0.05) {
        briggs.rightArm.rotation.set(-2.2 * briggsToe, -0.32 * briggsToe, -0.2 * briggsToe);
        briggs.leftArm.rotation.set(-0.35 * briggsToe, 0, -0.58 * briggsToe);
      } else if (briggsCheer) {
        briggs.rightArm.rotation.set(-2.45 + Math.sin(groove * 1.35) * 0.25, 0, 0.35);
        briggs.leftArm.rotation.set(-2.45 - Math.sin(groove * 1.35) * 0.25, 0, -0.35);
      } else if (briggsDancing) {
        briggs.rightArm.rotation.set(-0.65 + Math.sin(groove * 1.2) * 0.42, 0, 0.28);
        briggs.leftArm.rotation.set(-0.65 - Math.sin(groove * 1.2) * 0.42, 0, -0.28);
      } else {
        briggs.rightArm.rotation.set(0, 0, 0.10);
        briggs.leftArm.rotation.set(0, 0, -0.10);
      }
    }
    if (briggs.leftLeg && briggs.rightLeg) {
      if (briggsDancing && !briggsCheer) {
        briggs.leftLeg.rotation.set(Math.sin(groove * 1.25) * 0.48, 0, 0);
        briggs.rightLeg.rotation.set(-Math.sin(groove * 1.25) * 0.48, 0, 0);
      } else {
        briggs.leftLeg.rotation.set(0, 0, 0);
        briggs.rightLeg.rotation.set(0, 0, 0);
      }
    }
    if (briggsDancing) activeDancerFeet.push([bx, bz, true]);
  }

  // --- 5. TOWERING DISCO SENTINEL (MIDNIGHT JUDGE + UPRIGHT GLOWING 10/10 SCORE PADDLE!) ---
  if (sentinel) {
    const firstRise = smootherstep(382, 462, frame) * (1 - smootherstep(820, 860, frame));
    const midnightRise = smootherstep(1752, 1815, frame);
    const riseAmt = Math.max(firstRise, midnightRise);
    const showTenPaddle = frame >= 2590;
    const paddleLift = smootherstep(2592, 2628, frame);
    const finaleStep = smootherstep(2590, 2635, frame);

    sentinel.root.visible = riseAmt > 0.01;
    sentinel.root.position.set(0.0, lerp(-8.2, 0.0, riseAmt), lerp(-11.4, -8.8, finaleStep));
    sentinel.root.rotation.set(0, frame >= 2110 && frame < 2367 ? -0.18 : 0, 0);

    setFace(sentinel.root, faces[showTenPaddle ? "sentinel_happy" : "sentinel_visor"], true);
    if (sentinel.scorePaddle) {
      sentinel.scorePaddle.visible = showTenPaddle;
      // Lift paddle cleanly upright high above the Sentinel's left shoulder, facing +Z straight at the camera!
      sentinel.scorePaddle.position.set(-0.35 * paddleLift, lerp(-1.92, 1.55, paddleLift), 0.55);
      sentinel.scorePaddle.scale.setScalar(1.35);
    }

    if (sentinel.torso) sentinel.torso.position.y = 2.5 + Math.sin(t * 2.2) * 0.08;
    if (sentinel.rightArm) {
      sentinel.rightArm.rotation.set(-1.15, Math.sin(t * 1.8) * 0.45, 0.25);
    }
    if (sentinel.leftArm) {
      sentinel.leftArm.rotation.set(
        showTenPaddle ? -0.18 * paddleLift : -0.35 + Math.sin(t * 2.0) * 0.12,
        0,
        showTenPaddle ? -0.45 * paddleLift : -0.18
      );
    }
  }

  // --- 6. DYNAMIC BILLIE JEAN 6x6 LIGHT-UP GOLD FLOOR TILES! ---
  const freezeFlash = frame >= 735 && frame < 835;
  for (const tile of squareHandles.tiles) {
    let glowGold = 0;
    for (const [fx, fz] of activeDancerFeet) {
      const dist = Math.hypot(tile.wx - fx, tile.wz - fz);
      if (dist < 2.45) {
        glowGold = Math.max(glowGold, 1.0 - dist / 2.45);
      }
    }
    if (frame >= 2376) {
      const trailP = smootherstep(2376, 2492, frame);
      const curZ = lerp(2.6, -1.8, trailP);
      if (tile.wx >= -3.4 && tile.wx <= 1.4 && tile.wz >= curZ - 1.0 && tile.wz <= 3.4) {
        glowGold = Math.max(glowGold, 0.95);
      }
    }
    if (freezeFlash) {
      tile.mat.emissive.setRGB(0.22, 0.78, 1.0);
      tile.mat.emissiveIntensity = 1.1;
    } else if (glowGold > 0.05) {
      tile.mat.emissive.setRGB(1.0, 0.84, 0.20);
      tile.mat.emissiveIntensity = 1.1 + glowGold * 2.4;
    } else if (midnightHit) {
      const wave = 0.5 + 0.5 * Math.sin(groove + (tile.wx + tile.wz) * 0.55);
      tile.mat.emissive.setRGB(0.55 * wave, 0.14 * wave, 0.82 * wave);
      tile.mat.emissiveIntensity = 0.42;
    } else {
      tile.mat.emissive.setRGB(0, 0, 0);
      tile.mat.emissiveIntensity = 0;
    }
  }

  // === WIDE, BREATHABLE 9:16 CAMERA DIRECTOR (fov = 50, ZERO OVER-ZOOM, ZERO CLIPPING!) ===
  let camPos: [number, number, number] = [0.0, 4.6, 17.6];
  let camTarget: [number, number, number] = [0.0, 3.6, 0.5];

  if (frame < 118) {
    // Beat 0: Wide establishing push-in on Moonwalk Square, Eli, Chloe, Clock Tower, Shop Signs & Law Signpost!
    const p = smootherstep(0, 118, frame);
    camPos = lerpVec3([0.2, 4.85, 18.2], [0.0, 4.35, 15.6], p);
    camTarget = lerpVec3([0.0, 3.55, 0.4], [0.0, 3.65, 0.8], p);
  } else if (frame < 237) {
    // Beat 1: Glide past Officer Briggs & 80yo Grandpa Arthur grooving in midground!
    const p = smootherstep(118, 237, frame);
    camPos = lerpVec3([1.8, 4.25, 4.8], [-1.6, 4.25, 5.2], p);
    camTarget = lerpVec3([3.1, 3.2, -4.8], [-3.2, 3.2, -4.2], p);
  } else if (frame < 373) {
    // Beat 2: Tilt up toward the towering Midnight Clock Tower ticking past 11:55 PM!
    const p = smootherstep(237, 373, frame);
    camPos = lerpVec3([0.0, 5.2, 12.8], [0.0, 6.4, 9.6], p);
    camTarget = lerpVec3([0.0, 7.6, -15.5], [0.0, 10.6, -15.5], p);
  } else if (frame < 489) {
    // Beat 3: Dramatic reveal of the Towering Disco Sentinel rising out of the glowing archway!
    const p = smootherstep(373, 489, frame);
    camPos = lerpVec3([0.0, 4.8, 3.2], [0.0, 5.2, 0.4], p);
    camTarget = lerpVec3([0.0, 4.1, -11.4], [0.0, 4.6, -11.4], p);
  } else if (frame < 612) {
    // Beat 4: Sweeping wide plaza angle showing the Sentinel's neon spotlight scanning across the street!
    const p = smootherstep(489, 612, frame);
    camPos = lerpVec3([-3.2, 5.8, 12.8], [3.2, 5.6, 12.4], p);
    camTarget = lerpVec3([0.0, 3.4, -2.5], [0.0, 3.6, -2.5], p);
  } else if (frame < 729) {
    // Beat 5: Low-angle showcase of white socks, black loafers & blazing GOLD Billie Jean floor tiles!
    const p = smootherstep(612, 729, frame);
    camPos = lerpVec3([0.4, 3.35, 11.6], [1.6, 3.25, 9.8], p);
    camTarget = lerpVec3([2.2, 2.25, 0.8], [2.4, 2.05, 0.8], p);
  } else if (frame < 841) {
    // Beat 6: Icy freeze-flash wide shot across the tense town square!
    const p = smootherstep(729, 841, frame);
    camPos = lerpVec3([-0.8, 4.5, 15.8], [0.6, 4.4, 14.8], p);
    camTarget = lerpVec3([0.0, 3.4, -1.5], [0.0, 3.4, -1.5], p);
  } else if (frame < 1030) {
    // Beats 7-8: Comfortable medium shot introducing cocky Eli (full head, red Thriller jacket, white socks & loafers!)
    const p = smootherstep(841, 1030, frame);
    camPos = lerpVec3([-1.4, 4.1, 12.6], [-1.95, 4.05, 11.2], p);
    camTarget = lerpVec3([-2.3, 3.25, 2.6], [-2.3, 3.35, 2.6], p);
  } else if (frame < 1269) {
    // Beats 9-10: Clean zero-overlap two-shot of sweating, eyebagged Chloe tossing the sparkling silver glove to Eli!
    const p = smootherstep(1030, 1269, frame);
    camPos = lerpVec3([0.6, 4.25, 15.4], [-0.2, 4.15, 14.6], p);
    camTarget = lerpVec3([0.2, 3.35, 1.8], [0.0, 3.35, 1.8], p);
  } else if (frame < 1396) {
    // Beat 11: Wide clear view of Eli attempting a practice slide and tripping hilariously!
    const p = smootherstep(1269, 1396, frame);
    camPos = lerpVec3([-1.6, 3.85, 12.2], [-1.4, 3.35, 11.2], p);
    camTarget = lerpVec3([-2.1, 2.85, 2.6], [-1.9, 2.45, 2.8], p);
  } else if (frame < 1534) {
    // Beat 12: 11:59 PM! Tilt up to watch the Giant Mirror Disco Ball drop overhead & start spinning!
    const p = smootherstep(1396, 1534, frame);
    camPos = lerpVec3([0.0, 5.2, 12.2], [1.4, 6.2, 9.6], p);
    camTarget = lerpVec3([0.0, 8.8, -4.2], [0.0, 8.2, -5.8], p);
  } else if (frame < 1637) {
    // Beat 13: Grandpa Arthur ditching his wooden cane & cracking his knuckles in his Smooth Criminal fedora!
    const p = smootherstep(1534, 1637, frame);
    camPos = lerpVec3([-2.2, 3.95, 5.6], [-2.9, 3.95, 4.4], p);
    camTarget = lerpVec3([-3.45, 3.1, -4.1], [-3.45, 3.25, -4.1], p);
  } else if (frame < 1750) {
    // Beat 14: Officer Briggs tipping his patrol fedora low & popping straight up onto his toes!
    const p = smootherstep(1637, 1750, frame);
    camPos = lerpVec3([2.2, 3.95, 8.8], [2.8, 3.85, 7.6], p);
    camTarget = lerpVec3([3.25, 3.15, -0.8], [3.25, 3.25, -0.8], p);
  } else if (frame < 1868) {
    // Beat 15: 12:00 AM ERUPTION! Grand wide plaza shot — clock at 12:00, spinning disco ball, Sentinel rising, whole town grooving!
    const p = smootherstep(1750, 1868, frame);
    camPos = lerpVec3([0.0, 5.4, 18.8], [0.0, 4.8, 16.4], p);
    camTarget = lerpVec3([0.0, 4.4, -2.0], [0.0, 4.2, -2.0], p);
  } else if (frame < 1986) {
    // Beat 16: Completely unobstructed side-three-quarter FULL-BODY view of Grandpa Arthur hitting his 45° Smooth Criminal lean!
    const p = smootherstep(1868, 1986, frame);
    camPos = lerpVec3([1.4, 3.35, 3.2], [1.1, 3.25, 2.2], p);
    camTarget = lerpVec3([-3.1, 2.35, -3.2], [-3.15, 2.35, -3.1], p);
  } else if (frame < 2110) {
    // Beat 17: Tracking Officer Briggs moonwalking backward across blazing gold Billie Jean floor tiles!
    const p = smootherstep(1986, 2110, frame);
    camPos = lerpVec3([0.2, 3.65, 8.4], [-0.4, 3.65, 4.2], p);
    camTarget = lerpVec3([3.2, 2.75, -1.2], [3.2, 2.75, -4.8], p);
  } else if (frame < 2236) {
    // Beat 18: Dramatic reveal of the Towering Disco Sentinel locking his blinding beam onto Eli!
    const p = smootherstep(2110, 2236, frame);
    camPos = lerpVec3([1.8, 5.2, 13.8], [-0.6, 4.6, 12.6], p);
    camTarget = lerpVec3([-1.4, 3.8, -2.0], [-2.1, 3.5, 2.2], p);
  } else if (frame < 2367) {
    // Beat 19: Tense medium shot on sweating, panicked Eli under the magenta spotlight beam (full upper body + headroom!)
    const p = smootherstep(2236, 2367, frame);
    camPos = lerpVec3([-1.6, 4.25, 11.6], [-2.05, 4.25, 10.1], p);
    camTarget = lerpVec3([-2.3, 3.45, 2.6], [-2.3, 3.6, 2.6], p);
  } else if (frame < 2493) {
    // Beat 20: ICONIC TRACKING SHOT following Eli gliding backward in the cleanest moonwalk over blazing gold tiles!
    const p = smootherstep(2367, 2493, frame);
    camPos = lerpVec3([-5.8, 3.65, 9.8], [-5.2, 3.65, 5.4], p);
    camTarget = lerpVec3([-2.2, 2.75, 2.4], [-0.4, 2.75, -1.6], p);
  } else if (frame < 2596) {
    // Beat 21: Heroic 720° spin, toe-stand & fedora tip while Chloe, Grandpa Arthur & Officer Briggs cheer!
    const p = smootherstep(2493, 2596, frame);
    camPos = lerpVec3([-1.2, 4.1, 10.6], [0.2, 4.35, 12.2], p);
    camTarget = lerpVec3([-0.35, 3.35, -1.8], [-0.15, 3.45, -1.8], p);
  } else {
    // Beat 22: Grand Finale wide celebration — ALL 5 characters + towering Sentinel holding the glowing "10 / 10" Judge Paddle cleanly visible!
    const p = smootherstep(2596, 2711, frame);
    camPos = lerpVec3([0.6, 5.2, 15.2], [0.3, 5.5, 16.8], p);
    camTarget = lerpVec3([-0.2, 4.5, -5.0], [-0.2, 4.7, -6.2], p);
  }

  const shake =
    frame >= 1750 && frame < 1775
      ? Math.sin(frame * 2.8) * 0.08 * (1 - smootherstep(1750, 1775, frame))
      : 0;

  camera.position.set(camPos[0] + shake, camPos[1] + shake * 0.5, camPos[2]);
  camera.lookAt(camTarget[0], camTarget[1], camTarget[2]);

  return (
    <>
      <FilmicToneSetup exposure={1.06} />
      <color attach="background" args={[midnightHit ? "#191032" : "#1d1b38"]} />
      <fog attach="fog" args={[midnightHit ? "#1c1238" : "#221f40", 16, 48]} />

      <hemisphereLight
        args={[midnightHit ? "#e0b8ff" : "#ffe2c4", midnightHit ? "#261642" : "#3d3242", midnightHit ? 0.85 : 0.84]}
      />

      <directionalLight
        position={[8.5, 15, 11]}
        intensity={1.68}
        color={midnightHit ? "#fff0d6" : "#ffe8c8"}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={18}
        shadow-camera-bottom={-16}
        shadow-bias={-0.00025}
        shadow-normalBias={0.022}
      />

      {/* Warm front-left studio fill for crisp readable Roblox faces */}
      <directionalLight position={[-7, 7, 11]} intensity={0.92} color="#fff2de" />

      {/* Streetlamp & Disco color pools */}
      <pointLight position={[-5.0, 5.5, 3.5]} intensity={16} distance={16} decay={1.8} color={midnightHit ? "#f472b6" : "#ffbe6b"} />
      <pointLight position={[5.0, 5.5, 3.0]} intensity={16} distance={16} decay={1.8} color={midnightHit ? "#38bdf8" : "#ffbe6b"} />
      <pointLight position={[0, 7.6, -4.2]} intensity={discoMode ? 24 : 8} distance={18} decay={1.7} color={discoPulse > 0.5 ? "#facc15" : "#e879f9"} />
      <pointLight position={[0, 6.2, -11.5]} intensity={midnightHit ? 22 : 12} distance={16} decay={1.8} color="#38bdf8" />

      {models.square && <primitive object={models.square} />}
      {models.eli && <primitive object={models.eli} />}
      {models.chloe && <primitive object={models.chloe} />}
      {models.arthur && <primitive object={models.arthur} />}
      {models.briggs && <primitive object={models.briggs} />}
      {models.sentinel && <primitive object={models.sentinel} />}
      {models.cane && <primitive object={models.cane} />}

      <DiscoAtmosphere frame={frame} />
    </>
  );
};

export const MidnightMoonwalkScene: React.FC = () => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#141024" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        dpr={1}
        camera={{ fov: 50, near: 0.1, far: 150, position: [0.2, 4.85, 18.2] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <MoonwalkStage />
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(16,8,28,0.44) 100%)",
        }}
      />

      <Captions words={WORDS} bottom={390} fontSize={92} />

      <Audio src={staticFile("audio/midnight-moonwalk.wav")} />
    </AbsoluteFill>
  );
};
