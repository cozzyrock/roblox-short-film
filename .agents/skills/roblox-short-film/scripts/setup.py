"""Self-contained setup & readiness checker for $roblox-short-film.

Works whether the skill was installed via `npx skills add` (into Claude Code,
Codex, Cursor, Antigravity, Gemini CLI, GitHub Copilot, etc.) or run inside a
cloned repository.

Run via `$roblox-short-film setup` or directly:
    python <skill-dir>/scripts/setup.py
    python <skill-dir>/scripts/setup.py --check
"""

from __future__ import annotations

import argparse
import glob
import json
import platform
import shutil
import socket
import subprocess
import sys
from pathlib import Path


SKILL_DIR = Path(__file__).resolve().parents[1]
BUNDLED_RENDERER = SKILL_DIR / "assets" / "renderer"
PYTHON_PACKAGES = ["numpy", "edge-tts", "imageio-ffmpeg", "python-dotenv"]
DEFAULT_MCP_CONFIG = {
    "mcpServers": {
        "blender": {
            "command": "blender-mcp",
            "args": [],
        }
    }
}


def run(cmd: list[str], cwd: Path | None = None, capture: bool = False) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        text=True,
        capture_output=capture,
        check=False,
    )


def find_node_version() -> tuple[int, str] | None:
    node = shutil.which("node")
    if not node:
        return None
    res = run([node, "-v"], capture=True)
    if res.returncode != 0:
        return None
    raw = res.stdout.strip().lstrip("v")
    try:
        major = int(raw.split(".")[0])
    except ValueError:
        return None
    return major, raw


def find_npm() -> str | None:
    if platform.system() == "Windows":
        return shutil.which("npm.cmd") or shutil.which("npm")
    return shutil.which("npm")


def find_npx() -> str | None:
    if platform.system() == "Windows":
        return shutil.which("npx.cmd") or shutil.which("npx")
    return shutil.which("npx")


def find_blender() -> tuple[str, str] | None:
    candidates: list[str] = []
    in_path = shutil.which("blender")
    if in_path:
        candidates.append(in_path)

    system = platform.system()
    if system == "Windows":
        for pattern in [
            r"C:\Program Files\Blender Foundation\Blender *\blender.exe",
            r"C:\Program Files (x86)\Blender Foundation\Blender *\blender.exe",
        ]:
            candidates.extend(sorted(glob.glob(pattern), reverse=True))
    elif system == "Darwin":
        mac_path = "/Applications/Blender.app/Contents/MacOS/Blender"
        if Path(mac_path).exists():
            candidates.append(mac_path)
    else:
        for p in ("/usr/bin/blender", "/usr/local/bin/blender", "/snap/bin/blender"):
            if Path(p).exists():
                candidates.append(p)

    seen: set[str] = set()
    for exe in candidates:
        if exe in seen:
            continue
        seen.add(exe)
        res = run([exe, "--version"], capture=True)
        if res.returncode == 0:
            first_line = (res.stdout.strip().splitlines() or ["Blender"])[0]
            return exe, first_line
    return None


