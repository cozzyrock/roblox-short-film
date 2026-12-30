import * as THREE from "three";

function toFaceTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draw ANY custom 1024x1024 2D illustrated Roblox expression (in 512x512 virtual coords).
 * Zero enum restriction: scenes can compose custom expressions on the fly!
 */
export function createCustomFaceTexture(
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.scale(2, 2);
  ctx.translate(256, 258);
  ctx.scale(1.18, 1.18);
  ctx.translate(-256, -258);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  draw(ctx);
  return toFaceTex(c);
}

/** Ready-made 1024x1024 reference Roblox expressions (extensible via createCustomFaceTexture). */
export function makeFaceTexture(name: string): THREE.CanvasTexture {
  return createCustomFaceTexture((ctx) => {
    switch (name) {
      case "blissful":
        ctx.strokeStyle = "#121014";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(174, 224, 42, Math.PI * 0.14, Math.PI * 0.86, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(338, 224, 42, Math.PI * 0.14, Math.PI * 0.86, false);
        ctx.stroke();
        ctx.fillStyle = "#fbfaf6";
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(192, 314);
        ctx.quadraticCurveTo(256, 304, 320, 314);
        ctx.bezierCurveTo(320, 408, 192, 408, 192, 314);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        return;

      case "worried":
        ctx.strokeStyle = "#121014";
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(126, 156);
        ctx.quadraticCurveTo(175, 148, 208, 120);
        ctx.moveTo(386, 156);
        ctx.quadraticCurveTo(337, 148, 304, 120);
        ctx.stroke();
        ctx.fillStyle = "#121014";
        ctx.beginPath();
        ctx.ellipse(180, 226, 31, 47, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(332, 226, 31, 47, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fbfaf6";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(192, 376);
        ctx.quadraticCurveTo(186, 314, 256, 312);
        ctx.quadraticCurveTo(326, 314, 320, 376);
        ctx.quadraticCurveTo(256, 394, 192, 376);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(234, 316);
        ctx.lineTo(234, 382);
        ctx.moveTo(278, 316);
        ctx.lineTo(278, 382);
        ctx.stroke();
        return;

      case "shocked":
        ctx.strokeStyle = "#121014";
        ctx.lineWidth = 19;
        ctx.beginPath();
        ctx.arc(182, 174, 44, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(330, 174, 44, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.fillStyle = "#121014";
        ctx.beginPath();
        ctx.ellipse(182, 232, 27, 43, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(330, 232, 27, 43, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fbfaf6";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(206, 392);
        ctx.bezierCurveTo(206, 294, 306, 294, 306, 392);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        return;

      case "determined":
      case "fierce_glare":
        ctx.strokeStyle = "#111014";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(132, 162);
        ctx.lineTo(216, 200);
        ctx.moveTo(380, 162);
        ctx.lineTo(296, 200);
        ctx.stroke();
        ctx.fillStyle = "#111014";
        ctx.beginPath();
        ctx.ellipse(184, 238, 26, 35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(328, 238, 26, 35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(214, 342);
        ctx.lineTo(298, 342);
        ctx.stroke();
        return;

      case "smug_wink":
        ctx.strokeStyle = "#111014";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(178, 186, 40, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.fillStyle = "#111014";
        ctx.beginPath();
        ctx.ellipse(182, 236, 28, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(292, 224);
        ctx.lineTo(368, 224);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(330, 224, 32, 0, Math.PI, false);
        ctx.fill();
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.arc(256, 294, 62, Math.PI * 0.20, Math.PI * 0.80, false);
        ctx.stroke();
        return;

      case "happy_arcs":
        ctx.strokeStyle = "#111014";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(174, 246, 40, Math.PI * 1.14, Math.PI * 1.86, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(338, 246, 40, Math.PI * 1.14, Math.PI * 1.86, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(256, 304, 48, Math.PI * 0.14, Math.PI * 0.86, false);
        ctx.stroke();
        return;

      case "sad_frown":
        ctx.strokeStyle = "#111014";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(126, 178);
        ctx.quadraticCurveTo(175, 170, 206, 140);
        ctx.moveTo(386, 178);
        ctx.quadraticCurveTo(337, 170, 306, 140);
        ctx.stroke();
        ctx.fillStyle = "#111014";
        ctx.beginPath();
        ctx.ellipse(180, 236, 27, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(332, 236, 27, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.arc(256, 378, 52, Math.PI * 1.15, Math.PI * 1.85, false);
        ctx.stroke();
        return;

      case "glowing_void":
        ctx.fillStyle = "#f0abfc";
        ctx.beginPath();
        ctx.ellipse(186, 230, 30, 44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(326, 230, 30, 44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f0abfc";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(256, 305, 52, Math.PI * 0.16, Math.PI * 0.84, false);
        ctx.stroke();
        return;

      default:
        ctx.fillStyle = "#121014";
        ctx.beginPath();
        ctx.ellipse(184, 224, 26, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(328, 224, 26, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#121014";
        ctx.lineWidth = 19;
        ctx.beginPath();
        ctx.arc(256, 294, 58, Math.PI * 0.22, Math.PI * 0.78, false);
        ctx.stroke();
    }
  });
}
