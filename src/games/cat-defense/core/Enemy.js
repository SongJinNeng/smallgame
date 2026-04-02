/**
 * 敌人实体类
 */

import { ENEMY_TYPES, calculateEnemyStats } from '../data/enemies';
import { imageManager } from '../managers/ImageManager';

let enemyIdCounter = 0;

export class Enemy {
  constructor(options = {}) {
    this.id = `enemy_${++enemyIdCounter}`;
    this.type = options.type || 'normal';
    this.level = options.level || 1;

    // 获取属性
    const stats = calculateEnemyStats(this.type, this.level);

    this.hp = stats.hp;
    this.maxHp = stats.hp;
    this.speed = stats.speed;
    this.damage = stats.damage;
    this.reward = stats.reward;
    this.size = stats.size;
    this.color = stats.color;
    this.icon = stats.icon;
    this.name = stats.name;

    // 位置
    this.x = options.x || 0;
    this.y = options.y || 0;

    // 移动目标
    this.targetX = options.targetX || 0;
    this.targetY = options.targetY || 0;

    // 状态
    this.isAlive = true;
    this.effects = []; // 身上的效果

    // 动画
    this.animTime = 0;
    this.moveDirection = -1; // -1 左, 1 右
  }

  /**
   * 更新敌人状态
   */
  update(deltaTime) {
    if (!this.isAlive) return;

    this.animTime += deltaTime;

    // 移动
    this.move(deltaTime);

    // 更新效果
    this.updateEffects(deltaTime);
  }

