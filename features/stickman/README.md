# Stickman Archer — Module Guide

Stickman Archer is split into focused modules (every file **< 1000 lines**) across `features/stickman/` and `components/arcade/stickman/` for fast debugging.

| File | LOC | Responsibility |
| --- | --- | --- |
| `components/arcade/StickmanArcherGame.tsx` | 986 | React shell, input, canvas mount, RAF loop |
| `components/arcade/stickman/StickmanHomeScreen.tsx` | 718 | Home, Upgrades, Cosmetics, Achievements & Online Lobby UI |
| `components/arcade/stickman/StickmanTopHud.tsx` | 265 | Top HUD bar, spell strip, mobile controls, Boss bar |
| `components/arcade/stickman/StickmanPausedOverlay.tsx` | 44 | Pause overlay UI |
| `features/stickman/simStep.ts` | 776 | Per-frame simulation (movement, AI, homing orbs, waves, net sync) |
| `features/stickman/renderFigure.ts` | 547 | `drawMageFigure` (players, enemies, bosses, bats, cosmetics, bars) |
| `features/stickman/simCombat.ts` | 473 | Combat, firing, kills, revives/deaths, explosions, VFX |
| `features/stickman/simArrows.ts` | 413 | Arrow physics, headshots, shields, pickups & elemental impacts |
| `features/stickman/onlineHandler.ts` | 407 | Incoming RTDB packets for 1v1 Duel & 2P Co-op Center Defense |
| `features/stickman/renderBackdrop.ts` | 355 | Animated sky, aurora, moon, clouds, stars & wind streaks |
| `features/stickman/matchInit.ts` | 327 | `startPracticeMode`, `startNewGame`, `launchPvpMatch` |
| `features/stickman/renderProjectiles.ts` | 323 | Flying arrows, orbs, shockwaves, bolts, ragdolls, particles & text |
| `features/stickman/waveBuilder.ts` | 274 | 1P AI wave generator & modifiers |
| `features/stickman/renderFrame.ts` | 257 | Composes one complete rendered frame |
| `features/stickman/renderPlatforms.ts` | 242 | Castle towers, torches, HP/stamina bars & floating ledges |
| `features/stickman/renderWorld.ts` | 181 | Pickups (apple/maggi/bomb) & chained hook tethers |
| `features/stickman/types.ts` | 173 | Shared simulation types |
| `features/stickman/arrowAbility.ts` | 147 | Special arrow mid-flight abilities (`S` / double-tap) |
| `features/stickman/simState.ts` | 146 | `createInitialSimState()` & `SimState` type |
| `features/stickman/shopHelpers.ts` | 140 | Upgrade, cosmetic, pack & spell-mastery purchase logic |
| `features/stickman/canvasBackdropCache.ts` | 136 | Offscreen static backdrop, vignette & starfield cache |
| `features/stickman/physics.ts` | 96 | Projectile stepping, collisions, spring-ragdoll rigs |
| `features/stickman/coop.ts` | 82 | Host-authoritative Co-op wave builder & nearest-target AI |
| `features/stickman/render.ts` | 80 | Bullseye target, buff auras & emote bubbles |
| `features/stickman/enemies.ts` | 45 | Enemy HP scaling, colors & boss metadata |
| `features/stickman/useGameLoop.ts` | 24 | Fixed-timestep animation loop helper |
| `features/stickman/spells.ts` | 9 | Spell metadata re-exports |
| `features/stickman/network.ts` | 6 | RTDB session wrapper (`lib/archerNet.ts`) |
| `features/stickman/audio.ts` | 1 | Web Audio SFX wrapper (`lib/archerAudio.ts`) |