def find_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore[import-not-found]
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def check_blender_mcp_socket(host: str = "127.0.0.1", port: int = 9876, timeout: float = 0.8) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def python_deps_installed() -> bool:
    for mod in ("numpy", "edge_tts", "imageio_ffmpeg", "dotenv"):
        try:
            __import__(mod)
        except Exception:
            return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Set up and verify the $roblox-short-film environment.")
    parser.add_argument("--workspace", default=".", help="Workspace directory where renderer/ and .mcp.json live (default: current directory).")
    parser.add_argument("--check", action="store_true", help="Only check readiness without installing or scaffolding anything.")
    parser.add_argument("--skip-tsc", action="store_true", help="Skip TypeScript check in renderer/.")
    args = parser.parse_args()

    workspace_root = Path(args.workspace).resolve()
    renderer_dir = workspace_root / "renderer"
    mcp_config_file = workspace_root / ".mcp.json"

    results: list[tuple[str, str, str]] = []
    blockers: list[str] = []

    # 1. Python version
    py_ver = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    if sys.version_info >= (3, 10):
        results.append(("OK", "Python", py_ver))
    else:
        results.append(("FAIL", "Python", f"{py_ver} (need 3.10+)"))
        blockers.append("Upgrade Python to 3.10+.")

    # 2. Python dependencies
    if python_deps_installed():
        results.append(("OK", "Python deps", ", ".join(PYTHON_PACKAGES)))
    elif args.check:
        results.append(("MISS", "Python deps", "Run setup without --check to install"))
        blockers.append(f"Install Python dependencies: python -m pip install {' '.join(PYTHON_PACKAGES)}")
    else:
        print("[setup] Installing Python audio/TTS dependencies ...")
        res = run([sys.executable, "-m", "pip", "install", *PYTHON_PACKAGES], cwd=workspace_root)
        if res.returncode == 0 and python_deps_installed():
            results.append(("OK", "Python deps", "Installed"))
        else:
            results.append(("FAIL", "Python deps", "pip install failed"))
            blockers.append(f"Run manually: python -m pip install {' '.join(PYTHON_PACKAGES)}")

    # 3. FFmpeg (system or imageio-ffmpeg)
    ffmpeg_path = find_ffmpeg()
    if ffmpeg_path:
        results.append(("OK", "FFmpeg", ffmpeg_path))
    else:
        results.append(("MISS", "FFmpeg", "Not found (install ffmpeg or imageio-ffmpeg)"))
        blockers.append("Install FFmpeg or run: python -m pip install imageio-ffmpeg")

    # 4. Node.js 18+
    node_info = find_node_version()
    npm_exe = find_npm()
    if node_info and node_info[0] >= 18:
        results.append(("OK", "Node.js", f"v{node_info[1]}"))
    else:
        found = f"v{node_info[1]}" if node_info else "Not found"
        results.append(("FAIL", "Node.js", f"{found} (need 18+)"))
        blockers.append("Install Node.js 18+ from https://nodejs.org/")

    # 5. Scaffold renderer/ from bundled skill assets if missing
    if (renderer_dir / "package.json").exists():
        results.append(("OK", "Renderer files", str(renderer_dir)))
    elif args.check:
        results.append(("MISS", "Renderer files", "Will scaffold renderer/ from skill assets when setup runs"))
        blockers.append(f"Run setup to scaffold renderer/: python \"{Path(__file__).resolve()}\" --workspace \"{workspace_root}\"")
    elif BUNDLED_RENDERER.exists():
        print(f"[setup] Scaffolding Three.js + Remotion renderer into {renderer_dir} ...")
        shutil.copytree(BUNDLED_RENDERER, renderer_dir, dirs_exist_ok=True)
        results.append(("OK", "Renderer files", f"Scaffolded into {renderer_dir}"))
    else:
        results.append(("FAIL", "Renderer files", f"Bundled scaffold not found at {BUNDLED_RENDERER}"))
        blockers.append("Reinstall the skill keeping assets/renderer/ intact.")

    # 6. Install renderer/ npm dependencies
    node_modules = renderer_dir / "node_modules"
    if (renderer_dir / "package.json").exists():
        if node_modules.exists() and (node_modules / "remotion").exists():
            results.append(("OK", "Renderer deps", "renderer/node_modules ready"))
        elif args.check:
            results.append(("MISS", "Renderer deps", "renderer/node_modules not installed"))
            blockers.append("Install renderer dependencies: cd renderer && npm install")
        elif npm_exe:
            print("[setup] Installing Three.js & Remotion dependencies in renderer/ ...")
            res = run([npm_exe, "install"], cwd=renderer_dir)
            if res.returncode == 0:
                results.append(("OK", "Renderer deps", "Installed via npm install"))
            else:
                results.append(("FAIL", "Renderer deps", "npm install failed"))
                blockers.append("Run manually: cd renderer && npm install")
        else:
            results.append(("FAIL", "Renderer deps", "npm not found"))
            blockers.append("Install Node.js 18+ (includes npm) and run: cd renderer && npm install")

    # 7. blender-mcp CLI
    bmcp = shutil.which("blender-mcp")
    if bmcp:
        results.append(("OK", "blender-mcp", bmcp))
    elif args.check:
        results.append(("MISS", "blender-mcp", "CLI not found on PATH"))
        blockers.append("Install blender-mcp: uv tool install blender-mcp (or pip install blender-mcp)")
    else:
        uv_exe = shutil.which("uv")
        if uv_exe:
            print("[setup] Installing blender-mcp via uv tool install ...")
            res = run([uv_exe, "tool", "install", "blender-mcp"])
        else:
            print("[setup] Installing blender-mcp via pip ...")
            res = run([sys.executable, "-m", "pip", "install", "blender-mcp"])
        bmcp_after = shutil.which("blender-mcp")
        if res.returncode == 0 and bmcp_after:
            results.append(("OK", "blender-mcp", bmcp_after))
        elif res.returncode == 0:
            results.append(("WARN", "blender-mcp", "Installed; ensure your uv/Python bin folder is on PATH"))
        else:
            results.append(("FAIL", "blender-mcp", "Automatic install failed"))
            blockers.append("Install blender-mcp manually: uv tool install blender-mcp")

    # 8. .mcp.json config in workspace
    if mcp_config_file.exists():
        results.append(("OK", ".mcp.json", "Present"))
    elif args.check:
        results.append(("MISS", ".mcp.json", "Will create .mcp.json when setup runs"))
    else:
        mcp_config_file.write_text(json.dumps(DEFAULT_MCP_CONFIG, indent=2) + "\n", encoding="utf-8")
        results.append(("OK", ".mcp.json", f"Created {mcp_config_file}"))

    # 9. Blender 5.1+ installation & live MCP server port
    blender_info = find_blender()
    if blender_info:
        results.append(("OK", "Blender", f"{blender_info[1]} ({blender_info[0]})"))
    else:
        results.append(("WARN", "Blender", "Not detected in PATH or default install folders (need Blender 5.1+)"))
        blockers.append("Install Blender 5.1+ from https://www.blender.org/download/")

    if check_blender_mcp_socket():
        results.append(("OK", "Blender MCP", "Live on 127.0.0.1:9876"))
    else:
        results.append(("WARN", "Blender MCP", "Not listening on 127.0.0.1:9876 (open Blender -> Enable MCP add-on -> Start MCP Server)"))

    # 10. Optional TypeScript check
    if not args.skip_tsc and (renderer_dir / "node_modules").exists():
        npx_exe = find_npx()
        if npx_exe:
            res = run([npx_exe, "tsc", "--noEmit"], cwd=renderer_dir, capture=True)
            if res.returncode == 0:
                results.append(("OK", "TypeScript", "renderer passes tsc --noEmit"))
            else:
                results.append(("WARN", "TypeScript", "tsc --noEmit reported issues"))

    print("\n=== $roblox-short-film Setup Status ===")
    for status, name, detail in results:
        print(f"  [{status:4}] {name:14} {detail}")

    if blockers:
        print("\nNext steps required:")
        for item in blockers:
            print(f"  - {item}")
        return 1

    print("\nEnvironment is ready! Open Blender 5.1+ with MCP Server running, then prompt:")
    print('  $roblox-short-film generate a 60 sec "In this town, gravity flips every hour"')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