  /**
   * 移动
   */
  move(deltaTime) {
    // 计算移动方向
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 5) {
      // 计算实际速度(考虑减速效果)
      let actualSpeed = this.speed;
      const slowEffect = this.effects.find(e => e.type === 'slow');
      if (slowEffect) {
        actualSpeed *= slowEffect.multiplier;
      }

      // 移动
      const moveDistance = actualSpeed * deltaTime / 1000;
      this.x += (dx / distance) * moveDistance;
      this.y += (dy / distance) * moveDistance;
    }
  }

  /**
   * 更新效果
   */
  updateEffects(deltaTime) {
    this.effects = this.effects.filter(effect => {
      effect.duration -= deltaTime;
      if (effect.duration <= 0) {
        return false;
      }

      // 持续伤害效果
      if (effect.type === 'burn' || effect.type === 'poison') {
        effect.tickTimer = (effect.tickTimer || 0) + deltaTime;
        if (effect.tickTimer >= effect.tickInterval) {
          this.takeDamage(effect.damagePerTick);
          effect.tickTimer = 0;
        }
      }

      return true;
    });
  }

  /**
   * 受到伤害
   */
  takeDamage(damage) {
    this.hp -= damage;
    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
    }
    return this.isAlive;
  }

  /**
   * 应用效果
   */
  applyEffect(effect) {
    // 检查是否已有相同类型的效果
    const existingIndex = this.effects.findIndex(e => e.type === effect.type);
    if (existingIndex >= 0) {
      // 刷新效果持续时间
      this.effects[existingIndex].duration = effect.duration;
    } else {
      this.effects.push({ ...effect });
    }
  }

  /**
   * 检查是否到达终点
   */
  hasReachedEnd(endX) {
    return this.x <= endX;
  }

  /**
   * 绘制敌人
   */
  draw(ctx) {
    if (!this.isAlive) return;

    const bounce = Math.sin(this.animTime * 0.006) * 2;
    const wobble = Math.sin(this.animTime * 0.008) * 0.1;

    ctx.save();
    ctx.translate(this.x, this.y + bounce);
    ctx.rotate(wobble);

    // 阴影
    ctx.beginPath();
    ctx.ellipse(0, this.size * 0.8, this.size * 0.7, this.size * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fill();

    // 尝试使用图片
    const img = imageManager.getEnemyImage(this.type);
    if (img) {
      // 使用图片绘制
      const imgSize = this.size * 2.2;
      ctx.drawImage(img, -imgSize / 2, -imgSize / 2 + 5, imgSize, imgSize);
    } else {
      // 使用Canvas绘制可爱老鼠
      this.drawWithCanvas(ctx);
    }

    ctx.restore();

    // 血条
    this.drawHealthBar(ctx);

    // 效果指示器
    this.drawEffects(ctx);
  }

  /**
   * 使用Canvas绘制敌人（备用方案）
   */
  drawWithCanvas(ctx) {
    // 耳朵（大圆形耳朵）
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(-this.size * 0.55, -this.size * 0.5, this.size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.size * 0.55, -this.size * 0.5, this.size * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 内耳（粉色）
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.arc(-this.size * 0.55, -this.size * 0.5, this.size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.size * 0.55, -this.size * 0.5, this.size * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // 身体
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.size * 0.85, this.size * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();

    // 身体高光
    ctx.beginPath();
    ctx.ellipse(-this.size * 0.2, -this.size * 0.25, this.size * 0.35, this.size * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();

    // 大眼睛
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.ellipse(-this.size * 0.25, -this.size * 0.1, this.size * 0.2, this.size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(this.size * 0.25, -this.size * 0.1, this.size * 0.2, this.size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // 瞳孔
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.ellipse(-this.size * 0.25, -this.size * 0.05, this.size * 0.1, this.size * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(this.size * 0.25, -this.size * 0.05, this.size * 0.1, this.size * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛高光
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(-this.size * 0.3, -this.size * 0.15, this.size * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.size * 0.2, -this.size * 0.15, this.size * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // 鼻子
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.ellipse(0, this.size * 0.15, this.size * 0.12, this.size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // 胡须
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    // 左边胡须
    ctx.beginPath();
    ctx.moveTo(-this.size * 0.1, this.size * 0.18);
    ctx.lineTo(-this.size * 0.5, this.size * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-this.size * 0.1, this.size * 0.22);
    ctx.lineTo(-this.size * 0.5, this.size * 0.22);
    ctx.stroke();
    // 右边胡须
    ctx.beginPath();
    ctx.moveTo(this.size * 0.1, this.size * 0.18);
    ctx.lineTo(this.size * 0.5, this.size * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.size * 0.1, this.size * 0.22);
    ctx.lineTo(this.size * 0.5, this.size * 0.22);
    ctx.stroke();

    // 腮红
    ctx.fillStyle = 'rgba(255, 150, 150, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-this.size * 0.45, this.size * 0.05, this.size * 0.12, this.size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(this.size * 0.45, this.size * 0.05, this.size * 0.12, this.size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // 显示图标（用于区分敌人类型，如Boss）
    if (this.type === 'boss') {
      ctx.font = `${this.size * 0.5}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑', 0, -this.size * 0.6);
    }
  }

  drawHealthBar(ctx) {
    const barWidth = this.size * 2;
    const barHeight = 4;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.size - 10;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // 血量
    const hpRatio = this.hp / this.maxHp;
    ctx.fillStyle = hpRatio > 0.5 ? '#4CAF50' : hpRatio > 0.25 ? '#FFC107' : '#F44336';
    ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
  }

  drawEffects(ctx) {
    if (this.effects.length === 0) return;

    const indicatorSize = 6;
    const startX = this.x - (this.effects.length * indicatorSize) / 2;
    const y = this.y + this.size + 10;

    this.effects.forEach((effect, index) => {
      ctx.beginPath();
      ctx.arc(startX + index * indicatorSize + indicatorSize / 2, y, indicatorSize / 2, 0, Math.PI * 2);

      switch (effect.type) {
        case 'slow':
          ctx.fillStyle = '#4FC3F7';
          break;
        case 'burn':
          ctx.fillStyle = '#FF5722';
          break;
        case 'poison':
          ctx.fillStyle = '#9C27B0';
          break;
        default:
          ctx.fillStyle = '#FFF';
      }
      ctx.fill();
    });
  }
}