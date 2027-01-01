# Stickman Archer — Feature Structure

Everything for Stickman Archer is organized by responsibility under `features/stickman/` so you can jump straight to the right file when debugging or tuning:

- `types.ts` — Shared TypeScript interfaces (`Arrow`, `Enemy`, `Pickup`, `RagdollRig`, `EmoteBubble`, etc.)
- `physics.ts` — Spring-ragdoll rig physics, collision math (`checkStickmanHit`, `checkCircleHit`, `stepProjectile`)
- `enemies.ts` — Boss metadata, base HP scaling, and enemy color palettes
- `spells.ts` — Spell/ability configuration re-exports
- `coop.ts` — Host-authoritative 2P Co-op Center Defense wave generator & nearest-target aim helper
- `network.ts` — Firebase RTDB SSE transport re-exports (`ArcherNetSession`, `DuelPacket`, `NetRole`)
- `render.ts` — Canvas helpers (bullseyes, buff auras, floating emote bubbles)
- `audio.ts` — Web Audio SFX/music re-export (`ArcherAudio`)
- `useGameLoop.ts` — Reusable `requestAnimationFrame` loop hook with clamped `dt`

The UI shell and main simulation live in `components/arcade/StickmanArcherGame.tsx`.
Transport implementation lives in `lib/archerNet.ts`.
