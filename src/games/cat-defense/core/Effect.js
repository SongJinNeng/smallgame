/**
 * 特效类
 */

let effectIdCounter = 0;

export class Effect {
  constructor(options = {}) {
    this.id = `effect_${++effectIdCounter}`;

    this.x = options.x || 0;
    this.y = options.y || 0;
    this.type = options.type || 'hit'; // hit, death, merge, skill

    this.duration = options.duration || 500;
    this.elapsed = 0;
    this.isFinished = false;

    // 特效参数
    this.size = options.size || 20;
    this.color = options.color || '#FFF';
    this.particles = [];

    // 初始化粒子
    this.initParticles();
  }

  /**
   * 初始化粒子
   */
  initParticles() {
    switch (this.type) {
      case 'hit':
        // 命中特效 - 小爆发
        for (let i = 0; i < 5; i++) {
          this.particles.push({
            x: 0,
            y: 0,
            vx: (Math.random() - 0.5) * 100,
            vy: (Math.random() - 0.5) * 100,
            size: Math.random() * 5 + 2,
            alpha: 1
          });
        }
        break;

      case 'death':
        // 死亡特效 - 大爆发
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2;
          this.particles.push({
            x: 0,
            y: 0,
            vx: Math.cos(angle) * 80,
            vy: Math.sin(angle) * 80,
            size: Math.random() * 8 + 4,
            alpha: 1
          });
        }
        break;

      case 'merge':
        // 合成特效 - 旋转上升
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          this.particles.push({
            x: Math.cos(angle) * 30,
            y: Math.sin(angle) * 30,
            vx: -Math.cos(angle) * 20,
            vy: -Math.sin(angle) * 20 - 50,
            size: 6,
            alpha: 1
          });
        }
        break;

      case 'skill':
        // 技能特效 - 光环
        this.size = 0;
        break;

      case 'heal':
        // 治疗特效 - 上升的心
        for (let i = 0; i < 5; i++) {
          this.particles.push({
            x: (Math.random() - 0.5) * 40,
            y: 0,
            vx: 0,
            vy: -60 - Math.random() * 30,
            size: 12,
            alpha: 1
          });
        }
        break;
    }
  }

  /**
   * 更新特效
   */
  update(deltaTime) {
    this.elapsed += deltaTime;

    if (this.elapsed >= this.duration) {
      this.isFinished = true;
      return;
    }

    const progress = this.elapsed / this.duration;

    // 更新粒子
    this.particles.forEach(p => {
      p.x += p.vx * deltaTime / 1000;
      p.y += p.vy * deltaTime / 1000;
      p.alpha = 1 - progress;
    });

    // 更新技能特效大小
    if (this.type === 'skill') {
      this.size = progress * 80;
    }
  }

  /**
   * 绘制特效
   */
  draw(ctx) {
    if (this.isFinished) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    switch (this.type) {
      case 'skill':
        // 技能光环
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - this.elapsed / this.duration;
        ctx.stroke();
        break;

      default:
        // 粒子特效
        this.particles.forEach(p => {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = this.color;

          if (this.type === 'heal') {
            ctx.font = `${p.size}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('❤', p.x, p.y);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
    }

    ctx.restore();
  }
}