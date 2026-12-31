import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Quintic smootherstep for silky zero-jerk transitions & camera pushes. */
export function smootherstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Damped harmonic spring 0 -> 1 with natural subtle overshoot. */
export function dampedSpring(t: number, freq = 9.5, damping = 5.2): number {
  if (t <= 0) return 0;
  return 1 - Math.exp(-damping * t) * Math.cos(freq * t);
}

/** Approved ACES Filmic tone mapping + soft shadow renderer setup. */
export function FilmicToneSetup({ exposure = 1.05 }: { exposure?: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = exposure;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, exposure]);
  return null;
}

/** Dynamically load any dictionary of Blender MCP .glb paths under renderer/public/. */
export function useGlbMap<K extends string>(
  manifest: Record<K, string>
): Partial<Record<K, THREE.Group>> {
  const [models, setModels] = useState<Partial<Record<K, THREE.Group>>>({});
  const keyStr = JSON.stringify(manifest);

  useEffect(() => {
    const entries = Object.entries(manifest) as Array<[K, string]>;
    if (entries.length === 0) return;

    const handle = delayRender("Loading dynamic Blender MCP .glb assets");
    const loader = new GLTFLoader();
    Promise.all(
      entries.map(
        ([k, relPath]) =>
          new Promise<[K, THREE.Group | undefined]>((resolve) => {
            loader.load(
              staticFile(relPath),
              (gltf) => resolve([k, gltf.scene]),
              undefined,
              () => resolve([k, undefined])
            );
          })
      )
    )
      .then((loaded) => {
        const next: Partial<Record<K, THREE.Group>> = {};
        for (const [k, scene] of loaded) {
          if (scene) next[k] = scene;
        }
        setModels(next);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [keyStr]);

  return models;
}
