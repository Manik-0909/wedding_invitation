import './styles/tokens.css';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

import {
  downloadEventIcs,
  getGuestName,
  Lang,
  TRANSLATIONS
} from './data/content';
import { SoundEngine } from './audio/soundEngine';
import { RoyalWorld } from './three/world';
import { NamesParticleMorph } from './ui/namesParticles';
import { initBaraatCartoonStage } from './ui/cartoonStage';
import {
  initCountdown,
  initCursorAndMagnetics,
  initGalleryCarousel,
  initGoldSparkTrail,
  initParallax,
  initTiltCards,
  shareInvitation,
  showRoyalToast
} from './ui/interactions';

gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText);
// Prevent iOS Safari & WhatsApp in-app browser address-bar resize jumps
ScrollTrigger.config({ ignoreMobileResize: true });

const silkEase = CustomEase.create('silk', '0.22, 1, 0.36, 1');
const royalGateEase = CustomEase.create('royalGate', '0.42, 0, 0.14, 1');

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

async function bootstrap(): Promise<void> {
  let currentLang: Lang = 'en';
  const guestName = getGuestName();

  // Personalise Gates header if ?guest= is present
  const guestBadge = document.getElementById('gates-guest-badge');
  if (guestName && guestBadge) {
    guestBadge.textContent = `Especially for ${guestName}`;
    guestBadge.hidden = false;
  }

  // Sound engine (muted until first tap)
  const btnSound = document.getElementById('btn-sound');
  const soundLabel = document.getElementById('sound-label');
  const sound = new SoundEngine((playing) => {
    btnSound?.classList.toggle('is-playing', playing);
    btnSound?.classList.toggle('is-active', playing);
    btnSound?.setAttribute('aria-pressed', String(playing));
    if (soundLabel) {
      soundLabel.textContent = TRANSLATIONS[currentLang][playing ? 'soundOn' : 'soundOff'];
    }
  });

  // ── SCENE 0: LOADER ANIMATION & REAL PRELOAD PROGRESS ──
  const loader = document.getElementById('loader')!;
  const barFill = document.getElementById('loader-bar-fill')!;
  const percentEl = document.getElementById('loader-percent')!;
  const flameEl = document.getElementById('loader-flame')!;
  const archPaths = document.querySelectorAll<SVGGeometryElement>('#loader-monogram .arch-draw');
  const loaderLetters = document.getElementById('loader-letters');
  const loaderShweman = document.getElementById('loader-shweman');

  archPaths.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = `${len}`;
  });

  const setProgress = (pct: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(pct)));
    barFill.style.width = `${clamped}%`;
    percentEl.textContent = `${clamped}%`;
  };

  // Draw the Mughal arch monogram + SHWEMAN logo smoothly while preloading fonts & 3D scene
  gsap.to(archPaths, {
    strokeDashoffset: 0,
    duration: 1.45,
    stagger: 0.16,
    ease: silkEase
  });
  if (loaderLetters) {
    gsap.to(loaderLetters, { opacity: 1, duration: 0.9, delay: 0.6, ease: 'power2.out' });
  }
  if (loaderShweman) {
    gsap.to(loaderShweman, { opacity: 1, duration: 0.9, delay: 0.85, ease: 'power2.out' });
  }

  setProgress(18);

  // Initialize 3D Royal World or graceful static fallback
  let world: RoyalWorld | null = null;
  const webglCanvas = document.getElementById('webgl-canvas') as HTMLCanvasElement;
  if (hasWebGL()) {
    try {
      world = new RoyalWorld(webglCanvas);
      setProgress(58);
    } catch {
      document.body.classList.add('no-webgl');
    }
  } else {
    document.body.classList.add('no-webgl');
  }

  // Wait for editorial fonts
  if ('fonts' in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1400))
      ]);
    } catch {
      // ignore
    }
  }
  setProgress(86);

  // Ignite tiny diya flame on top of the monogram arch
  flameEl.classList.add('is-lit');
  await new Promise((r) => setTimeout(r, 420));
  setProgress(100);
  await new Promise((r) => setTimeout(r, 380));

  // Trigger subtle gold liquid-ripple fade as Loader clears into Scene 1 (The Gates)
  if (world) {
    gsap.fromTo(
      world.state,
      { ripple: 0.9 },
      { ripple: 0, duration: 1.2, ease: 'power2.out' }
    );
  }
  loader.classList.add('is-done');
  document.getElementById('top-nav')?.classList.add('is-visible');

  // Choreographed opening-credits reveal of the Gates HUD
  gsap.from('.gates-eyebrow, .gates-guest-badge:not([hidden]), .gates-subtitle, .door-tap-whisper, .gates-footer', {
    y: 26,
    opacity: 0,
    duration: 1.25,
    stagger: 0.14,
    delay: 0.15,
    ease: silkEase,
    clearProps: 'transform'
  });

  // ── INTERACTIONS, TOUCH GOLD SPARKS & PARALLAX ──
  initCursorAndMagnetics(sound);
  initTiltCards();
  initGalleryCarousel();
  initCountdown();
  const sparkTrail = initGoldSparkTrail();
  initParallax((nx, ny) => world?.setParallax(nx, ny));

  const namesCanvas = document.getElementById('names-particle-canvas') as HTMLCanvasElement | null;
  const namesMorph = namesCanvas ? new NamesParticleMorph(namesCanvas) : null;

  // Language toggle (English / हिंदी)
  const btnLang = document.getElementById('btn-lang');
  const applyLanguage = (lang: Lang) => {
    currentLang = lang;
    const dict = TRANSLATIONS[lang];
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n!;
      if (dict[key]) {
        el.innerHTML = dict[key];
      }
    });
    if (btnLang) btnLang.textContent = lang === 'en' ? 'हिंदी' : 'EN';
    if (soundLabel) {
      soundLabel.textContent = dict[sound.isEnabled() ? 'soundOn' : 'soundOff'];
    }
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  };

  btnLang?.addEventListener('click', () => {
    sound.playTick();
    applyLanguage(currentLang === 'en' ? 'hi' : 'en');
  });

  btnSound?.addEventListener('click', () => sound.toggle());
  document.getElementById('btn-share')?.addEventListener('click', () => shareInvitation(guestName));
  document.getElementById('btn-share-finale')?.addEventListener('click', () => shareInvitation(guestName));

  // Calendar .ics download buttons with luxury toast feedback
  document.querySelectorAll<HTMLButtonElement>('.js-add-cal').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.cal;
      if (key) {
        downloadEventIcs(key);
        showRoyalToast(currentLang === 'hi' ? 'कार्यक्रम कैलेंडर में सहेजा गया ✦' : 'Event saved to your calendar ✦');
      }
    });
  });

  // ── LENIS + GSAP SCROLLTRIGGER SETUP (Unlocked after Gates open) ──
  let lenis: Lenis | null = null;
  let experienceUnlocked = false;

  const unlockScrollExperience = () => {
    if (experienceUnlocked) return;
    experienceUnlocked = true;

    document.body.classList.remove('scroll-locked');
    document.getElementById('gates-hud')?.classList.add('is-hidden');
    document.getElementById('experience')?.classList.add('is-unlocked');
    const scrollCue = document.getElementById('scroll-cue');
    scrollCue?.classList.add('is-visible');

    if (world) {
      world.state.mode = 'scroll';
      world.state.doorOpen = 1;
      world.state.dollyT = 1;
    }

    // Wire Lenis smooth inertial scroll into GSAP ScrollTrigger
    // Native momentum touch scroll is preserved on mobile (syncTouch: false) for 60fps feel
    lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false
    });

    // Smooth one-thumb mobile dock & top-brand navigation via Lenis
    document.querySelectorAll<HTMLAnchorElement>('.dock-link, .nav-brand').forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        const targetEl = document.querySelector<HTMLElement>(href);
        if (!targetEl) return;
        e.preventDefault();
        sound.playTick();
        if ('vibrate' in navigator) navigator.vibrate(12);
        if (lenis) {
          lenis.scrollTo(targetEl, { offset: -20, duration: 1.2 });
        } else {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    lenis.on('scroll', () => {
      ScrollTrigger.update();
      if (scrollCue && window.scrollY > 120) {
        scrollCue.classList.remove('is-visible');
      }
    });

    gsap.ticker.add((time) => {
      lenis?.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    setupScrollChoreography(world, namesMorph, sound);
    initBaraatCartoonStage(sound, () => {
      world?.triggerExtraFirework();
      sparkTrail.burst(window.innerWidth / 2, window.innerHeight * 0.45, 34);
    });
    ScrollTrigger.refresh();
  };

  // ── SCENE 1: THE GATES — DIRECT TAP/CLICK ON DOORS TO OPEN (5-SECOND FILM SEQUENCE) ──
  const doorHotspot = document.getElementById('door-tap-hotspot');
  const btnSkip = document.getElementById('btn-skip');
  let isOpening = false;

  const runGatesOpeningSequence = (tapX = window.innerWidth / 2, tapY = window.innerHeight / 2) => {
    if (isOpening || experienceUnlocked) return;
    isOpening = true;

    sparkTrail.burst(tapX, tapY, 28);

    // Haptic buzz on mobile + deep gate boom, temple bell & Raag Yaman royal score
    if ('vibrate' in navigator) {
      navigator.vibrate([35, 60, 25]);
    }
    sound.playGateSequence();

    const gatesHud = document.getElementById('gates-hud');
    if (gatesHud) {
      gsap.to(gatesHud, {
        opacity: 0,
        duration: 0.9,
        ease: 'power2.out',
        onComplete: () => gatesHud.classList.add('is-hidden')
      });
    }

    if (!world) {
      setTimeout(unlockScrollExperience, 600);
      return;
    }

    world.setGatesHover(false);
    world.state.mode = 'gates-opening';
    const tl = gsap.timeline({
      onComplete: () => {
        unlockScrollExperience();
      }
    });

    // 0.0s–0.45s: Heavy iron ring handles tremble
    tl.to(
      [world.gates.leftRing.rotation, world.gates.rightRing.rotation],
      {
        x: 0.28,
        z: 0.12,
        duration: 0.09,
        repeat: 4,
        yoyo: true,
        ease: 'sine.inOut'
      },
      0
    );

    // 0.35s–3.5s: Massive double palace doors swing open with heavy royal inertia
    tl.to(
      world.state,
      {
        doorOpen: 1,
        duration: 3.15,
        ease: royalGateEase
      },
      0.35
    );

    // 1.1s–3.6s: Volumetric bloom spikes, chromatic shimmer, gold dust & marigold petals surge
    tl.to(
      world.state,
      {
        bloomBoost: 0.68,
        chromaticBoost: 0.0028,
        dustSurge: 1.0,
        duration: 1.6,
        ease: 'power2.inOut'
      },
      1.1
    );
    tl.to(
      world.state,
      {
        bloomBoost: 0.06,
        chromaticBoost: 0,
        dustSurge: 0.0,
        duration: 1.8,
        ease: 'power2.out'
      },
      2.8
    );

    // 1.9s–5.0s: Camera dollies majestically through the open palace doorway into the Courtyard
    tl.to(
      world.state,
      {
        dollyT: 1,
        duration: 3.1,
        ease: silkEase
      },
      1.9
    );
  };

  // Trigger door opening when tapping the centered door-handles whisper hotspot
  doorHotspot?.addEventListener('click', (e) => {
    e.stopPropagation();
    runGatesOpeningSequence(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2);
  });

  // Direct 3D Raycast click/tap anywhere on the Palace Doors (plus generous center zone on mobile)
  const handleDoorPointerClick = (e: MouseEvent) => {
    if (isOpening || experienceUnlocked) return;
    const target = e.target as HTMLElement | null;
    // Ignore clicks on top nav controls or skip link
    if (target?.closest('.top-nav') || target?.closest('#btn-skip')) return;
    const inCenterMobileZone =
      window.innerWidth <= 768 &&
      e.clientY > window.innerHeight * 0.22 &&
      e.clientY < window.innerHeight * 0.84;
    if (!world || world.hitTestGates(e.clientX, e.clientY) || inCenterMobileZone) {
      runGatesOpeningSequence(e.clientX, e.clientY);
    }
  };
  window.addEventListener('click', handleDoorPointerClick);

  // Subtle golden glow & pointer cursor when hovering directly over the 3D Palace Doors
  window.addEventListener('mousemove', (e) => {
    if (!world || world.state.mode !== 'gates-idle') return;
    const hit = world.hitTestGates(e.clientX, e.clientY);
    world.setGatesHover(hit);
    document.body.classList.toggle('is-door-hover', hit);
  });

  btnSkip?.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlockAndStart();
    sound.playTick();
    unlockScrollExperience();
  });

  // Grand Finale: tapping the glowing M ✦ S royal seal launches an extra golden firework + bell chime
  document.getElementById('btn-finale-firework')?.addEventListener('click', (e) => {
    const ev = e as MouseEvent;
    world?.triggerExtraFirework();
    sound.playBell();
    sparkTrail.burst(ev.clientX || window.innerWidth / 2, ev.clientY || window.innerHeight / 2, 26);
    if ('vibrate' in navigator) navigator.vibrate(20);
  });
}

