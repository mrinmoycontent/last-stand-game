# Last Stand (`v1.6.0`)

An atmospheric **Industrial Reactor Noir** top-down action survival game built with **Phaser 3.90**, **React 19**, **TypeScript**, and **Tailwind CSS**, packaged for both **web browsers** and **Windows PC desktop** via **Tauri 2**.

---

## Game Modes

- **Campaign Mode (4 Stages, Waves 1–8)**
  - **Stage 01 — Perimeter Foundry** (`Waves 1–2`): Steel forge deck, conveyors, smelting crucibles, Hunter/Interceptor packs, and the Elite Relay Stalker.
  - **Stage 02 — Cryo Cooling Tunnels** (`Waves 3–4`): Louvered cryo decking, coolant pipe corridors, spinning fans, electrical floor discharges, and the Elite Cryo Brute.
  - **Stage 03 — Containment Core** (`Waves 5–6`): Hexagonal reactor chamber, violet energy conduits, deflection barriers, accelerated core/pylon hazards, and twin Containment Elites.
  - **Stage 04 — Warden Vault** (`Waves 7–8`): Monumental citadel boss dais, armored blast doors, and the two-phase **Reactor Warden** final encounter.
  - Operator selection, upgrades, XP, level, and kills carry across stages with between-stage hull restoration; progress saves locally.
- **Endless Survival**
  - Wave-based survival inside the reactor arena with periodic Elite encounters, recurring Reactor Warden boss waves (Waves 3, 6, 9, ...), personal best tracking, and S–D run grading.

## Playable Operators

| Operator | Profile | Special Ability |
| --- | --- | --- |
| **Vanguard** | Balanced chassis (`100 HP`, `245 u/s`) | **Energy Shield** — `3.5s` reactive barrier that repels attackers and restores `+10` Hull |
| **Striker** | High-mobility interceptor (`80 HP`, `290 u/s`) | **Kinetic Dash** — brief invulnerable surge dealing contact damage along the dash path |
| **Engineer** | Reinforced support rig (`120 HP`, `215 u/s`, `20%` armor reduction) | **Attack Drone** — `8.5s` autonomous orbital turret |

## Controls

- **Move**: `WASD` or `Arrow Keys` (or virtual touch pad on mobile / touch devices)
- **Manual Fire (default)**: Aim with **Mouse Pointer**, hold **Left Mouse Button** or **Space** to shoot
- **Auto-Fire**: Automatically locks onto the nearest target inside range; switch live from the HUD or Settings
- **Operator Special Ability**: `Shift`, `E`, **Right Mouse Button**, or the HUD Ability button
- **Level-Up Selection**: Click module card or press `1` / `2` / `3`
- **Pause / Resume**: `Esc` or `P`
- **Fullscreen**: Settings toggle or `F11`

## Local Development (Web)

**Prerequisites:** Node.js `20+` (tested with Node `26.11.0`) and npm.

```bash
npm install --legacy-peer-deps
npm run lint
npm run build
npm run dev
```

Open `http://localhost:3000/` in your browser.

## Windows Desktop Build (Tauri 2 NSIS)

- Desktop wrapper sources live in `src-tauri/` (`productName`: `Last Stand`, `identifier`: `com.mrinmoycontent.laststand`).
- To build locally on Windows with Rust (`x86_64-pc-windows-msvc`) installed:

```bash
npm install --legacy-peer-deps
npm run lint
npm run build
npm run tauri:build:win
```

- Or trigger the manual GitHub Actions workflow **`Windows Desktop Installer (Tauri NSIS)`** (`.github/workflows/windows-desktop-build.yml`) from GitHub Actions to generate and download the `Last-Stand-Windows-x64-Installer` artifact (`Last Stand_1.6.0_x64-setup.exe`).
