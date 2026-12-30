# Approved Roblox 3D Visual Style & Render Settings

Saved quality standard for every dynamic `$roblox-short-film` production. Apply these defaults unless the prompt explicitly requests a different look.

## 1. Zero Reuse — 100% Fresh Assets & World Per Story (MANDATORY)
- **Never recycle environment layouts, building templates, or character models** from previous generations (e.g., never copy-paste the same cottage-street + stone-archway set across unrelated stories).
- **Author a bespoke world per prompt:** Match architecture, props, materials, and skyline to the story's era and vibe (e.g., retro 1980s neon cinema boulevard with spinning vinyl rooftop signs and amphitheater stage; sunlit wooden schoolhouse; futuristic orbital deck; misty mountain shrine; bustling carnival pier).
- **Distinct Character Silhouettes & Hairstyles:** Sculpt fresh unified UGC hairstyles per character (curly puff-fringes, high twin buns/ponytails, slicked pompadours, flat-top crew cuts, sculpted helmets/visors/hats) and unique layered outfits (zippered moto jackets, cropped bomber jackets, pinstripe suits, retro uniforms, floating chrome DJ rigs) — never swap colors on the same base rig.

## 2. Blender 5.1+ Modeling Rules
- **Glass-Smooth R6 Head:** 64-segment cylinder (`radius=0.50`, `depth=0.96`, scaled `(1.02, 0.94, 1.0)`). Bevel **ONLY** horizontal top/bottom rim edges (`abs(v0.z - v1.z) < 0.01`, `offset=0.14`, `segments=8`) — never vertical side edges.
- **Reference-Accurate Unified UGC Hair:** Sculpt each character's hair fresh as **one cohesive smooth-shaded shell** wrapping the crown, back, and temples with a carved asymmetric fringe and outward `Solidify` (`offset=1.0`, `thickness=0.052–0.062`). Never scatter floating cones or curved tubes. Use matte roughness `0.74–0.80`, `metalness=0.0`.
- **Outward-Facing `FaceDecal`:** Curved cylindrical patch parented at `Head` local `(0,0,0)` with standard Blender UVs (`v=0` bottom, `v=1` top → Three.js `flipY = false`).
- **Clean Scene Reset & Export:** Clear scene by removing `bpy.data.objects` + orphan data-blocks (do not call `read_factory_settings` in Blender 5.x MCP sandbox). Export GLB with `export_apply=True`, `export_yup=True`, `export_texcoords=True`, `export_normals=True`.

## 3. Dynamic Moving Angles, Purposeful Zoom & Zero-Overlap Clearance (MANDATORY)
- **Never Shoot Flat Static Frontal Shots Back-to-Back:** Every beat must bring intentional cinematic movement and varied camera grammar:
  - **Sweeping Crane / Drone Dives** (high arc `Y = 10–14` swooping smoothly down into the action).
  - **Low-Angle Hero Shots** (`Y = 1.1–1.8` angled upward to showcase footwork, towering landmarks, neon marquees, and searchlights).
  - **Orbital Arc Tracking** (continuous `60°–150°` circular camera orbits around key characters, reveals, or dance spins).
  - **Over-the-Shoulder (OTS) & Reverse Angles** for two-character dialogue/reactions.
  - **Lateral Side-Profile Tracking Dollies** pacing alongside running, gliding, moonwalking, or leaning action.
  - **Subtle Dutch-Angle Roll (`±0.08–0.14 rad`)** for suspense, countdowns, panic, or comedic trips.
- **Purposeful Dynamic Zoom (`fov: 40°–56°` animated smoothly + `camera.updateProjectionMatrix()`):**
  - Do NOT lock every shot to a cramped telephoto (`38°`) OR one uniformly distant wide lens (`50°` at `16m+`).
  - Vary focal length & distance intentionally by beat:
    - *Wide Establishing / Crane / Crowd:* `fov: 52°–56°`, full bodies + rich animated skyline & environment.
    - *Medium Action / Two-Shot / OTS:* `fov: 46°–50°`, crisp 3/4 framing with generous headroom (`≥15%`) and clean side margins.
    - *Tight Reaction / Emotional Punch-In:* `fov: 40°–44°` with smooth zoom-in ramps (e.g., `48° → 41°`), keeping the entire head, full shoulders, upper chest, and held props comfortably inside the frame — never clipping hair or faces at the edges.
- **Strict Zero-Overlap Clearance & Unobstructed Sightlines:**
  - Keep adjacent standing R6 characters **`≥ 4.0m–4.4m` apart center-to-center** (or staggered in depth `ΔZ ≥ 2.5m` with clear horizontal offset) so limbs, hats, and props never intersect.
  - **Verify camera sightlines** on every beat — no background character, sleeve, lamp pole, or prop may drift in front of the lens and block the subject.

## 4. Living, Interactive Backgrounds & Storytelling Micro-Details
- **Interactive Animated Backgrounds:** Backgrounds must feel alive and react to the story:
  - Moving vehicles (cruising retro cars with headlights/bouncing bass), animated background crowd characters reacting & dancing in sync, pumping 3D LED equalizer towers, sweeping sky searchlights/lasers, live digital LED countdown billboards or animated clock hands, spinning rooftop neon signs, reactive light-up dance tiles, and dynamic lighting shifts synced to story beats.
- **Warm Skin & `1024×1024` PBR Materials (`renderer/src/lib/pbr.ts`):**
  - Creamy golden-peach skin (`#f2c9a0` / `#eec49b` / `#f6d2ae`) on `MeshPhysicalMaterial` (`roughness: 0.48`, `sheen: 0.14`, `sheenColor: "#ffe0c2"`).
  - Sharp `1024×1024` PBR textures (`anisotropy = 16`, `flipY = false`, `SRGBColorSpace` for color maps, `NoColorSpace` for bump/roughness).
- **Rich Facial & Prop Micro-Details (`renderer/src/lib/faces.ts` + custom canvases):**
  - Always tailor expressions to the beat's exact physical state: layered **dark purple-brown under-eye bags & fatigue creases** when tired/late at night, branching **red bloodshot veins**, **glistening temple sweat droplets**, **watery sheen & tears**, **dizzy X/spiral eyes**, **cool shades**, **sculpted mustaches**, and **pinpoint fear pupils**.
  - Paint crisp `1024×1024` canvas textures for every marquee, LED billboard, shop sign, poster, clock/watch dial, and judge scorecard.

## 5. Three.js Lighting, Motion, Captions & Voiceover
- **Renderer Setup (`FilmicToneSetup`):** `THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.06`, `PCFSoftShadowMap`, `2048×2048` soft shadows (`shadow-bias={-0.00025}`, `shadow-normalBias={0.022}`).
- **Silky-Smooth Motion (`renderer/src/lib/motion.ts`):** Quintic `smootherstep` camera/pose curves, `dampedSpring` hits, asymmetric arm phase offsets, gentle breathing, secondary follow-through, and soft radial-gradient particle sprites (never unmasked square quads).
- **Remotion Captions (`renderer/src/lib/Captions.tsx`):** Bold single-word white rounded text with thick black stroke (`paintOrder: "stroke fill"`), word-synced to voiceover over a subtle vignette.
- **Voiceover (`scripts/make_audio.py`):** Brisk, high-pitched viral Roblox storytime voice (`DEFAULT_PITCH = 1.15`, `DEFAULT_SPEED = 1.12`, `DEFAULT_GAP_SEC = 0.28`, overridable via `.env` or CLI flags).
