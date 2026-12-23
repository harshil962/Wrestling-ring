# Wrestling Arena

An original browser-based 3D arcade wrestling game built with **JavaScript, Three.js, and Vite**.

## Playable features

- Responsive 3D wrestling ring, stadium lighting, and procedural crowd
- Two original wrestlers: Blue Thunder (player) and Red Titan (AI opponent)
- Quick Match mode plus an eight-wrestler, single-elimination Championship Tournament
- Seven original tournament rivals; CPU-only bracket bouts are simulated while you play Blue Thunder's quarterfinal, semifinal, and final
- Tournament bracket and round progress saved in browser storage so an unfinished tournament can be resumed after a refresh
- Career XP and match records are awarded after each played tournament bout
- Desktop movement with WASD or arrow keys
- Mobile/tablet movement with a virtual joystick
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

The Vite build uses relative asset paths for static HTML5 hosting. The Playgama Bridge Vite plugin loads the recommended stable SDK from its CDN and includes a local fallback in the build. Put the generated `dist/` contents at the ZIP root so `index.html` and `playgama-bridge-config.json` are at the root.

## Platform targets

This project targets **Playgama** and **CrazyGames** through Playgama Bridge. Before submission, test each platform's current SDK lifecycle, audio mute/pause behavior, save support where applicable, device support, archive limits, and QA process. Keep platform adapters separate from the shared game engine.

Do not add external advertising. Use only platform-approved monetization integrations if/when the game is eligible.

## Original content

All characters, names, visuals, sounds, and branding should remain original. Do not use third-party wrestling promotions, logos, likenesses, or unlicensed music.

## Development workflow

After each milestone, inspect the changed files, run the local preview, test desktop/mobile/tablet controls, run `npm run build`, and fix issues before continuing.
