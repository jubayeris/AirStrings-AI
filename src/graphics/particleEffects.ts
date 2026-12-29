export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

export interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

const MAX_PARTICLES = 180;

export class ParticleSystem {
  private particles: Particle[] = [];
  private ripples: Ripple[] = [];

  spawnPluckBurst(x: number, y: number, intensity: number, color = '#22d3ee'): void {
    const clamped = Math.min(1, Math.max(0.15, intensity));
    const count = Math.round(6 + clamped * 12);

    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (65 + Math.random() * 140) * (0.5 + clamped * 0.8);
      const maxLife = 0.35 + Math.random() * 0.35;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: maxLife,
        maxLife,
        radius: 1.8 + Math.random() * 2.4,
        color: i % 3 === 0 ? '#a855f7' : color,
      });
    }

    this.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: 34 + clamped * 44,
      life: 0.45,
      maxLife: 0.45,
      color,
    });
  }

  update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      const r = this.ripples[i]!;
      r.life -= dt;
      if (r.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 4 + (r.maxRadius - 4) * progress;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    for (const r of this.ripples) {
      const alpha = Math.max(0, r.life / r.maxLife) * 0.65;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fill();
    }

    ctx.restore();
  }

  clear(): void {
    this.particles = [];
    this.ripples = [];
  }
}
