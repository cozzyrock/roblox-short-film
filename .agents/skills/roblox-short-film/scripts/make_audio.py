"""Zero-schema audio & word-timing generator for $roblox-short-film.

Takes any JSON list of narration beats:
    [{"text": "Line one.", "sfx": "boom", "gap": 0.28}, ...]
Synthesizes brisk high-pitched voiceover (edge-tts + FFmpeg, SAPI fallback),
mixes procedural SFX & optional mood BGM, and writes:
    - <out-dir>/audio_mix.wav (and optional --stage-to renderer/public/audio/<name>.wav)
    - <out-dir>/timings.json  (totalFrames, durationSec, beats[], words[])
"""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import os
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any

import numpy as np
from dotenv import load_dotenv

SAMPLE_RATE = 44100
DEFAULT_VOICE = "en-US-AndrewNeural"
DEFAULT_PITCH = 1.15
DEFAULT_SPEED = 1.12
DEFAULT_GAP_SEC = 0.28


def find_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore[import-not-found]
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def read_wav_mono(path: Path, target_sr: int = SAMPLE_RATE) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        frames = wf.readframes(wf.getnframes())
        sw, ch, sr = wf.getsampwidth(), wf.getnchannels(), wf.getframerate()
    if sw != 2:
        raise ValueError(f"Expected 16-bit PCM WAV: {path}")
    data = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    if sr != target_sr and len(data) > 1:
        new_len = max(1, int(round(len(data) * (target_sr / sr))))
        data = np.interp(
            np.linspace(0.0, 1.0, new_len, endpoint=False),
            np.linspace(0.0, 1.0, len(data), endpoint=False),
            data,
        ).astype(np.float32)
    return data


def write_wav_mono(path: Path, samples: np.ndarray, sr: int = SAMPLE_RATE) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(samples, -0.98, 0.98) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


async def _edge_tts_save(text: str, voice: str, out_mp3: Path) -> None:
    import edge_tts  # type: ignore[import-not-found]
    await edge_tts.Communicate(text=text, voice=voice).save(str(out_mp3))


def _sapi_fallback(text: str, out_wav: Path) -> None:
    ps = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.SetOutputToWaveFile($env:TTS_OUT); $s.Speak($env:TTS_TEXT); $s.Dispose()"
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-Command", ps],
        check=True,
        env=dict(os.environ, TTS_OUT=str(out_wav), TTS_TEXT=text),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )


