import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { NobodyClosesEyesScene } from "./scenes/NobodyClosesEyesScene";
import { TOTAL_FRAMES as NOBODY_CLOSES_EYES_FRAMES } from "./scenes/nobodyClosesEyesTimings";
import { MidnightMoonwalkScene } from "./scenes/MidnightMoonwalkScene";
import { MidnightMoonwalkNeonScene } from "./scenes/MidnightMoonwalkNeonScene";
import { TOTAL_FRAMES as MIDNIGHT_MOONWALK_FRAMES } from "./scenes/midnightMoonwalkTimings";

/**
 * Dynamic Remotion composition registry.
 * Each $roblox-short-film run writes its own bespoke Three.js scene in
 * `src/scenes/<slug>.tsx` and registers a <Composition /> here with its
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
      <Composition
        id="NobodyClosesEyesScene"
        component={NobodyClosesEyesScene}
        durationInFrames={NOBODY_CLOSES_EYES_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MidnightMoonwalkScene"
        component={MidnightMoonwalkScene}
        durationInFrames={MIDNIGHT_MOONWALK_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MidnightMoonwalkNeonScene"
        component={MidnightMoonwalkNeonScene}
        durationInFrames={MIDNIGHT_MOONWALK_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
