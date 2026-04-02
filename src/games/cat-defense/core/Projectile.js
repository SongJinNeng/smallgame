/**
 * 投射物类
 */

let projectileIdCounter = 0;

export class Projectile {
  constructor(options = {}) {
    this.id = `projectile_${++projectileIdCounter}`;

    this.x = options.x || 0;
    this.y = options.y || 0;
    this.targetX = options.targetX || 0;
    this.targetY = options.targetY || 0;
    this.target = options.target || null;

    this.damage = options.damage || 10;
    this.speed = options.speed || 300;
    this.type = options.type || 'normal'; // normal, arrow, magic

    this.isAlive = true;
    this.hasHit = false;

    // 动画
    this.animTime = 0;
  }

  /**
   * 更新投射物
   */
  update(deltaTime) {
    if (!this.isAlive) return;

    this.animTime += deltaTime;

    // 如果有目标，追踪目标
    if (this.target && this.target.isAlive) {
      this.targetX = this.target.x;
      this.targetY = this.target.y;
    }

    // 移动向目标
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 10) {
      // 到达目标
      this.hit();
    } else {
      // 移动
      const moveDistance = this.speed * deltaTime / 1000;
      this.x += (dx / distance) * moveDistance;
      this.y += (dy / distance) * moveDistance;
    }
  }

  /**
   * 命中目标
   */
  hit() {
    this.hasHit = true;
    this.isAlive = false;

    if (this.target && this.target.isAlive) {
      this.target.takeDamage(this.damage);
    }
  }

  /**
   * 检查碰撞
   */
  checkCollision(target) {
    if (!target || !target.isAlive) return false;

    const dx = this.x - target.x;
    const dy = this.y - target.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    return distance < target.size + 5;
  }

  /**
   * 绘制投射物
   */
  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // 计算旋转角度
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const angle = Math.atan2(dy, dx);
    ctx.rotate(angle);

    switch (this.type) {
      case 'arrow':
        // 箭矢
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-5, -3);
        ctx.lineTo(-5, 3);
        ctx.closePath();
        ctx.fill();

        // 箭头
        ctx.fillStyle = '#666';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(10, -4);
        ctx.lineTo(10, 4);
        ctx.closePath();
        ctx.fill();
        break;

      case 'magic':
        // 魔法弹
        const pulse = Math.sin(this.animTime * 0.01) * 2;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(155, 89, 182, 0.8)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF';
        ctx.fill();
        break;

      case 'heal':
        // 治疗光球
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(76, 175, 80, 0.6)';
        ctx.fill();

        ctx.fillStyle = '#FFF';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✚', 0, 0);
        break;

      default:
        // 普通投射物
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD700';
        ctx.fill();
    }

    ctx.restore();
  }
}