# RNSIT MUNSoc Website

Official website for **RNSIT Model United Nations Society (RNSIT MUNSoc)**, RNS Institute of Technology, Bengaluru.

Built as an unconventional, motion- and shader-heavy frontend experience featuring a persistent touchable UN bas-relief Venetian plaster canvas, a sequential 193-flag WebGL preloader, scroll-choreographed event cards, a scroll-pinned journey carousel, an infinite draggable photo archive, and a layered stamp & engraved-globe footer.

---

## Tech Stack

| Layer | Technology | Version | Purpose |
| --- | --- | --- | --- |
| **Framework** | [React](https://react.dev/) | `^19.0.0` | Component architecture & UI state |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `^5.7.2` | Strict type safety (`strict: true`) |
| **Build Tool** | [Vite](https://vite.dev/) | `^6.0.0` | Fast HMR dev server & production bundling (`@/` alias) |
| **WebGL / Shaders** | [Three.js](https://threejs.org/) | `^0.172.0` | Persistent UN bas-relief shader background, 193-flag 2D particle preloader & curved WebGL event plates |
| **Scroll Choreography** | [GSAP](https://gsap.com/) + `@gsap/react` | `^3.12.7` | Preloader sequencing & timeline easing |
| **Smooth Scrolling** | [Lenis](https://lenis.darkroom.engineering/) | `^1.1.18` | Inertia-smoothed vertical page scroll |
| **UI Motion** | [Motion](https://motion.dev/) (`motion/react`) | `^15.0.3` | 2D infinite drag/scroll masonry gallery overlay & smooth spring interactions |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.96.0` | Crisp minimal interface icons |
| **Styling** | Custom CSS (`tokens.css` & `global.css`) | CSS3 | Design tokens, Venetian plaster theme, fluid `clamp()` typography & responsive layouts |
| **Utilities** | `class-variance-authority`, `clsx`, `tailwind-merge` | — | Scoped component variant helpers (`cn` in `src/lib/utils.ts`) |

### Typography
- **Display Serif:** `Cormorant Garamond`
- **Primary Sans:** `Bricolage Grotesque`
- **Editorial Mono:** `JetBrains Mono`

---

## Key Features

- **Touchable UN Bas-Relief Background:** Custom GLSL shaders multiplying crisp UN General Assembly relief maps onto warm `#b69e86` Venetian lime plaster with cursor/touch reveal and ambient breathing relief.
- **Sequential 193-Flag Preloader:** Flat 2D WebGL animation assembling the RNSIT MUNSoc wordmark letter by letter from national flags before docking cleanly into the top-left header.
- **Hero & Curved Event Showcase:** Scroll-driven horizontal showcase for **RNSMUN'26**, **Nexus 3.0**, **Atlas**, and **Plastic-Free Kadalekayi Parishe 2026** with hand-drawn diplomatic emblems between cards (Scales of Justice, UN Globe, Charter Book, Olive Sprig).
- **Scroll-Pinned About & Journey Carousel:** Static pinned editorial **About** column alongside a horizontal scroll-driven **2023—2026** photo journey carousel.
- **Infinite Gallery + Full-Mode Draggable Wall:** Clean uniform `4:3` landing strip powered exclusively by curated Drive photography, plus a full-screen 2D auto-drifting parallax masonry gallery (`src/components/ui/infinite-drag-scroll.tsx`) with a blurred plaster single-image lightbox.
- **Layered Stamps & Engraved UN Globe Eyes Footer:** Pinned quote stage with dual under/over distressed rubber stamps, cursor-tracking olive-laurel UN globe eyes, social/email links, and a blueprint-inspectable wordmark.
- **Pages:** Clean 3-item navigation (**Events**, **Team**, **Resources**).

---

## Project Structure

```text
├── public/
│   ├── flags/                # 193 UN member flag atlas
│   ├── photos/
│   │   ├── drive/            # Curated Google Drive event & meeting photography
│   │   └── journey/          # 2023—2026 About carousel photos
│   └── reliefs/              # Venetian plaster & UN assembly bas-relief textures
├── src/
│   ├── components/
│   │   ├── ui/               # Infinite drag/scroll gallery primitive
│   │   ├── AboutSection.tsx
│   │   ├── ContactSection.tsx
│   │   ├── CurvedEventsCanvas.tsx
│   │   ├── DualCursor.tsx
│   │   ├── EventsPage.tsx
│   │   ├── GallerySection.tsx
│   │   ├── HeroEventsShowcase.tsx
│   │   ├── ParticlePreloader.tsx
│   │   ├── ResourcesPage.tsx
│   │   ├── TeamPage.tsx
│   │   └── UnEngravedEyes.tsx
│   ├── data/societyData.ts   # Event metadata, milestones, wings & gallery manifest
│   ├── lib/utils.ts          # `cn()` class utility
│   ├── styles/               # `tokens.css` & `global.css`
│   ├── webgl/                # Relief engine, custom GLSL shaders & logo sampler
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Type-check & build for production
npm run build

# Preview production build locally
npm run preview
```

---

## Branch Workflow

- `main` — stable production baseline
- `Shriyanshu` — active feature & experiment branch (branched from `main`); changes are reviewed and merged back into `main` when approved.

---

## Contact

- **Instagram:** [@rnsit.mun](https://www.instagram.com/rnsit.mun/)
- **LinkedIn:** [RNSIT MUN Society](https://www.linkedin.com/company/rnsit-mun-society)
- **Email:** [mun@rnsit.ac.in](mailto:mun@rnsit.ac.in)