def synthesize_voice(text: str, dest_wav: Path, voice: str, pitch: float, speed: float) -> Path:
    ffmpeg = find_ffmpeg()
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp) / "raw.mp3"
        try:
            asyncio.run(_edge_tts_save(text, voice, raw))
        except Exception:
            raw = Path(tmp) / "raw.wav"
            _sapi_fallback(text, raw)

        if ffmpeg:
            tempo = max(0.5, min(2.0, speed / max(0.5, pitch)))
            af = f"aresample={SAMPLE_RATE},asetrate={SAMPLE_RATE}*{pitch:.3f},aresample={SAMPLE_RATE},atempo={tempo:.3f}"
            subprocess.run(
                [ffmpeg, "-y", "-i", str(raw), "-af", af, "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(dest_wav)],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
            )
        elif raw.suffix == ".wav":
            shutil.copyfile(raw, dest_wav)
        else:
            raise RuntimeError("FFmpeg is required to decode TTS audio.")
    return dest_wav


def make_sfx(kind: str, sr: int = SAMPLE_RATE) -> np.ndarray:
    k = (kind or "none").lower()
    if k == "boom":
        dur = 0.55
        t = np.linspace(0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
        phase = 2 * np.pi * np.cumsum(120.0 * np.exp(-6.5 * t) + 32.0) / sr
        return (np.tanh(2.4 * np.sin(phase)) * np.exp(-4.5 * t) * np.minimum(1.0, t / 0.008) * 0.65).astype(np.float32)
    if k == "whoosh":
        dur = 0.35
        n = int(sr * dur)
        t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
        smooth = np.convolve(np.random.default_rng(42).standard_normal(n).astype(np.float32), np.ones(12, dtype=np.float32) / 12.0, mode="same")
        return (smooth * (np.sin(np.pi * t / dur) ** 1.5) * 0.45).astype(np.float32)
    if k == "pop":
        dur = 0.11
        t = np.linspace(0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
        phase = 2 * np.pi * np.cumsum(240.0 + 480.0 * (t / dur)) / sr
        return (np.sin(phase) * np.exp(-22.0 * t) * 0.45).astype(np.float32)
    if k == "ding":
        dur = 0.48
        t = np.linspace(0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
        sig = np.sin(2 * np.pi * 880.0 * t) + 0.45 * np.sin(2 * np.pi * 1320.0 * t) + 0.25 * np.sin(2 * np.pi * 1760.0 * t)
        return (sig * np.exp(-6.0 * t) * np.minimum(1.0, t / 0.005) * 0.28).astype(np.float32)
    if k == "shock":
        dur = 0.50
        t = np.linspace(0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
        sig = np.sin(2 * np.pi * 220.0 * t) + np.sin(2 * np.pi * 233.08 * t) + 0.6 * np.sin(2 * np.pi * 466.16 * t)
        return (np.tanh(sig) * np.exp(-4.0 * t) * np.minimum(1.0, t / 0.01) * 0.38).astype(np.float32)
    if k == "door":
        dur = 0.28
        t = np.linspace(0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
        phase = 2 * np.pi * np.cumsum(145.0 * np.exp(-14.0 * t) + 50.0) / sr
        return (np.tanh(1.8 * np.sin(phase)) * np.exp(-11.0 * t) * 0.55).astype(np.float32)
    return np.zeros(0, dtype=np.float32)


def make_bgm(duration_sec: float, mood: str, sr: int = SAMPLE_RATE) -> np.ndarray:
    n = max(1, int(sr * duration_sec))
    if not mood or mood == "none":
        return np.zeros(n, dtype=np.float32)
    t = np.linspace(0, duration_sec, n, endpoint=False, dtype=np.float32)
    palettes = {
        "mysterious": (2.0, [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66), (164.81, 196.0, 246.94)]),
        "tense": (1.5, [(130.81, 155.56, 196.0), (123.47, 146.83, 185.0), (130.81, 155.56, 196.0), (116.54, 146.83, 174.61)]),
        "upbeat": (1.2, [(261.63, 329.63, 392.0), (293.66, 349.23, 440.0), (196.0, 246.94, 293.66), (261.63, 329.63, 392.0)]),
        "dramatic": (2.0, [(146.83, 174.61, 220.0), (116.54, 146.83, 174.61), (130.81, 164.81, 196.0), (110.0, 138.59, 164.81)]),
        "chill": (2.4, [(174.61, 220.0, 261.63), (196.0, 246.94, 293.66), (164.81, 196.0, 246.94), (220.0, 261.63, 329.63)]),
    }
    chord_dur, chords = palettes.get(mood, palettes["mysterious"])
    out = np.zeros(n, dtype=np.float32)
    step = int(sr * chord_dur)
    for idx, start in enumerate(range(0, n, step)):
        end = min(n, start + step)
        seg = t[start:end] - t[start]
        f1, f2, f3 = chords[idx % len(chords)]
        pad = 0.5 * np.sin(2 * np.pi * f1 * 0.5 * seg) + 0.35 * np.sin(2 * np.pi * f1 * seg) + 0.25 * np.sin(2 * np.pi * f2 * seg) + 0.20 * np.sin(2 * np.pi * f3 * seg)
        pulse = 0.72 + 0.28 * np.sin(2 * np.pi * (2.0 / chord_dur) * seg)
        fade = np.minimum(1.0, seg / 0.08) * np.minimum(1.0, (seg[-1] - seg + 1e-4) / 0.08)
        out[start:end] = (pad * pulse * fade).astype(np.float32)
    return out * 0.11


def estimate_words(text: str, start_frame: int, spoken_frames: int) -> list[dict[str, Any]]:
    words = text.split()
    if not words:
        return []
    weights = [max(2, len(w)) for w in words]
    total = sum(weights)
    out: list[dict[str, Any]] = []
    cursor = float(start_frame)
    for i, (word, w) in enumerate(zip(words, weights)):
        span = max(1.0, spoken_frames * (w / total))
        ws = int(round(cursor))
        we = start_frame + spoken_frames if i == len(words) - 1 else max(ws + 1, int(round(cursor + span)))
        out.append({"word": word, "startFrame": ws, "endFrame": we})
        cursor += span
    return out


def main() -> int:
    load_dotenv()
    p = argparse.ArgumentParser(description="Generate brisk high-pitched Roblox voiceover, SFX/BGM & frame timings.")
    p.add_argument("beats_json", help="Path to JSON array of {text, sfx?, gap?, duration?} objects")
    p.add_argument("--out-dir", required=True, help="Directory to write audio_mix.wav and timings.json")
    p.add_argument("--stage-to", default=None, help="Optional path to copy audio_mix.wav (e.g. renderer/public/audio/ep.wav)")
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--mood", default="mysterious")
    p.add_argument("--voice", default=os.getenv("TTS_VOICE", DEFAULT_VOICE))
    p.add_argument("--pitch", type=float, default=float(os.getenv("VOICE_PITCH", str(DEFAULT_PITCH))))
    p.add_argument("--speed", type=float, default=float(os.getenv("VOICE_SPEED", str(DEFAULT_SPEED))))
    args = p.parse_args()

    beats = json.loads(Path(args.beats_json).read_text(encoding="utf-8"))
    out_dir = Path(args.out_dir).resolve()
    clips_dir = out_dir / "audio_clips"
    clips_dir.mkdir(parents=True, exist_ok=True)

    rendered: list[tuple[np.ndarray, dict[str, Any], float]] = []
    for idx, beat in enumerate(beats):
        text = str(beat.get("text", "")).strip()
        fallback = float(beat.get("duration", 3.0))
        if text:
            wav = clips_dir / f"beat_{idx + 1:02d}.wav"
            synthesize_voice(text, wav, args.voice, args.pitch, args.speed)
            samples = read_wav_mono(wav)
            sec = max(0.4, len(samples) / SAMPLE_RATE)
        else:
            samples = np.zeros(int(SAMPLE_RATE * fallback), dtype=np.float32)
            sec = fallback
        rendered.append((samples, beat, sec))

    beat_timings: list[dict[str, Any]] = []
    all_words: list[dict[str, Any]] = []
    cursor = 0
    for idx, (samples, beat, sec) in enumerate(rendered):
        spoken_f = max(1, int(math.ceil(sec * args.fps)))
        gap_f = max(0, int(round(float(beat.get("gap", DEFAULT_GAP_SEC)) * args.fps)))
        dur_f = spoken_f + gap_f
        words = estimate_words(str(beat.get("text", "")).strip(), cursor, spoken_f)
        all_words.extend(words)
        beat_timings.append({
            "index": idx,
            "startFrame": cursor,
            "endFrame": cursor + dur_f,
            "durationFrames": dur_f,
            "text": beat.get("text", ""),
            "sfx": beat.get("sfx", "none"),
        })
        cursor += dur_f

    total_sec = cursor / args.fps
    total_samples = max(1, int(math.ceil(total_sec * SAMPLE_RATE)))
    mix = make_bgm(total_sec, args.mood, SAMPLE_RATE)
    mix = np.pad(mix, (0, max(0, total_samples - len(mix))))[:total_samples]

    for (samples, beat, _), bt in zip(rendered, beat_timings):
        s0 = int(round((bt["startFrame"] / args.fps) * SAMPLE_RATE))
        s1 = min(total_samples, s0 + len(samples))
        if s1 > s0:
            mix[s0:s1] += samples[: s1 - s0] * 0.92
        sfx = make_sfx(str(beat.get("sfx", "none")), SAMPLE_RATE)
        if len(sfx):
            e1 = min(total_samples, s0 + len(sfx))
            mix[s0:e1] += sfx[: e1 - s0]

    peak = float(np.max(np.abs(mix))) if len(mix) else 1.0
    if peak > 0.95:
        mix *= 0.95 / peak

    mix_path = out_dir / "audio_mix.wav"
    write_wav_mono(mix_path, mix, SAMPLE_RATE)
    if args.stage_to:
        stage_path = Path(args.stage_to).resolve()
        stage_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(mix_path, stage_path)

    timings = {
        "fps": args.fps,
        "totalFrames": cursor,
        "durationSec": round(total_sec, 2),
        "beats": beat_timings,
        "words": all_words,
    }
    timings_path = out_dir / "timings.json"
    timings_path.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    print(json.dumps({"audio": str(mix_path), "timings": str(timings_path), "totalFrames": cursor, "durationSec": round(total_sec, 2)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
