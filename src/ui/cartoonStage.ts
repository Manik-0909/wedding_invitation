import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SoundEngine } from '../audio/soundEngine';

/**
 * 4-Act Royal Wedding Mini-Film with exact pixel-verified SVG coordinate placement:
 * Ground line = y:256 in viewBox 0 0 720 320.
 * Act I  : Groom rides sculpted white royal Marwari horse (x:95 -> x:395, stopping cleanly before Bride at x:562)
 * Act II : Face-to-face standing Groom (x:316->332) & Bride (x:404->388) exchanging Varmala garlands
 * Act III: Groom & Bride orbiting individually around the sacred Mandap fire (x:360) without overlapping the flames
 * Act IV : Decorated convertible wedding car with Bride & Groom properly seated behind windshield, pausing dead-center then driving off
 */
export function initBaraatCartoonStage(
  sound: SoundEngine,
  onCelebrate?: () => void
): void {
  const stage = document.getElementById('baraat-stage');
  const act1 = document.getElementById('act1-baraat');
  const horseGroup = document.getElementById('proper-horse-group');
  const horseBounce = document.getElementById('proper-horse-bounce');
  const tail = document.getElementById('proper-tail');
  const groomArm = document.getElementById('proper-groom-arm');
  const legF1 = document.getElementById('h-leg-f1');
  const legF2 = document.getElementById('h-leg-f2');
  const legB1 = document.getElementById('h-leg-b1');
  const legB2 = document.getElementById('h-leg-b2');

  const act2 = document.getElementById('act2-varmala');
  const varmalaGroom = document.getElementById('varmala-groom');
  const varmalaBride = document.getElementById('varmala-bride');
  const garlandGroom = document.getElementById('varmala-garland-groom');
  const garlandBride = document.getElementById('varmala-garland-bride');

  const act3 = document.getElementById('act3-mandap');
  const pheraFlame = document.getElementById('phera-flame');
  const pheraGroom = document.getElementById('phera-groom');
  const pheraBride = document.getElementById('phera-bride');

  const act4Car = document.getElementById('act4-car');
  const wheelBack = document.getElementById('car-wheel-back');
  const wheelFront = document.getElementById('car-wheel-front');

  const fireworks = document.getElementById('story-fireworks');
  const hearts = document.getElementById('story-hearts');
  const petals = document.getElementById('story-petals');
  const caption = document.getElementById('baraat-caption');
  const replayBtn = document.getElementById('btn-replay-baraat');
  const actPills = document.querySelectorAll<HTMLButtonElement>('#story-act-pills .act-pill');

  if (!stage || !act1 || !act2 || !horseGroup || !act3 || !act4Car) return;

  // Ambient twinkling stars
  gsap.to('.cartoon-stars circle', {
    opacity: 0.25,
    scale: 1.45,
    transformOrigin: 'center center',
    duration: 1.15,
    stagger: { each: 0.22, repeat: -1, yoyo: true },
    ease: 'sine.inOut'
  });

  // Gentle falling marigold & rose petals shower inside the wedding film
  if (petals) {
    gsap.set(petals, { opacity: 0.85 });
    gsap.to('#story-petals ellipse', {
      y: 215,
      x: '+=18',
      rotation: 120,
      opacity: 0,
      duration: 4.8,
      stagger: { each: 0.75, repeat: -1 },
      ease: 'none'
    });
  }

  // Flickering sacred fire in Mandap
  if (pheraFlame) {
    gsap.to(pheraFlame, {
      scaleY: 1.18,
      scaleX: 0.92,
      transformOrigin: 'bottom center',
      duration: 0.34,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });
  }

  let loopTweens: gsap.core.Tween[] = [];
  let masterTl: gsap.core.Timeline | null = null;

  const setActiveAct = (idx: number, text: string) => {
    actPills.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (caption) caption.textContent = text;
  };

  const stopLoops = () => {
    loopTweens.forEach((t) => t.kill());
    loopTweens = [];
  };

  const startHorseTrot = () => {
    stopLoops();
    if (horseBounce) {
      loopTweens.push(gsap.to(horseBounce, { y: -5, duration: 0.26, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    }
    if (tail) {
      loopTweens.push(
        gsap.to(tail, { rotation: 14, transformOrigin: '90% 15%', duration: 0.3, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      );
    }
    if (groomArm) {
      loopTweens.push(
        gsap.to(groomArm, { rotation: -18, transformOrigin: '0% 50%', duration: 0.36, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      );
    }
    if (legF1 && legB2) {
      loopTweens.push(
        gsap.to([legF1, legB2], { rotation: 20, transformOrigin: 'top center', duration: 0.26, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      );
    }
    if (legF2 && legB1) {
      loopTweens.push(
        gsap.to([legF2, legB1], { rotation: -20, transformOrigin: 'top center', duration: 0.26, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      );
    }
  };

  const startCarWheels = () => {
    stopLoops();
    if (wheelBack && wheelFront) {
      loopTweens.push(
        gsap.to([wheelBack, wheelFront], {
          rotation: 360,
          transformOrigin: 'center center',
          duration: 0.65,
          repeat: -1,
          ease: 'none'
        })
      );
    }
    // Gentle road suspension bounce while car is rolling
    loopTweens.push(
      gsap.to(act4Car, {
        y: 158.5,
        duration: 0.22,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      })
    );
  };

  const buildMasterStory = (startAct = 0) => {
    masterTl?.kill();
    stopLoops();

    // Exact ground-aligned resets (no SVG transform attribute conflict!)
    gsap.set(act1, { opacity: 1 });
    gsap.set(horseGroup, { x: 95, y: 134 }); // hooves sit at 134+68+56 = 258 (ground y=256)
    gsap.set([horseBounce, tail, groomArm, legF1, legF2, legB1, legB2], { clearProps: 'transform' });

    gsap.set(act2, { opacity: 0 });
    gsap.set(varmalaGroom, { x: 304, y: 178 }); // feet at 178+78 = 256
    gsap.set(varmalaBride, { x: 416, y: 178 }); // hem at 178+78 = 256
    gsap.set([garlandGroom, garlandBride], { rotation: 0 });

    gsap.set(act3, { opacity: 0 });
    gsap.set(pheraGroom, { x: 288, y: 184, scale: 1 });
    gsap.set(pheraBride, { x: 298, y: 174, scale: 0.94 });

    gsap.set(act4Car, { opacity: 0, x: -260, y: 160 }); // wheel base at 160+88+17 = 265
    gsap.set([fireworks, hearts], { opacity: 0, scale: 0.6, transformOrigin: 'center center' });

    const tl = gsap.timeline();

    // ── ACT I: GROOM RIDES PROPER WHITE ROYAL HORSE TO BRIDE (0.0s → 3.4s) ──
    tl.addLabel('act0', 0);
    tl.call(() => {
      setActiveAct(0, 'Act I — Manik rides his royal white Ghodi to Shweta ✦');
      sound.playDhol();
      startHorseTrot();
    }, [], 'act0');

    // Stops cleanly at x=395 (horse nose at 487, well clear of Bride at 562!)
    tl.to(horseGroup, { x: 395, duration: 3.1, ease: 'power1.inOut' }, 'act0');
    tl.to(act1, { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 'act0+=3.2');

    // ── ACT II: GROOM MEETS BRIDE FACE-TO-FACE FOR VARMALA (3.8s → 6.8s) ──
    tl.addLabel('act1', 3.8);
    tl.call(() => {
      stopLoops();
      setActiveAct(1, 'Act II — Groom meets Bride for the royal Varmala ✦');
      sound.playBell();
    }, [], 'act1');

    tl.to(act2, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 'act1');
    // Step gently toward each other face-to-face
    tl.to(varmalaGroom, { x: 330, duration: 1.0, ease: 'power2.out' }, 'act1+=0.2');
    tl.to(varmalaBride, { x: 390, duration: 1.0, ease: 'power2.out' }, 'act1+=0.2');
    if (garlandGroom && garlandBride) {
      tl.to(garlandGroom, { rotation: 16, transformOrigin: 'top left', duration: 0.55, ease: 'back.out(2)' }, 'act1+=0.9');
      tl.to(garlandBride, { rotation: -16, transformOrigin: 'top right', duration: 0.55, ease: 'back.out(2)' }, 'act1+=0.9');
    }
    if (hearts) {
      tl.fromTo(hearts, { opacity: 0, y: 16, scale: 0.6 }, { opacity: 1, y: -4, scale: 1, duration: 0.85, ease: 'back.out(1.8)' }, 'act1+=0.9');
    }
    if (fireworks) {
      tl.fromTo(fireworks, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.05, duration: 0.7, ease: 'back.out(2)' }, 'act1+=1.1');
    }
    tl.to([act2, hearts, fireworks], { opacity: 0, duration: 0.65, ease: 'power2.inOut' }, 'act1+=2.5');

    // ── ACT III: ROYAL MANDAP & SAAT PHERAS AROUND SACRED FIRE (7.0s → 12.2s) ──
    tl.addLabel('act2', 7.0);
    tl.call(() => {
      setActiveAct(2, 'Act III — Sacred Saat Pheras around the Mandap fire ✦');
      sound.playBell();
    }, [], 'act2');

    tl.to(act3, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 'act2');

    // Both Groom & Bride rotate smoothly around the sacred fire AT THE EXACT SAME TIME
    if (pheraGroom && pheraBride) {
      const orbit = { angle: Math.PI };
      const cx = 360;
      const cy = 182;
      const rx = 74;
      const ry = 12;

      const updatePheraPositions = () => {
        const gA = orbit.angle;
        const bA = orbit.angle - 0.52; // Bride follows right behind Groom in lockstep!
        const walkStep = Math.abs(Math.sin(gA * 6)) * -3.5; // gentle simultaneous walking step bounce

        const gx = cx + Math.cos(gA) * rx;
        const gy = cy + Math.sin(gA) * ry + walkStep;
        const gScale = 0.94 + Math.sin(gA) * 0.08;

        const bx = cx + Math.cos(bA) * rx;
        const by = cy + Math.sin(bA) * ry + walkStep;
        const bScale = 0.94 + Math.sin(bA) * 0.08;

        gsap.set(pheraGroom, { x: gx, y: gy, scale: gScale });
        gsap.set(pheraBride, { x: bx, y: by, scale: bScale });
      };

      updatePheraPositions();
      tl.to(
        orbit,
        {
          angle: Math.PI + Math.PI * 4, // 2 full simultaneous elliptical pheras around the fire
          duration: 3.8,
          ease: 'sine.inOut',
          onUpdate: updatePheraPositions
        },
        'act2+=0.45'
      );
    }
    if (hearts) {
      tl.fromTo(hearts, { opacity: 0, y: 14 }, { opacity: 1, y: -6, duration: 0.8, ease: 'power2.out' }, 'act2+=3.2');
    }
    tl.to([act3, hearts], { opacity: 0, duration: 0.65, ease: 'power2.inOut' }, 'act2+=4.6');

    // ── ACT IV: JUST MARRIED VIDAAI CAR LEAVING UNDER FIREWORKS (12.3s → 17.5s) ──
    tl.addLabel('act3', 12.3);
    tl.call(() => {
      setActiveAct(3, 'Act IV — Just Married! #SHWEMAN drives off into forever ✦');
      sound.playDhol();
      startCarWheels();
    }, [], 'act3');

    tl.set(act4Car, { opacity: 1, x: -260, y: 160 }, 'act3');
    // Roll smoothly into dead-center (x=250 -> car spans 250..466 inside 720px!)
    tl.to(act4Car, { x: 250, duration: 2.2, ease: 'power2.out' }, 'act3');
    if (fireworks && hearts) {
      tl.fromTo([fireworks, hearts], { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1.05, duration: 0.8, ease: 'back.out(2)' }, 'act3+=1.6');
    }
    tl.call(() => {
      sound.playBell();
      onCelebrate?.();
    }, [], 'act3+=1.9');
    // Drive gracefully off to the right into the starry night
    tl.to(act4Car, { x: 820, duration: 2.6, ease: 'power2.in' }, 'act3+=3.1');
    tl.call(() => {
      stopLoops();
      if (caption) caption.textContent = 'Manik & Shweta — Happily Ever After · #SHWEMAN ✦';
    }, [], 'act3+=5.6');

    masterTl = tl;
    if (startAct > 0) {
      tl.seek(`act${startAct}`);
    }
  };

  // Auto-play 4-act movie when scrolling into Scene 7
  ScrollTrigger.create({
    trigger: stage,
    start: 'top 78%',
    once: true,
    onEnter: () => buildMasterStory(0)
  });

  // Replay button
  replayBtn?.addEventListener('click', () => {
    sound.playTick();
    buildMasterStory(0);
  });

  // Interactive Act Pill jump buttons
  actPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.act || 0);
      sound.playTick();
      buildMasterStory(idx);
    });
  });

  // Gentle float on the aesthetic SHWEMAN crest & bouncy Timeline icons
  gsap.to('.shweman-logo-badge', {
    y: -5,
    duration: 2.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  document.querySelectorAll<HTMLElement>('.moment-block').forEach((block) => {
    const icon = block.querySelector('.moment-icon');
    if (!icon) return;
    ScrollTrigger.create({
      trigger: block,
      start: 'top 76%',
      once: true,
      onEnter: () => {
        gsap.fromTo(
          icon,
          { scale: 0.72, rotation: -10 },
          { scale: 1.06, rotation: 0, duration: 0.75, ease: 'back.out(2.2)' }
        );
        gsap.to(icon, {
          y: -4,
          duration: 1.9,
          delay: 0.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut'
        });
      }
    });
  });
}
