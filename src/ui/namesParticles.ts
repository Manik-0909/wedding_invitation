/**
 * Particle-to-Text Morph for Scene 4 ("MANIK & SHWETA")
 * Samples target points along the typography silhouette on an offscreen canvas
 * and smoothly morphs drifting gold particles into the letterforms based on scroll progress (0..1).
 */

interface MorphParticle {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  size: number;
  phase: number;
}

export class NamesParticleMorph {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: MorphParticle[] = [];
  private progress = 0;
  private rafId = 0;
  private active = false;
  private width = 0;
  private height = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.rebuild();
    window.addEventListener('resize', this.rebuild);
  }

  public rebuild = (): void => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sample text silhouette on offscreen canvas
    const off = document.createElement('canvas');
    off.width = this.width;
    off.height = this.height;
    const octx = off.getContext('2d')!;

    const fontSize = Math.min(Math.max(this.width * 0.13, 56), 190);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `300 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    octx.fillText('MANIK', this.width / 2, this.height * 0.38);
    octx.fillText('SHWETA', this.width / 2, this.height * 0.59);

    const img = octx.getImageData(0, 0, this.width, this.height).data;
    const step = this.width < 640 ? 9 : 11;
    const list: MorphParticle[] = [];

    for (let y = 0; y < this.height; y += step) {
      for (let x = 0; x < this.width; x += step) {
        const alpha = img[(y * this.width + x) * 4 + 3];
        if (alpha > 128 && list.length < 520) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 120 + Math.random() * Math.max(this.width, this.height) * 0.42;
          list.push({
            sx: x + Math.cos(angle) * radius,
            sy: y + Math.sin(angle) * radius,
            tx: x,
            ty: y,
            size: 1.1 + Math.random() * 1.9,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }

    this.particles = list;
  };

  public setProgress(p: number): void {
    this.progress = Math.max(0, Math.min(1, p));
  }

  public start(): void {
    if (this.active) return;
    this.active = true;
    this.loop(0);
  }

  public stop(): void {
    this.active = false;
    cancelAnimationFrame(this.rafId);
  }

  private loop = (now: number): void => {
    if (!this.active) return;
    this.rafId = requestAnimationFrame(this.loop);

    const t = now * 0.001;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Smooth cubic ease for convergence (0 -> 0.55 converges, 0.55 -> 1 fades into foil typography)
    const converge = Math.min(1, this.progress / 0.58);
    const ease = 1 - Math.pow(1 - converge, 3);
    const fadeOut = this.progress > 0.62 ? Math.max(0.18, 1 - (this.progress - 0.62) * 2.2) : 1;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const drift = (1 - ease) * 14;
      const x = p.sx + (p.tx - p.sx) * ease + Math.sin(t * 1.4 + p.phase) * drift;
      const y = p.sy + (p.ty - p.sy) * ease + Math.cos(t * 1.1 + p.phase) * drift;
      const twinkle = 0.55 + 0.45 * Math.sin(t * 3.2 + p.phase);

      this.ctx.fillStyle = `rgba(243, 223, 162, ${(0.85 * twinkle * fadeOut).toFixed(3)})`;
      this.ctx.beginPath();
      this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
  };
}
