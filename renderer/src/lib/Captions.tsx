import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";

export interface WordCue {
  word: string;
  startFrame: number;
  endFrame: number;
}

/**
 * Approved Remotion single-word caption overlay:
 * bold white rounded text with thick black stroke, word-synced to voiceover.
 */
export const Captions: React.FC<{
  words: WordCue[];
  bottom?: number;
  fontSize?: number;
}> = ({ words, bottom = 480, fontSize = 92 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = words.find((w) => frame >= w.startFrame && frame < w.endFrame);
  if (!active) return null;

  const pop = spring({
    frame: Math.max(0, frame - active.startFrame),
    fps,
    config: { damping: 13, stiffness: 300, mass: 0.7 },
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          bottom,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${0.86 + 0.14 * pop})`,
        }}
      >
        <span
          style={{
            fontFamily: "'Arial Rounded MT Bold', 'Segoe UI', 'Montserrat', sans-serif",
            fontWeight: 900,
            fontSize,
            color: "#ffffff",
            letterSpacing: -1,
            WebkitTextStroke: "10px #0b0b0e",
            paintOrder: "stroke fill",
            textShadow: "0 10px 24px rgba(0,0,0,0.55)",
            textAlign: "center",
          }}
        >
          {active.word}
        </span>
      </div>
    </AbsoluteFill>
  );
};
