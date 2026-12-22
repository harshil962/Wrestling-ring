# Wrestling Arena

An original browser-based 3D arcade wrestling game built with **JavaScript, Three.js, and Vite**.

## Playable features

- Responsive 3D wrestling ring, stadium lighting, and procedural crowd
- Two original wrestlers: Blue Thunder (player) and Red Titan (AI opponent)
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

Attacks and dodges consume stamina. Holding block drains stamina; stamina recovers when you stop blocking. If stamina is empty, rest briefly before attacking again.
| Dodge | Space | DODGE |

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

The Vite build uses relative asset paths for static HTML5 hosting. Put the generated `dist/` contents at the ZIP root so `index.html` is at the root.

## Platform targets

This project targets **Playgama** and **CrazyGames**. Before submission, integrate and test each platform's current SDK/bridge lifecycle, audio mute/pause behavior, save support where applicable, device support, archive limits, and QA process. Keep platform adapters separate from the shared game engine.

Do not add external advertising. Use only platform-approved monetization integrations if/when the game is eligible.

## Original content

All characters, names, visuals, sounds, and branding should remain original. Do not use third-party wrestling promotions, logos, likenesses, or unlicensed music.

## Development workflow

After each milestone, inspect the changed files, run the local preview, test desktop/mobile/tablet controls, run `npm run build`, and fix issues before continuing.
