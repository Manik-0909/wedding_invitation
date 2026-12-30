import { SoundEngine } from '../audio/soundEngine';

/**
 * Custom gold-ring desktop cursor + magnetic button pull
 */
export function initCursorAndMagnetics(sound: SoundEngine): void {
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const cursor = document.getElementById('custom-cursor');
  if (isCoarse || !cursor) return;

  document.body.classList.add('has-custom-cursor');

  let cx = window.innerWidth / 2;
  let cy = window.innerHeight / 2;
  let tx = cx;
  let ty = cy;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    cursor.classList.add('is-visible');
  });

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });

  const tickCursor = () => {
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    cursor.style.left = `${cx}px`;
    cursor.style.top = `${cy}px`;
    requestAnimationFrame(tickCursor);
  };
  tickCursor();

  const interactiveSelector = 'a, button, .magnetic, .tilt-card, .arch-frame';
  document.querySelectorAll<HTMLElement>(interactiveSelector).forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });

  // Magnetic pull on .magnetic buttons
  document.querySelectorAll<HTMLElement>('.magnetic').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      btn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate3d(0, 0, 0)';
    });
    btn.addEventListener('click', () => sound.playTick());
  });
}

/**
 * VanillaTilt-style 3D parallax glass-morphism cards
 */
export function initTiltCards(): void {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  document.querySelectorAll<HTMLElement>('.tilt-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(6px)`;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)';
    });
  });
}

/**
 * Pre-Wedding Portrait Carousel smooth drag
 */
export function initGalleryCarousel(): void {
  const wrap = document.getElementById('gallery-carousel');
  if (!wrap) return;

  let isDown = false;
  let hasDragged = false;
  let startX = 0;
  let scrollLeft = 0;

  wrap.addEventListener('mousedown', (e) => {
    if (wrap.scrollWidth <= wrap.clientWidth) return;
    isDown = true;
    hasDragged = false;
    wrap.classList.add('is-dragging');
    startX = e.pageX - wrap.offsetLeft;
    scrollLeft = wrap.scrollLeft;
  });

  window.addEventListener('mouseup', () => {
    isDown = false;
    wrap.classList.remove('is-dragging');
  });

  wrap.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const x = e.pageX - wrap.offsetLeft;
    const delta = x - startX;
    if (Math.abs(delta) > 6) hasDragged = true;
    if (!hasDragged) return;
    e.preventDefault();
    wrap.scrollLeft = scrollLeft - delta * 1.4;
  });

  const frames = wrap.querySelectorAll<HTMLElement>('.arch-frame');

  // Sync mobile pagination dots as user swipes horizontally + allow clicking dots to jump
  const dots = document.querySelectorAll<HTMLElement>('#gallery-dots .gallery-dot');
  if (dots.length > 0) {
    wrap.addEventListener(
      'scroll',
      () => {
        const maxScroll = wrap.scrollWidth - wrap.clientWidth;
        if (maxScroll <= 0) return;
        const idx = Math.round((wrap.scrollLeft / maxScroll) * (dots.length - 1));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
      },
      { passive: true }
    );

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        const frame = frames[i];
        if (!frame) return;
        const targetLeft = frame.offsetLeft - (wrap.clientWidth - frame.clientWidth) / 2;
        wrap.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      });
    });
  }

  // Full-screen Lightbox Viewer on tap/click
  const lightbox = document.getElementById('gallery-lightbox');
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbCaption = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  if (!lightbox || !lbImg || !lbCaption || frames.length === 0) return;

  const slides = Array.from(frames).map((frame) => {
    const img = frame.querySelector('img');
    const num = frame.querySelector('.arch-frame-num')?.textContent?.trim() ?? '';
    const label = frame.querySelector('.arch-frame-label')?.textContent?.trim() ?? '';
    return {
      src: img?.getAttribute('src') ?? '',
      alt: img?.getAttribute('alt') ?? label,
      caption: num ? `${num} · ${label}` : label
    };
  });

  let activeIndex = 0;

  const renderSlide = (index: number) => {
    activeIndex = (index + slides.length) % slides.length;
    const slide = slides[activeIndex];
    lbImg.src = slide.src;
    lbImg.alt = slide.alt;
    lbCaption.textContent = slide.caption;
  };

  const openLightbox = (index: number) => {
    renderSlide(index);
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('is-open'));
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    window.setTimeout(() => {
      if (!lightbox.classList.contains('is-open')) lightbox.hidden = true;
    }, 320);
  };

  frames.forEach((frame, i) => {
    frame.addEventListener('click', () => {
      if (hasDragged) return;
      openLightbox(i);
    });
    frame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(i);
      }
    });
  });

  lbClose?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => renderSlide(activeIndex - 1));
  lbNext?.addEventListener('click', () => renderSlide(activeIndex + 1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  window.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderSlide(activeIndex - 1);
    if (e.key === 'ArrowRight') renderSlide(activeIndex + 1);
  });
}

