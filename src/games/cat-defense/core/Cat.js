/**
 * 猫咪实体类
 */

import { CAT_CLASSES, calculateCatStats } from '../data/cats';
import { imageManager } from '../managers/ImageManager';

let catIdCounter = 0;

export class Cat {
  constructor(options = {}) {
    this.id = `cat_${++catIdCounter}`;
    this.level = options.level || 1;
    this.catClass = options.catClass || 'warrior';

    // 获取基础配置
    const classConfig = CAT_CLASSES[this.catClass];

    // 计算属性
    const stats = calculateCatStats(this.catClass, this.level);

    this.hp = stats.hp;
    this.maxHp = stats.hp;
    this.attack = stats.attack;
    this.range = stats.range;
    this.attackSpeed = stats.attackSpeed;

    // 位置
    this.x = options.x || 0;
    this.y = options.y || 0;
    this.gridRow = options.gridRow || 0;
    this.gridCol = options.gridCol || 0;

    // 状态
    this.target = null;
    this.lastAttackTime = 0;
    this.skillCooldown = 0;
    this.isAlive = true;

    // 动画
    this.animTime = 0;
    this.scale = 1;

    // 配置
    this.name = classConfig.name;
    this.icon = classConfig.icon;
    this.color = classConfig.color;
    this.skill = { ...classConfig.skill };
  }

  /**
   * 更新猫咪状态
   */
  update(deltaTime) {
    if (!this.isAlive) return;

    this.animTime += deltaTime;

    // 更新技能冷却
    if (this.skillCooldown > 0) {
      this.skillCooldown -= deltaTime;
    }
  }

  /**
   * 尝试攻击
   * @param {Enemy} target - 目标敌人
   * @param {number} currentTime - 当前时间戳
   * @returns {object|null} 攻击数据或null
   */
  tryAttack(target, currentTime) {
    if (!this.isAlive || !target || !target.isAlive) return null;

    const timeSinceLastAttack = currentTime - this.lastAttackTime;
    if (timeSinceLastAttack < this.attackSpeed) return null;

    // 检查距离
    const distance = this.getDistanceTo(target);
    if (distance > this.range) return null;

    this.lastAttackTime = currentTime;
    this.target = target;

    return {
      attacker: this,
      target: target,
      damage: this.attack,
      type: this.catClass
    };
  }

  /**
   * 使用技能
   */
  useSkill() {
    if (this.skillCooldown > 0) return null;

    this.skillCooldown = this.skill.cooldown;

    return {
      type: this.catClass,
      name: this.skill.name,
      source: this
    };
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
   * 治疗
   */
  heal(amount) {
    this.hp = Math.min(this.hp + amount, this.maxHp);
  }

  /**
   * 计算与目标的距离
   */
  getDistanceTo(target) {
    const dx = this.x - target.x;
    const dy = this.y - target.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * 升级
   */
  levelUp() {
    if (this.level >= 10) return false;

    this.level++;
    const stats = calculateCatStats(this.catClass, this.level);

    // 保持血量比例
    const hpRatio = this.hp / this.maxHp;
    this.maxHp = stats.hp;
    this.hp = Math.floor(this.maxHp * hpRatio);

    this.attack = stats.attack;
    this.range = stats.range;
    this.attackSpeed = stats.attackSpeed;

    return true;
  }

  /**
   * 绘制猫咪
   */
  draw(ctx) {
    if (!this.isAlive) return;

    const bounce = Math.sin(this.animTime * 0.004) * 2;
    const size = 28;

    ctx.save();
    ctx.translate(this.x, this.y + bounce);

    // 攻击范围指示器
    ctx.beginPath();
    ctx.arc(0, 0, this.range, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(100, 150, 255, 0.03)';
    ctx.fill();

    // 阴影
    ctx.beginPath();
    ctx.ellipse(0, size + 5, size * 0.7, size * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill();

    // 尝试使用图片
    const img = imageManager.getCatImage(this.catClass);
    if (img) {
      // 使用图片绘制
      const imgSize = size * 2.2;
      ctx.drawImage(img, -imgSize / 2, -imgSize / 2 + 5, imgSize, imgSize);
    } else {
      // 使用Canvas绘制可爱猫咪
      this.drawWithCanvas(ctx, size);
    }

    // 技能冷却指示器
    if (this.skillCooldown > 0) {
      const cooldownRatio = this.skillCooldown / this.skill.cooldown;
      ctx.beginPath();
      ctx.arc(0, 0, size + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - cooldownRatio));
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();

    // 血条
    this.drawHealthBar(ctx);

    // 等级
    this.drawLevel(ctx);
  }

  /**
   * 使用Canvas绘制猫咪（备用方案）
   */
  drawWithCanvas(ctx, size) {
    // 耳朵（三角形）
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(-size * 0.7, -size * 0.3);
    ctx.lineTo(-size * 0.4, -size * 0.95);
    ctx.lineTo(-size * 0.1, -size * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(size * 0.7, -size * 0.3);
    ctx.lineTo(size * 0.4, -size * 0.95);
    ctx.lineTo(size * 0.1, -size * 0.4);
    ctx.closePath();
    ctx.fill();

    // 内耳（粉色）
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, -size * 0.35);
    ctx.lineTo(-size * 0.4, -size * 0.75);
    ctx.lineTo(-size * 0.25, -size * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(size * 0.55, -size * 0.35);
    ctx.lineTo(size * 0.4, -size * 0.75);
    ctx.lineTo(size * 0.25, -size * 0.4);
    ctx.closePath();
    ctx.fill();

    // 身体（更大的圆）
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // 身体高光
    ctx.beginPath();
    ctx.arc(-size * 0.3, -size * 0.35, size * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fill();

    // 大眼睛（白色部分）
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.ellipse(-size * 0.28, -size * 0.12, size * 0.22, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.28, -size * 0.12, size * 0.22, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // 瞳孔（黑色）
    ctx.fillStyle = '#2C1810';
    ctx.beginPath();
    ctx.ellipse(-size * 0.28, -size * 0.08, size * 0.12, size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.28, -size * 0.08, size * 0.12, size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛高光
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(-size * 0.32, -size * 0.18, size * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.24, -size * 0.18, size * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // 鼻子（小三角形）
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.1);
    ctx.lineTo(-size * 0.08, size * 0.22);
    ctx.lineTo(size * 0.08, size * 0.22);
    ctx.closePath();
    ctx.fill();

    // 嘴巴
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.22);
    ctx.lineTo(0, size * 0.32);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-size * 0.12, size * 0.32, size * 0.12, -0.3, Math.PI + 0.3, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size * 0.12, size * 0.32, size * 0.12, -0.3 - Math.PI, 0.3, true);
    ctx.stroke();

    // 腮红
    ctx.fillStyle = 'rgba(255, 150, 150, 0.3)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.55, size * 0.1, size * 0.15, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.55, size * 0.1, size * 0.15, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 职业图标（显示在底部）
    ctx.font = `${size * 0.4}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.icon, 0, size * 0.6);
  }

  drawHealthBar(ctx) {
    const w = 36, h = 4;
    const x = this.x - w / 2;
    const y = this.y - 38;
    const ratio = this.hp / this.maxHp;

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = ratio > 0.5 ? '#4CAF50' : ratio > 0.25 ? '#FFC107' : '#F44336';
    ctx.fillRect(x, y, w * ratio, h);
  }

  drawLevel(ctx) {
    const lx = this.x + 22;
    const ly = this.y - 22;

    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();

    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.level, lx, ly);
  }
}