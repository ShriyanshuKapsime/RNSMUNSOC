import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { loadAndSampleLogo, type SampledLogoData } from "./webgl/logoSampler";
import { ReliefFieldEngine, type ChamberPageId } from "./webgl/ReliefFieldEngine";
import { ParticlePreloader } from "./components/ParticlePreloader";
import { DualCursor } from "./components/DualCursor";
import { ArchivalScrollRail } from "./components/ArchivalScrollRail";
import { ArchivalDivider } from "./components/ArchivalDivider";
import { HeroEventsShowcase } from "./components/HeroEventsShowcase";
import { AboutSection } from "./components/AboutSection";
import { GallerySection } from "./components/GallerySection";
import { ContactSection } from "./components/ContactSection";
import { EventsPage } from "./components/EventsPage";
import { TeamPage } from "./components/TeamPage";
import { ResourcesPage } from "./components/ResourcesPage";

gsap.registerPlugin(ScrollTrigger);

type SiteView = "home" | "events" | "team" | "resources";

/** EXACTLY 3 navbar items as requested: Events, Team, Resources */
const NAV_ITEMS: Array<{ id: Exclude<SiteView, "home">; label: string; chamber: ChamberPageId }> = [
  { id: "events", label: "Events", chamber: "security" },
  { id: "team", label: "Team", chamber: "secretariat" },
  { id: "resources", label: "Resources", chamber: "assembly" },
];

