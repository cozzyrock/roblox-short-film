import * as THREE from "three";

export interface PBRPack {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function toWrapTexture(
  c: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/** Creamy warm sunlit skin texture (zero chalky whiteness or noisy pores). */
export function makeWarmSkinTexture(baseHex = "#f2c9a0"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  const grad = ctx.createRadialGradient(256, 224, 48, 256, 256, 330);
  grad.addColorStop(0, "rgba(255, 240, 220, 0.22)");
  grad.addColorStop(0.65, "rgba(0, 0, 0, 0)");
  grad.addColorStop(1, "rgba(165, 96, 56, 0.14)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  return toWrapTexture(c, 1, 1, true);
}

/** Generic parameterized woven cloth/canvas PBR pack. */
export function makeFabricPack(baseHex: string, repeat = 2, seed = 17): PBRPack {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rnd = seeded(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(0, y, S, 2);
    bctx.fillStyle = y % 8 === 0 ? "#989898" : "#6a6a6a";
    bctx.fillRect(0, y, S, 2);
  }
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)";
    ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
  }
  return { map: toWrapTexture(c, repeat, repeat, true), bumpMap: toWrapTexture(bc, repeat, repeat, false) };
}

/** Parameterized 1024px horizontal chunky ribbed wool knit PBR pack. */
export function makeKnitRibPack(
  midHex = "#667e94",
  darkHex = "#3d4e5f",
  lightHex = "#879fb6",
  repeat = 1.4
): PBRPack {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const rnd = seeded(213);
  ctx.fillStyle = midHex;
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = "#eaeaea";
  rctx.fillRect(0, 0, S, S);

  const ribH = 64;
  for (let y = 0; y < S; y += ribH) {
    const grad = ctx.createLinearGradient(0, y, 0, y + ribH);
    grad.addColorStop(0.0, darkHex);
    grad.addColorStop(0.24, midHex);
    grad.addColorStop(0.55, lightHex);
    grad.addColorStop(0.84, midHex);
    grad.addColorStop(1.0, darkHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, S, ribH);

    const bgrad = bctx.createLinearGradient(0, y, 0, y + ribH);
    bgrad.addColorStop(0.0, "#282828");
    bgrad.addColorStop(0.55, "#f0f0f0");
    bgrad.addColorStop(1.0, "#202020");
    bctx.fillStyle = bgrad;
    bctx.fillRect(0, y, S, ribH);
  }
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(rnd() * S, rnd() * S, 3, 3);
  }
  return {
    map: toWrapTexture(c, repeat, repeat, true),
    bumpMap: toWrapTexture(bc, repeat, repeat, false),
    roughnessMap: toWrapTexture(rc, repeat, repeat, false),
  };
}

/** Parameterized 1024px herringbone plaid tweed PBR pack. */
export function makePlaidTweedPack(
  baseHex = "#764824",
  bandRgba = "rgba(42, 20, 8, 0.44)",
  accentRgba = "rgba(232, 174, 84, 0.66)",
  repeat = 1.5
): PBRPack {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const rnd = seeded(77);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = "#7e7e7e";
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = "#d4d4d4";
  rctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 6) {
    for (let x = 0; x < S; x += 6) {
      const twill = ((x + y) / 6) % 4;
      const n = (rnd() - 0.5) * 14;
      ctx.fillStyle = twill < 2 ? "rgba(255,220,175,0.10)" : "rgba(25,12,4,0.16)";
      bctx.fillStyle = twill < 2 ? `rgb(${150 + n},${150 + n},${150 + n})` : `rgb(${104 + n},${104 + n},${104 + n})`;
      ctx.fillRect(x, y, 6, 6);
      bctx.fillRect(x, y, 6, 6);
    }
  }
  ctx.fillStyle = bandRgba;
  for (let p = 0; p < S; p += 256) {
    ctx.fillRect(p, 0, 40, S);
    ctx.fillRect(0, p, S, 40);
  }
  ctx.fillStyle = accentRgba;
  for (let p = 128; p < S; p += 256) {
    ctx.fillRect(p, 0, 12, S);
    ctx.fillRect(0, p, S, 12);
  }
  return {
    map: toWrapTexture(c, repeat, repeat, true),
    bumpMap: toWrapTexture(bc, repeat, repeat, false),
    roughnessMap: toWrapTexture(rc, repeat, repeat, false),
  };
}

/** Parameterized wood planks PBR pack for floors, walls, desks, or doors. */
export function makeWoodPlanksPack(
  baseHex: string,
  grainRgba: string,
  seamRgba: string,
  vertical: boolean,
  repeatX = 4,
  repeatY = 4,
  plankCount = 8,
  seed = 9
): PBRPack {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rnd = seeded(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = "#8f8f8f";
  bctx.fillRect(0, 0, S, S);

  const step = S / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const shade = (rnd() - 0.5) * 0.14;
    ctx.fillStyle = shade > 0 ? `rgba(255,238,200,${shade})` : `rgba(28,14,4,${-shade})`;
    if (vertical) ctx.fillRect(i * step, 0, step, S);
    else ctx.fillRect(0, i * step, S, step);

    ctx.strokeStyle = grainRgba;
    for (let g = 0; g < 8; g++) {
      ctx.lineWidth = 1.4 + rnd() * 2;
      const off = i * step + (g + 0.5) * (step / 8);
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(off, 0);
        ctx.bezierCurveTo(off + 4, 170, off - 4, 340, off, S);
      } else {
        ctx.moveTo(0, off);
        ctx.bezierCurveTo(170, off + 4, 340, off - 4, S, off);
      }
      ctx.stroke();
    }
    ctx.fillStyle = seamRgba;
    bctx.fillStyle = "#222222";
    if (vertical) {
      ctx.fillRect(i * step, 0, 3, S);
      bctx.fillRect(i * step, 0, 4, S);
    } else {
      ctx.fillRect(0, i * step, S, 3);
      bctx.fillRect(0, i * step, S, 4);
    }
  }
  return {
    map: toWrapTexture(c, repeatX, repeatY, true),
    bumpMap: toWrapTexture(bc, repeatX, repeatY, false),
  };
}

/** Parameterized 1024px cobblestone/stone brick PBR pack. */
export function makeStoneBrickPack(
  mortarHex = "#3a281c",
  baseRgb: [number, number, number] = [142, 98, 68],
  rows = 12,
  cols = 8,
  repeat = 4,
  seed = 701
): PBRPack {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rnd = seeded(seed);
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = "#242424";
  bctx.fillRect(0, 0, S, S);
  const rh = S / rows;
  const cw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + 5;
      const y = r * rh + 5;
      const w = cw - 10;
      const h = rh - 10;
      const t = 0.84 + rnd() * 0.30;
      ctx.fillStyle = `rgb(${Math.min(255, Math.round(baseRgb[0] * t))},${Math.min(255, Math.round(baseRgb[1] * t))},${Math.min(255, Math.round(baseRgb[2] * t))})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.fill();
      const bv = 165 + Math.floor(rnd() * 50);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect(x + 2, y + 2, w - 4, h - 4, 10);
      bctx.fill();
    }
  }
  return {
    map: toWrapTexture(c, repeat, repeat, true),
    bumpMap: toWrapTexture(bc, repeat, repeat, false),
  };
}
