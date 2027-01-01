# Stickman Archer — Module Guide

All Stickman Archer game logic, rendering helpers, and networking are organized under `features/stickman/` and `components/arcade/stickman/` so bugs are fast to isolate and fix.

| File | Responsibility |
| --- | --- |
| `features/stickman/types.ts` | Shared types (`Enemy`, `Arrow`, `Pickup`, `RagdollRig`, `HookTether`, etc.) |
| `features/stickman/physics.ts` | Projectile stepping, collision checks, spring-ragdoll rig physics |
| `features/stickman/enemies.ts` | Enemy HP scaling, colors, and boss archetype metadata |
| `features/stickman/spells.ts` | Spell metadata and re-exports |
| `features/stickman/coop.ts` | Host-authoritative Co-op Center Defense wave builder & nearest-target AI |
| `features/stickman/network.ts` | Firebase RTDB session wrapper (`lib/archerNet.ts`) |
| `features/stickman/render.ts` | Targets, buff auras, and floating emote bubbles |
| `features/stickman/renderFigure.ts` | `drawMageFigure` (players, enemies, bosses, bats, cosmetics, bars) |
| `features/stickman/renderWorld.ts` | `drawPickups` (wing/maggi/bomb) & `drawHookChain` (tether line) |
| `features/stickman/audio.ts` | Web Audio SFX wrapper (`lib/archerAudio.ts`) |
| `features/stickman/useGameLoop.ts` | Fixed-timestep animation loop helper |
| `components/arcade/stickman/StickmanPausedOverlay.tsx` | Pause overlay UI |
| `components/arcade/StickmanArcherGame.tsx` | React shell, input, HUD, online lobby, and main simulation loop |