export function App() {
  const webglContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ReliefFieldEngine | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const dockRef = useRef<HTMLAnchorElement | null>(null);
  const pendingSectionRef = useRef<string | null>(null);

  const [logoData, setLogoData] = useState<SampledLogoData | null>(null);
  const [view, setView] = useState<SiteView>("home");
  const [preloaderActive, setPreloaderActive] = useState(true);
  const [isPageTransition, setIsPageTransition] = useState(false);
  const [dockVisible, setDockVisible] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // 1. Sample 14,000 exact pixel particles from the theme-harmonized RNSIT MUNSoc logo
  useEffect(() => {
    let cancelled = false;
    loadAndSampleLogo("/rnsit-munsoc-logo-theme.png", 14000)
      .then((data) => {
        if (!cancelled) setLogoData(data);
      })
      .catch((err) => {
        console.error("Logo sampling error:", err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Mount persistent full-viewport touchable UN plaster bas-relief background engine
  useEffect(() => {
    if (!webglContainerRef.current) return;
    const engine = new ReliefFieldEngine(webglContainerRef.current);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // 3. Smooth Lenis scroll synced tightly to GSAP ScrollTrigger & WebGL relief engine
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.15,
      smoothWheel: !reducedMotion,
      touchMultiplier: 1.25,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ({ scroll, progress }: { scroll: number; progress: number }) => {
      engineRef.current?.setScrollProgress(progress);
      setHeaderScrolled(scroll > 36);
      ScrollTrigger.update();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock scrolling while preloader or gallery lightbox is active
  useEffect(() => {
    const locked = preloaderActive || lightboxOpen;
    document.documentElement.classList.toggle("is-preloading", preloaderActive);
    document.documentElement.classList.toggle("is-modal-open", lightboxOpen);
    if (!lenisRef.current) return;
    if (locked) lenisRef.current.stop();
    else lenisRef.current.start();
    return () => {
      document.documentElement.classList.remove("is-preloading");
      document.documentElement.classList.remove("is-modal-open");
    };
  }, [preloaderActive, lightboxOpen]);

  const handleRevealStart = useCallback(() => {
    engineRef.current?.triggerOpeningBreath();
  }, []);

  const handleDockComplete = useCallback(() => {
    setDockVisible(true);
    setPreloaderActive(false);

    if (pendingSectionRef.current) {
      const targetId = pendingSectionRef.current;
      pendingSectionRef.current = null;
      window.requestAnimationFrame(() => {
        const el = document.querySelector(targetId);
        if (el && lenisRef.current) {
          lenisRef.current.scrollTo(el as HTMLElement, { immediate: true });
        }
      });
    }
  }, []);

  const transitionToView = useCallback(
    (nextView: SiteView, chamber: ChamberPageId = "assembly", targetSelector?: string) => {
      if (preloaderActive) return;
      if (nextView === view && !targetSelector) {
        lenisRef.current?.scrollTo(0, { duration: 0.9 });
        return;
      }

      pendingSectionRef.current = targetSelector ?? null;
      setDockVisible(false);
      setIsPageTransition(true);
      setView(nextView);
      engineRef.current?.setChamberPage(chamber);
      engineRef.current?.setScrollProgress(0);
      setHeaderScrolled(false);
      window.scrollTo(0, 0);
      lenisRef.current?.scrollTo(0, { immediate: true });
      setPreloaderActive(true);
    },
    [preloaderActive, view]
  );

  const scrollToSection = useCallback(
    (selector: string) => {
      if (preloaderActive) return;
      if (view !== "home") {
        transitionToView("home", "assembly", selector);
        return;
      }
      const el = document.querySelector(selector);
      if (el && lenisRef.current) {
        lenisRef.current.scrollTo(el as HTMLElement, { duration: 1.05 });
      }
    },
    [preloaderActive, transitionToView, view]
  );

  const replayPreloader = useCallback(() => {
    if (preloaderActive) return;
    pendingSectionRef.current = null;
    setDockVisible(false);
    setIsPageTransition(false);
    setPreloaderActive(true);
  }, [preloaderActive]);

  return (
    <>
      {/* Persistent full-viewport touchable UN plaster bas-relief background */}
      <div ref={webglContainerRef} className="relief-webgl" />

      {/* Minimal Header: Docked Top-Left RNSIT MUNSoc Logo + EXACTLY 3 Pages (Events, Team, Resources) */}
      <header className={`chamber-header ${headerScrolled ? "chamber-header--scrolled" : ""}`}>
        <a
          ref={dockRef}
          href="#top"
          aria-label="RNSIT MUNSoc Home"
          className={`brand-dock ${dockVisible ? "brand-dock--visible" : "brand-dock--hidden"}`}
          onClick={(e) => {
            e.preventDefault();
            transitionToView("home", "assembly");
          }}
        >
          <img
            src="/rnsit-munsoc-logo-theme.png"
            alt="RNSIT MUNSoc"
            className="brand-dock__img"
          />
        </a>

        <nav className="chamber-nav" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chamber-nav__btn"
              aria-current={view === item.id ? "page" : undefined}
              onClick={() => transitionToView(item.id, item.chamber)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content Layer (wrappers keep pointer-events: none so plaster stays live!) */}
      <main id="top" className="site-main">
        {view === "home" && (
          <>
            <HeroEventsShowcase
              visible={!preloaderActive}
              onOpenEventsPage={() => transitionToView("events", "security")}
              onSkipToAbout={() => scrollToSection("#about")}
            />
            <ArchivalDivider label="Chronicle" code="I" accent="smoked" />
            <AboutSection />
            <ArchivalDivider label="Archive" code="II" accent="violet" />
            <GallerySection onLightboxChange={setLightboxOpen} />
            <ArchivalDivider label="Dispatch" code="III" accent="smoked" />
            <ContactSection />
          </>
        )}
        {view === "events" && (
          <EventsPage
            onBackHome={() => transitionToView("home", "assembly")}
            onReplayPreloader={replayPreloader}
          />
        )}
        {view === "team" && (
          <TeamPage
            onBackHome={() => transitionToView("home", "assembly")}
            onReplayPreloader={replayPreloader}
          />
        )}
        {view === "resources" && (
          <ResourcesPage
            onBackHome={() => transitionToView("home", "assembly")}
            onReplayPreloader={replayPreloader}
          />
        )}
      </main>

      {/* Unified 193-Flag-to-Logo Preloader (refresh + replay + page transitions) */}
      <ParticlePreloader
        active={preloaderActive}
        isPageTransition={isPageTransition}
        logoData={logoData}
        dockTargetRef={dockRef}
        onRevealStart={handleRevealStart}
        onDockComplete={handleDockComplete}
      />

      {view === "home" && (
        <ArchivalScrollRail
          visible={!preloaderActive && !lightboxOpen}
          onJump={scrollToSection}
        />
      )}

      <DualCursor hideHint={preloaderActive || lightboxOpen} />
    </>
  );
}

export default App;