function setupScrollChoreography(
  world: RoyalWorld | null,
  namesMorph: NamesParticleMorph | null,
  sound: SoundEngine
): void {
  const experienceEl = document.getElementById('experience');
  if (!experienceEl) return;

  // 1. Continuous 3D Camera Spline Scrub + Top Gold Hairline Progress Bar
  const progressBar = document.getElementById('scroll-progress-bar');
  const chapterPill = document.getElementById('chapter-pill');
  const chapterNum = document.getElementById('chapter-num');
  const chapterName = document.getElementById('chapter-name');

  if (chapterPill) chapterPill.classList.add('is-visible');

  ScrollTrigger.create({
    trigger: experienceEl,
    start: 'top top',
    end: 'bottom bottom',
    scrub: 1.1,
    onUpdate: (self) => {
      if (world) {
        world.state.scrollProgress = self.progress;
        // Subtle velocity-reactive gold dust shimmer as guest scrolls
        const velBoost = Math.min(0.28, Math.abs(self.getVelocity()) / 4200);
        world.state.dustSurge = Math.max(world.state.dustSurge * 0.9, velBoost);
      }
      if (progressBar) {
        progressBar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      }
    }
  });

  // Update discreet floating chapter pill as guest scrolls through each scene
  const chapters: { id: string; num: string; label: string }[] = [
    { id: 'scene-courtyard', num: '01', label: 'Blessings' },
    { id: 'scene-invitation', num: '02', label: 'Invitation' },
    { id: 'scene-names', num: '03', label: 'The Union' },
    { id: 'scene-timeline', num: '04', label: 'Moments' },
    { id: 'scene-gallery', num: '05', label: 'Portraits' },
    { id: 'scene-countdown', num: '06', label: 'The Hour' },
    { id: 'scene-finale', num: '07', label: 'R.S.V.P.' }
  ];
  const dockLinks = document.querySelectorAll<HTMLAnchorElement>('.dock-link');
  const setChapterActive = (ch: { id: string; num: string; label: string }) => {
    if (chapterNum) chapterNum.textContent = ch.num;
    if (chapterName) chapterName.textContent = ch.label;
    dockLinks.forEach((link) => {
      link.classList.toggle('is-current', link.getAttribute('href') === `#${ch.id}`);
    });
  };

  chapters.forEach((ch) => {
    const sec = document.getElementById(ch.id);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 55%',
      end: 'bottom 55%',
      onEnter: () => setChapterActive(ch),
      onEnterBack: () => setChapterActive(ch)
    });
  });

  // 1b. Choreographed Editorial Section Meta Hairline Draw (01 — 07)
  document.querySelectorAll<HTMLElement>('.section-meta').forEach((meta) => {
    const rule = meta.querySelector('.section-rule');
    const items = meta.querySelectorAll('.section-index, .section-kicker');
    if (rule) {
      gsap.from(rule, {
        scaleX: 0,
        duration: 1.0,
        ease: silkEase,
        scrollTrigger: { trigger: meta, start: 'top 86%', once: true }
      });
    }
    gsap.from(items, {
      y: 16,
      opacity: 0,
      duration: 0.9,
      stagger: 0.1,
      ease: silkEase,
      scrollTrigger: { trigger: meta, start: 'top 86%', once: true }
    });
  });

  // 1c. Staggered Portrait Frames Entrance in Scene 5 (Gallery)
  gsap.from('.arch-frame', {
    y: 36,
    opacity: 0,
    duration: 1.05,
    stagger: 0.12,
    ease: silkEase,
    scrollTrigger: { trigger: '#scene-gallery', start: 'top 78%', once: true }
  });

  // 1d. Liquid-Gold Hairline Divider Draw Across All Cards
  document.querySelectorAll<HTMLElement>('.hairline-divider').forEach((div) => {
    gsap.from(div, {
      scaleX: 0,
      opacity: 0,
      duration: 1.1,
      ease: silkEase,
      scrollTrigger: { trigger: div, start: 'top 86%', once: true }
    });
  });

  // 2. Masked SplitText Line Reveals across Courtyard & Invitation
  document.querySelectorAll<HTMLElement>('.split-reveal').forEach((el) => {
    try {
      const split = new SplitText(el, { type: 'lines', mask: 'lines' });
      gsap.from(split.lines, {
        yPercent: 115,
        opacity: 0,
        duration: 1.15,
        stagger: 0.11,
        ease: 'expo.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true
        }
      });
    } catch {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 84%', once: true }
      });
    }
  });

  // 2b. Self-drawing Gold Line-Art Ganesha in Scene 2 (Courtyard)
  const ganeshaPaths = document.querySelectorAll<SVGGeometryElement>('.ganesha-emblem path');
  if (ganeshaPaths.length > 0) {
    ganeshaPaths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    gsap.to(ganeshaPaths, {
      strokeDashoffset: 0,
      duration: 1.9,
      stagger: 0.14,
      ease: silkEase,
      scrollTrigger: {
        trigger: '#scene-courtyard',
        start: 'top 76%',
        once: true
      }
    });
  }

  // 2c. Gentle Vertical Parallax on Jharokha Card (Scene 3 — stays strictly centered, no scale overflow)
  const jharokhaCard = document.querySelector('.jharokha-card');
  if (jharokhaCard) {
    gsap.fromTo(
      jharokhaCard,
      { y: 28 },
      {
        y: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: '#scene-invitation',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.9
        }
      }
    );
  }

  // 3. Scene 4: The Names — Particle-to-Text Morph + Foil Sweep + Calligraphic Underline + Parallax
  const namesSection = document.getElementById('scene-names');
  const namesLockup = document.getElementById('names-lockup');
  const nameManik = document.getElementById('name-manik');
  const nameShweta = document.getElementById('name-shweta');
  const shubhUnderline = document.getElementById('shubh-underline') as unknown as SVGPathElement | null;
  let shubhLen = 210;
  if (shubhUnderline) {
    shubhLen = shubhUnderline.getTotalLength();
    shubhUnderline.style.strokeDasharray = `${shubhLen}`;
    shubhUnderline.style.strokeDashoffset = `${shubhLen}`;
  }

  if (namesSection && namesLockup) {
    ScrollTrigger.create({
      trigger: namesSection,
      start: 'top 85%',
      end: 'bottom 20%',
      scrub: true,
      onEnter: () => namesMorph?.start(),
      onEnterBack: () => namesMorph?.start(),
      onLeave: () => namesMorph?.stop(),
      onLeaveBack: () => namesMorph?.stop(),
      onUpdate: (self) => {
        const p = self.progress;
        namesMorph?.setProgress(p);

        // Reveal gold-foil typography as particles converge
        const textAlpha = gsap.utils.clamp(0, 1, (p - 0.14) / 0.3);
        const scale = 1.07 - textAlpha * 0.07;
        gsap.set(namesLockup, { opacity: Math.max(0.12, textAlpha), scale });
        namesLockup.style.setProperty('--foil-pos', `${(18 + p * 68).toFixed(1)}%`);

        // Subtle horizontal editorial parallax on desktop only (keeps mobile names dead-centered)
        const drift = window.innerWidth > 640 ? (p - 0.5) * 16 : 0;
        if (nameManik) gsap.set(nameManik, { x: -drift });
        if (nameShweta) gsap.set(nameShweta, { x: drift });

        // Calligraphic gold stroke draws beneath "शुभ विवाह" + gentle Devanagari letter-spacing breath
        if (shubhUnderline) {
          const drawP = gsap.utils.clamp(0, 1, (p - 0.32) / 0.35);
          shubhUnderline.style.strokeDashoffset = `${(shubhLen * (1 - drawP)).toFixed(1)}`;
        }
        const shubhText = document.getElementById('shubh-vivah');
        if (shubhText) {
          shubhText.style.letterSpacing = `${(0.1 + p * 0.12).toFixed(3)}em`;
        }
      }
    });
  }

  // 4. Scene 5: Golden Moments — Continuous Vertical Gold Thread SVG Draw + Staggered Card Entrances
  const thread = document.getElementById('timeline-gold-thread') as unknown as SVGLineElement | null;
  const timelineShell = document.querySelector('.timeline-shell');
  if (thread && timelineShell) {
    const length = 1000;
    thread.style.strokeDasharray = `${length}`;
    thread.style.strokeDashoffset = `${length}`;

    gsap.to(thread, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: timelineShell,
        start: 'top 72%',
        end: 'bottom 65%',
        scrub: 0.6
      }
    });
  }

  // Moment blocks: fill giant outlined numerals with gold + draw line-art icons + silk card & numeral rise
  document.querySelectorAll<HTMLElement>('.moment-block').forEach((block) => {
    const numeral = block.querySelector('.moment-numeral');
    if (numeral) {
      gsap.from(numeral, {
        y: 28,
        opacity: 0,
        duration: 1.05,
        ease: silkEase,
        scrollTrigger: { trigger: block, start: 'top 82%', once: true }
      });
    }

    const card = block.querySelector('.moment-card');
    if (card) {
      gsap.from(card, {
        y: 44,
        opacity: 0,
        scale: 0.97,
        duration: 1.15,
        ease: silkEase,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: block,
          start: 'top 80%',
          once: true
        }
      });
    }

    ScrollTrigger.create({
      trigger: block,
      start: 'top 72%',
      onEnter: () => {
        block.classList.add('is-active');
        // Barat block: subtle dhol thump + gold dust surge!
        if (block.dataset.eventId === 'barat') {
          sound.playDhol();
          if (world) {
            gsap.fromTo(
              world.state,
              { dustSurge: 0.65, bloomBoost: 0.25 },
              { dustSurge: 0, bloomBoost: 0, duration: 2.2, ease: 'power2.out' }
            );
          }
        }
      }
    });
  });

  // 5. Scene 6: Countdown Staggered Column Entrance
  gsap.from('.count-unit', {
    y: 34,
    opacity: 0,
    duration: 1.05,
    stagger: 0.1,
    ease: silkEase,
    scrollTrigger: {
      trigger: '#countdown-grid',
      start: 'top 82%',
      once: true
    }
  });

  // 6. Scene 7: Grand Finale Staggered Rise + Gold Liquid-Ripple Pulse
  gsap.from('.finale-card > *', {
    y: 28,
    opacity: 0,
    duration: 1.1,
    stagger: 0.1,
    ease: silkEase,
    scrollTrigger: {
      trigger: '.finale-card',
      start: 'top 80%',
      once: true
    }
  });

  // Subtle gold liquid-ripple transition pulse when entering Grand Finale
  const finaleSection = document.getElementById('scene-finale');
  if (finaleSection && world) {
    ScrollTrigger.create({
      trigger: finaleSection,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        sound.playBell();
        gsap.fromTo(
          world.state,
          { ripple: 0.65, chromaticBoost: 0.002 },
          { ripple: 0, chromaticBoost: 0, duration: 1.4, ease: 'power2.out' }
        );
      }
    });
  }
}

bootstrap();