/**
 * Minimalist Luxury Toast Notification
 */
let toastTimer = 0;
export function showRoyalToast(message: string): void {
  const toast = document.getElementById('royal-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2600);
}

/**
 * Delicate Touch & Pointer Gold Sparkle Trail (especially magical on mobile swipes & taps)
 */
export function initGoldSparkTrail(): { burst: (x: number, y: number, count?: number) => void } {
  const canvas = document.getElementById('spark-canvas') as HTMLCanvasElement | null;
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return { burst: () => {} };
  }

  const ctx = canvas.getContext('2d')!;
  let w = window.innerWidth;
  let h = window.innerHeight;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  interface Spark {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    life: number;
    maxLife: number;
  }

  const sparks: Spark[] = [];
  let rafRunning = false;
  let prevTime = performance.now();

  const loop = (now: number) => {
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    ctx.clearRect(0, 0, w, h);

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.025;

      const alpha = 1 - s.life / s.maxLife;
      ctx.fillStyle = `rgba(243, 223, 162, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sparks.length > 0) {
      requestAnimationFrame(loop);
    } else {
      rafRunning = false;
    }
  };

  const spawn = (x: number, y: number, count = 2, speedMul = 1) => {
    for (let i = 0; i < count; i++) {
      if (sparks.length > 110) sparks.shift();
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 1.4) * speedMul;
      sparks.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.45,
        size: 1.1 + Math.random() * 2.0,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.55
      });
    }
    if (!rafRunning) {
      rafRunning = true;
      prevTime = performance.now();
      requestAnimationFrame(loop);
    }
  };

  let lastMove = 0;
  window.addEventListener(
    'touchmove',
    (e) => {
      const now = performance.now();
      if (now - lastMove < 28) return;
      lastMove = now;
      const t = e.touches[0];
      if (t) spawn(t.clientX, t.clientY, 2, 0.9);
    },
    { passive: true }
  );

  window.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (t) spawn(t.clientX, t.clientY, 9, 1.45);
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      spawn(e.clientX, e.clientY, 8, 1.3);
    }
  });

  return {
    burst: (x: number, y: number, count = 20) => spawn(x, y, count, 2.2)
  };
}

/**
 * Mechanical-roll Countdown to 14 Jan 2027, 1:00 PM IST (+05:30)
 */
export function initCountdown(): void {
  const target = new Date('2027-01-14T13:00:00+05:30').getTime();
  const grid = document.getElementById('countdown-grid');
  const doneEl = document.getElementById('countdown-done');
  const els = {
    days: document.getElementById('cd-days'),
    hrs: document.getElementById('cd-hrs'),
    min: document.getElementById('cd-min'),
    sec: document.getElementById('cd-sec')
  };

  const prev = { days: '', hrs: '', min: '', sec: '' };

  const rollUpdate = (el: HTMLElement | null, key: keyof typeof prev, val: string) => {
    if (!el || prev[key] === val) return;
    prev[key] = val;
    el.classList.add('is-ticking');
    setTimeout(() => {
      el.textContent = val;
      el.classList.remove('is-ticking');
    }, 180);
  };

  const update = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      if (grid) grid.hidden = true;
      if (doneEl) doneEl.hidden = false;
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const min = Math.floor((diff / (1000 * 60)) % 60);
    const sec = Math.floor((diff / 1000) % 60);

    rollUpdate(els.days, 'days', String(days).padStart(2, '0'));
    rollUpdate(els.hrs, 'hrs', String(hrs).padStart(2, '0'));
    rollUpdate(els.min, 'min', String(min).padStart(2, '0'));
    rollUpdate(els.sec, 'sec', String(sec).padStart(2, '0'));
  };

  update();
  window.setInterval(update, 1000);
}

/**
 * Mouse & Gyroscope Parallax + Gold Foil Specular Sweep
 */
export function initParallax(onMove: (nx: number, ny: number) => void): void {
  const namesLockup = document.getElementById('names-lockup');

  const apply = (nx: number, ny: number) => {
    onMove(nx, ny);
    if (namesLockup) {
      const pct = 50 + nx * 38;
      namesLockup.style.setProperty('--foil-pos', `${pct.toFixed(1)}%`);
    }
  };

  window.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    apply(nx, ny);
  });

  if ('DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      apply(nx, ny);
    });
  }
}

/**
 * Native Web Share API with Clipboard Fallback
 */
export async function shareInvitation(guestName: string | null): Promise<void> {
  const shareUrl = window.location.href;
  const title = "Manik weds Shweta | You're Invited";
  const text = guestName
    ? `Warm invitation for ${guestName} to celebrate the royal wedding of Manik & Shweta (Jan 14–18, 2027).`
    : 'You are cordially invited to celebrate the wedding of Manik & Shweta (Jan 14–18, 2027).';

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: shareUrl });
      return;
    } catch {
      // User cancelled share sheet
      return;
    }
  }

  try {
    await navigator.clipboard.writeText(shareUrl);
    alert('Invitation link copied to clipboard.');
  } catch {
    prompt('Copy invitation link:', shareUrl);
  }
}

/**
 * Hidden /generate Personalised Guest Link Builder
 */
export function initGeneratePage(): void {
  const loader = document.getElementById('loader');
  const gatesHud = document.getElementById('gates-hud');
  const experience = document.getElementById('experience');
  const topNav = document.getElementById('top-nav');
  const generateView = document.getElementById('generate-view');

  if (loader) loader.style.display = 'none';
  if (gatesHud) gatesHud.style.display = 'none';
  if (experience) experience.style.display = 'none';
  if (topNav) topNav.style.display = 'none';
  if (generateView) generateView.hidden = false;
  document.body.classList.remove('scroll-locked');

  const textarea = document.getElementById('generate-textarea') as HTMLTextAreaElement | null;
  const btn = document.getElementById('btn-build-links');
  const list = document.getElementById('generate-list');

  if (!textarea || !btn || !list) return;

  btn.addEventListener('click', () => {
    const names = textarea.value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    list.innerHTML = '';
    const baseUrl = window.location.href.replace(/\/generate.*$/, '/').replace(/#\/generate.*$/, '');

    names.forEach((name) => {
      const url = `${baseUrl}?guest=${encodeURIComponent(name)}`;
      const row = document.createElement('div');
      row.className = 'generate-row';

      const span = document.createElement('span');
      span.className = 'generate-url';
      span.textContent = `${name} — ${url}`;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'gold-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', async () => {
        await navigator.clipboard.writeText(url);
        copyBtn.textContent = 'Copied ✓';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1600);
      });

      row.append(span, copyBtn);
      list.appendChild(row);
    });
  });
}
