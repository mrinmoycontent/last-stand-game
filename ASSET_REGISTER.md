# Last Stand — Asset Register

All visual, typographic, and audio assets used in **Last Stand** are documented below to ensure full originality and license compliance for browser and desktop (Windows Tauri) distribution.

| Asset / Category | Source / Origin | License | Notes |
| --- | --- | --- | --- |
| Player unit, enemy machines, XP fragments, projectiles, arena deck tiles, and particle textures | Original procedural Canvas2D artwork (`src/game/graphics/TextureFactory.ts`) | Original work (Project-owned) | Generated locally at runtime with zero external image dependencies. |
| Brand insignia, reactor schematic, and all 9 equipment module icons | Original SVG vector artwork (`src/components/MainMenu.tsx`, `src/components/UpgradeIcon.tsx`) | Original work (Project-owned) | Independently designed vector illustrations for Last Stand. |
| Synthesized Web Audio sound effects | Original procedural audio (`src/game/audio/SoundEngine.ts`) | Original work (Project-owned) | Generated via native browser Web Audio API oscillators. |
| UI Interface Icons (`Volume2`, `VolumeX`, `Pause`, `Maximize2`, `Minimize2`, `X`, `Check`, etc.) | `lucide-react` (`^0.546.0`) | ISC License | Standard interface utility icons only. |
| Display & UI Fonts (`Barlow Condensed`, `DM Sans`, `JetBrains Mono`) | Google Fonts (`index.html`, with `system-ui` / `ui-monospace` fallbacks) | SIL Open Font License 1.1 | Loaded via stylesheet with full offline system font fallback stack. |
| Game Engine & UI Framework (`Phaser 3.90.0`, `React 19`, `Motion`, `Tailwind CSS`) | Open-source npm dependencies (`package.json`) | MIT License | Preserved core runtime architecture. |
