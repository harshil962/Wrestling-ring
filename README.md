# Wrestling Arena

An original browser-based 3D arcade wrestling game built with **JavaScript, Three.js, and Vite**.

## Playable features

- Responsive 3D wrestling ring, stadium lighting, and procedural crowd
- Two original wrestlers: Blue Thunder (player) and Red Titan (AI opponent)
- Quick Match mode plus an eight-wrestler, single-elimination Championship Tournament
- Seven original tournament rivals; CPU-only bracket bouts are simulated while you play Blue Thunder's quarterfinal, semifinal, and final
- Tournament bracket and round progress saved through the active platform's persistent storage so an unfinished tournament can be resumed after a refresh
- Existing localStorage progress is migrated when the active platform's corresponding save key is empty
- Career XP and match records are awarded after each played tournament bout
- Desktop movement with WASD or arrow keys and keyboard-only hints
- Mobile/tablet movement with a virtual joystick and touch-only hints
- Punch, kick, grab & throw, block, and dodge combat actions
- Health and stamina bars, stamina costs/regeneration, hit feedback, AI counterattacks, and knockout win conditions
- Responsive match HUD and touch action buttons

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD / Arrow keys | Virtual joystick |
| Punch | J | PUNCH |
| Kick | K | KICK |
| Grab & throw | L | GRAB & THROW |
| Block | Hold I | Hold BLOCK |
| Dodge | Space | DODGE |
| Special | U | SPECIAL |
| Pin | P | PIN |

Attacks and dodges consume stamina. Holding block drains stamina; stamina recovers when you stop blocking. If stamina is empty, rest briefly before attacking again.

## Championship Tournament

Choose **Championship Tournament** on the start screen to enter the eight-wrestler bracket. Win three matches to become champion. Other bracket matches are simulated, and losing eliminates Blue Thunder. The active round is saved locally and can be resumed from the start screen; restarting a tournament after it ends creates a fresh bracket.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

The Vite build uses relative asset paths for static HTML5 hosting. The Playgama Bridge Vite plugin loads the stable SDK and includes its local fallback in the build. Create the production archives with:

```bash
npm run package
```

The script packages `dist/` contents directly at the ZIP root, writes forward-slash entry paths, and verifies the Bridge SDK, config, and referenced assets. `wrestling-arena-playgama.zip` is the canonical archive; `wrestling-arena-playgama-sdk.zip` is an identical compatibility copy.

## Platform targets

This project targets **Playgama** and **CrazyGames** with platform-specific adapters. The CrazyGames adapter initializes the official HTML5 SDK v3 before gameplay, uses the CrazyGames Data Module for career/tournament progress, respects the platform mute setting, and reports loading plus gameplay start/stop events. When the CrazyGames SDK reports a disabled environment, startup falls back to Playgama Bridge. CrazyGames builds do not request Playgama interstitial ads.

Combat, interface, and short result-jingle audio uses Kenney CC0 assets documented in [public/audio/CREDITS.txt](public/audio/CREDITS.txt). Playback is lazy and pooled, the mute preference is stored separately as `wrestlingArenaMuted`, and user mute remains independent from platform audio settings. No background music is included.

## Original content

All characters, names, visuals, sounds, and branding should remain original. Do not use third-party wrestling promotions, logos, likenesses, or unlicensed music.

## Development workflow

Run `npm test`, syntax-check the JavaScript entry points with `node --check`, and use `npm run package` for Playgama or `npm run package:crazygames` for a CrazyGames ZIP. Test the final archive with each platform's preview/QA tools before submission; local preview cannot validate a live platform account or ad inventory.
