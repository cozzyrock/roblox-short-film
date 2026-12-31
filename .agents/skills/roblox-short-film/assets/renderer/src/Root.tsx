import React from "react";
import { AbsoluteFill, Composition } from "remotion";

/**
 * Dynamic Remotion composition registry.
 * Each $roblox-short-film run writes its own bespoke Three.js scene in
 * `src/scenes/<Slug>Scene.tsx` and registers a <Composition /> here with its
 * exact `durationInFrames` from `timings.json`.
 */
const EmptyStage: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#141210",
      color: "#f2c9a0",
      justifyContent: "center",
      alignItems: "center",
      fontFamily: "sans-serif",
      fontSize: 42,
      fontWeight: 700,
    }}
  >
    Invoke $roblox-short-film to author a dynamic 3D scene
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EmptyStage"
        component={EmptyStage}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
