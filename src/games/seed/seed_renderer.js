/**
 * 种子养成游戏 - 渲染器
 * 负责绘制游戏界面、动态植物和UI元素
 */

import {
  COLORS,
  drawGradientBackground,
  drawRoundedRect,
  drawShadowRoundedRect,
  drawCartoonButton,
  drawCartoonPopup,
  drawStar,
  drawCloud,
  ParticleSystem,
  AnimationHelper,
} from '../../utils/ui_helper.js';
import { getGrowthStage, GrowthStage } from './seed_model.js';
import { PetalShapes, ParticleEffects } from './seed_generator.js';

export class SeedRenderer {
  constructor(canvas, context, width, height) {
    this.canvas = canvas;
    this.ctx = context;
    this.width = width;
    this.height = height;
    this.time = 0;
    this.particles = new ParticleSystem();
    this.animHelper = new AnimationHelper();

    // 按钮配置
    this.buttons = [];
    this.initButtons();

    // 装饰元素
    this.clouds = [
      { x: 50, y: 80, scale: 0.6, speed: 0.08 },
      { x: 200, y: 120, scale: 0.4, speed: 0.05 },
      { x: 350, y: 60, scale: 0.5, speed: 0.07 },
    ];

    // 水滴动画
    this.waterDrops = [];

    // 肥料粒子
    this.fertilizerParticles = [];

    // 成就弹窗
    this.achievementPopup = null;
    this.achievementPopupTime = 0;
  }

  initButtons() {
    const btnY = this.height - 100;
    const btnWidth = 100;
    const btnHeight = 50;
    const spacing = 20;
    const totalWidth = btnWidth * 3 + spacing * 2;
    const startX = (this.width - totalWidth) / 2;

    this.buttons = [
      {
        id: 'water',
        text: '浇水',
        x: startX,
        y: btnY,
        width: btnWidth,
        height: btnHeight,
        color: COLORS.primary.blue,
        icon: 'water',
      },
      {
        id: 'fertilize',
        text: '施肥',
        x: startX + btnWidth + spacing,
        y: btnY,
        width: btnWidth,
        height: btnHeight,
        color: COLORS.primary.green,
        icon: 'fertilize',
      },
      {
        id: 'harvest',
        text: '收获',
        x: startX + (btnWidth + spacing) * 2,
        y: btnY,
        width: btnWidth,
        height: btnHeight,
        color: COLORS.primary.orange,
        icon: 'harvest',
      },
    ];
  }

  /**
   * 绘制背景（不包含天空渐变，由天气系统绘制）
   */
  drawBackground() {
    const ctx = this.ctx;

    // 远山
    this.drawHills();

    // 草地
    this.drawGrass();

    // 花盆/土地
    this.drawPot();
  }

  drawHills() {
    const ctx = this.ctx;

    ctx.fillStyle = '#90EE90';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.45);
    ctx.quadraticCurveTo(this.width * 0.25, this.height * 0.35, this.width * 0.5, this.height * 0.42);
    ctx.quadraticCurveTo(this.width * 0.75, this.height * 0.38, this.width, this.height * 0.45);
    ctx.lineTo(this.width, this.height * 0.55);
    ctx.lineTo(0, this.height * 0.55);
    ctx.fill();
  }

  drawGrass() {
    const ctx = this.ctx;

    const grassGradient = ctx.createLinearGradient(0, this.height * 0.5, 0, this.height);
    grassGradient.addColorStop(0, '#4CAF50');
    grassGradient.addColorStop(0.5, '#388E3C');
    grassGradient.addColorStop(1, '#2E7D32');
    ctx.fillStyle = grassGradient;
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.52);
    ctx.quadraticCurveTo(this.width * 0.3, this.height * 0.48, this.width * 0.5, this.height * 0.52);
    ctx.quadraticCurveTo(this.width * 0.7, this.height * 0.5, this.width, this.height * 0.52);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.fill();
  }

  drawPot() {
    const ctx = this.ctx;
    const potX = this.width / 2;
    const potY = this.height * 0.7;

    // 花盆阴影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(potX, potY + 80, 70, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 花盆主体
    const potGradient = ctx.createLinearGradient(potX - 60, potY, potX + 60, potY + 70);
    potGradient.addColorStop(0, '#D2691E');
    potGradient.addColorStop(0.5, '#A0522D');
    potGradient.addColorStop(1, '#8B4513');

    ctx.fillStyle = potGradient;
    ctx.beginPath();
    ctx.moveTo(potX - 55, potY);
    ctx.lineTo(potX - 65, potY + 70);
    ctx.quadraticCurveTo(potX - 65, potY + 80, potX - 50, potY + 80);
    ctx.lineTo(potX + 50, potY + 80);
    ctx.quadraticCurveTo(potX + 65, potY + 80, potX + 65, potY + 70);
    ctx.lineTo(potX + 55, potY);
    ctx.closePath();
    ctx.fill();

    // 花盆边缘
    ctx.fillStyle = '#CD853F';
    ctx.beginPath();
    ctx.ellipse(potX, potY, 58, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 泥土
    ctx.fillStyle = '#5D4037';
    ctx.beginPath();
    ctx.ellipse(potX, potY + 5, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * 绘制动态植物
   */
  drawPlant(plant) {
    const ctx = this.ctx;
    const stage = getGrowthStage(plant.progress);
    const plantX = this.width / 2;
    const potY = this.height * 0.7;
    const plantY = potY - 10;

    ctx.save();

    // 漂浮效果
    const floatOffset = plant.features.floatOffset * Math.sin(this.time * 0.002);
    ctx.translate(0, floatOffset);

    // 空间扭曲效果（等级7+）
    if (plant.level >= 7) {
      this.applyDistortion(ctx, plant, plantX, plantY);
    }

    // 发光效果
    if (plant.features.glowIntensity > 0) {
      this.drawGlow(ctx, plant, plantX, plantY);
    }

    // 根据成长阶段绘制不同形态
    switch (stage.id) {
      case GrowthStage.SEED.id:
        this.drawSeed(plantX, plantY, plant);
        break;
      case GrowthStage.SPROUT.id:
        this.drawSprout(plantX, plantY, plant);
        break;
      case GrowthStage.SEEDLING.id:
        this.drawSeedling(plantX, plantY, plant);
        break;
      case GrowthStage.GROWING.id:
        this.drawGrowing(plantX, plantY, plant);
        break;
      case GrowthStage.BUDDING.id:
        this.drawBudding(plantX, plantY, plant);
        break;
      case GrowthStage.MATURE.id:
        this.drawMature(plantX, plantY, plant);
        break;
    }

    ctx.restore();

    // 绘制粒子效果
    if (plant.features.particleEffect !== ParticleEffects.NONE) {
      this.drawPlantParticles(plant, plantX, plantY);
    }
  }

  /**
   * 应用空间扭曲效果
   */
  applyDistortion(ctx, plant, x, y) {
    const intensity = Math.min(1, (plant.level - 6) * 0.15);
    const wave = Math.sin(this.time * 0.001) * intensity * 5;
    ctx.transform(1 + wave * 0.01, wave * 0.02, 0, 1, 0, 0);
  }

  /**
   * 绘制发光效果
   */
  drawGlow(ctx, plant, x, y) {
    if (!plant.colors.glow) return;

    const intensity = plant.features.glowIntensity;
    const pulse = 0.8 + 0.2 * Math.sin(this.time * 0.003);

    ctx.save();
    ctx.globalAlpha = intensity * pulse * 0.5;

    const glowGradient = ctx.createRadialGradient(x, y - 100, 0, x, y - 100, 100);
    glowGradient.addColorStop(0, plant.colors.glow);
    glowGradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGradient;
    ctx.fillRect(x - 150, y - 250, 300, 300);

    ctx.restore();
  }

  /**
   * 绘制植物粒子效果
   */
  drawPlantParticles(plant, x, y) {
    const ctx = this.ctx;
    const effect = plant.features.particleEffect;

    ctx.save();

    for (let i = 0; i < 5; i++) {
      const angle = (this.time * 0.002 + i * 1.25) % (Math.PI * 2);
      const radius = 60 + Math.sin(this.time * 0.001 + i) * 20;
      const px = x + Math.cos(angle) * radius;
      const py = y - 100 + Math.sin(angle) * radius * 0.5;

      ctx.globalAlpha = 0.5 + Math.sin(this.time * 0.005 + i) * 0.3;

      switch (effect) {
        case ParticleEffects.SPARKLE:
          ctx.fillStyle = '#FFD700';
          this.drawStar(ctx, px, py, 4, 2);
          break;
        case ParticleEffects.STAR:
          ctx.fillStyle = '#FFFFFF';
          this.drawStar(ctx, px, py, 5, 3);
          break;
        case ParticleEffects.BUBBLE:
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.arc(px, py, 5 + Math.random() * 3, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case ParticleEffects.HEART:
          ctx.fillStyle = '#FF69B4';
          this.drawHeart(ctx, px, py, 5);
          break;
        case ParticleEffects.RAINBOW:
          ctx.fillStyle = `hsl(${(this.time * 0.1 + i * 60) % 360}, 70%, 60%)`;
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        case ParticleEffects.VOID:
          ctx.fillStyle = '#4B0082';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
          break;
        case ParticleEffects.GALAXY:
          ctx.fillStyle = `hsl(${(this.time * 0.05 + i * 30) % 360}, 80%, 70%)`;
          this.drawStar(ctx, px, py, 3, 2);
          break;
      }
    }

    ctx.restore();
  }

  /**
   * 绘制星形
   */
  drawStar(ctx, x, y, outerRadius, innerRadius) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const outerAngle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const innerAngle = outerAngle + Math.PI / 5;
      if (i === 0) {
        ctx.moveTo(x + Math.cos(outerAngle) * outerRadius, y + Math.sin(outerAngle) * outerRadius);
      } else {
        ctx.lineTo(x + Math.cos(outerAngle) * outerRadius, y + Math.sin(outerAngle) * outerRadius);
      }
      ctx.lineTo(x + Math.cos(innerAngle) * innerRadius, y + Math.sin(innerAngle) * innerRadius);
    }
    ctx.closePath();
    ctx.fill();
  }

  /**
   * 绘制心形
   */
  drawHeart(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.3);
    ctx.bezierCurveTo(x - size, y - size * 0.5, x - size, y + size * 0.5, x, y + size);
    ctx.bezierCurveTo(x + size, y + size * 0.5, x + size, y - size * 0.5, x, y + size * 0.3);
    ctx.fill();
  }

  // === 成长阶段绘制 ===

  drawSeed(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 2;

    // 种子外壳
    const seedGradient = ctx.createRadialGradient(x - 3, y - 5 + bounce, 0, x, y + bounce, 18);
    seedGradient.addColorStop(0, plant.colors.primary);
    seedGradient.addColorStop(0.7, plant.colors.secondary);
    seedGradient.addColorStop(1, '#333');
    ctx.fillStyle = seedGradient;
    ctx.beginPath();
    ctx.ellipse(x, y - 5 + bounce, 12, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSprout(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 3;

    // 茎
    this.drawStem(ctx, x, y, 45 + bounce, plant);

    // 小叶子
    ctx.fillStyle = '#32CD32';
    ctx.beginPath();
    ctx.ellipse(x - 12, y - 35 + bounce, 10, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 12, y - 38 + bounce, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSeedling(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 4;
    const sway = Math.sin(this.time * 0.002) * 2;

    // 茎
    this.drawStem(ctx, x, y, 80 + bounce, plant);

    // 叶子
    this.drawLeaves(ctx, x, y - 40 + bounce, plant, 2);
  }

  drawGrowing(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 5;
    const sway = Math.sin(this.time * 0.002) * 3;

    // 茎
    this.drawStem(ctx, x, y, 120 + bounce, plant);

    // 叶子
    this.drawLeaves(ctx, x, y - 30 + bounce, plant, 4);

    // 花苞
    ctx.fillStyle = plant.colors.primary;
    ctx.beginPath();
    ctx.ellipse(x + sway, y - 140 + bounce, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBudding(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 5;

    // 茎
    this.drawStem(ctx, x, y, 140, plant);

    // 叶子
    this.drawLeaves(ctx, x, y - 25, plant, 5);

    // 膨胀的花苞
    this.drawBud(ctx, x, y - 160 + bounce, plant);
  }

  drawMature(x, y, plant) {
    const ctx = this.ctx;
    const bounce = Math.sin(this.time * 0.003) * 6;
    const sway = Math.sin(this.time * 0.002) * 4;

    // 茎
    this.drawStem(ctx, x, y, 150, plant);

    // 叶子
    this.drawLeaves(ctx, x, y - 25, plant, plant.features.leafCount);

    // 多头支持
    const headCount = plant.features.headCount || 1;
    for (let h = 0; h < headCount; h++) {
      const headOffset = headCount > 1 ? (h - (headCount - 1) / 2) * 40 : 0;
      this.drawFlower(ctx, x + headOffset + sway, y - 175 + bounce - h * 5, plant);
    }

    // 眼睛和嘴巴
    if (plant.features.hasEyes) {
      this.drawEyes(ctx, x + sway, y - 180 + bounce, plant);
    }
    if (plant.features.hasMouth) {
      this.drawMouth(ctx, x + sway, y - 165 + bounce, plant);
    }

    // 肢体
    if (plant.features.hasLimbs) {
      this.drawLimbs(ctx, x, y - 100, plant);
    }
  }

  // === 组件绘制 ===

  drawStem(ctx, x, y, height, plant) {
    const sway = Math.sin(this.time * 0.002) * 3;
    const style = plant.features.stemStyle || 'curved';

    ctx.strokeStyle = '#228B22';
    ctx.lineWidth = 6 + plant.level * 0.3;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(x, y);

    switch (style) {
      case 'spiral':
        for (let i = 0; i < height; i += 5) {
          const spiralX = x + Math.sin(i * 0.1 + this.time * 0.001) * 10;
          ctx.lineTo(spiralX, y - i);
        }
        break;
      case 'twisted':
        for (let i = 0; i < height; i += 5) {
          const twistX = x + Math.sin(i * 0.2) * 5;
          ctx.lineTo(twistX, y - i);
        }
        break;
      case 'crystalline':
        for (let i = 0; i < height; i += 10) {
          ctx.lineTo(x + (i % 20 === 0 ? 3 : -3), y - i);
        }
        break;
      case 'ethereal':
        ctx.globalAlpha = 0.7;
        ctx.lineTo(x + sway * 0.3, y - height * 0.5);
        ctx.lineTo(x + sway, y - height);
        break;
      default:
        ctx.quadraticCurveTo(x + sway * 0.3, y - height * 0.5, x + sway, y - height);
    }

    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawLeaves(ctx, x, y, plant, count) {
    const bounce = Math.sin(this.time * 0.003) * 2;
    ctx.fillStyle = '#32CD32';

    for (let i = 0; i < count; i++) {
      const leafY = y - i * 25 + bounce;
      const sway = Math.sin(this.time * 0.002 + i) * 3;
      const side = i % 2 === 0 ? -1 : 1;

      ctx.beginPath();
      ctx.ellipse(x + side * 28 + sway, leafY, 22, 10, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBud(ctx, x, y, plant) {
    const pulse = 1 + Math.sin(this.time * 0.004) * 0.1;

    ctx.fillStyle = plant.colors.primary;
    ctx.beginPath();
    ctx.ellipse(x, y, 20 * pulse, 25 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // 花萼
    ctx.fillStyle = '#228B22';
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(angle) * 15, y + 15 + Math.sin(angle) * 5, 10, 5, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFlower(ctx, x, y, plant) {
    const features = plant.features;
    const petalCount = features.petalCount;
    const shape = features.petalShape;

    // 绘制花瓣
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2 + this.time * 0.001 * features.rotationSpeed;
      const petalLength = 20 + plant.level * 2;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // 根据形状绘制不同花瓣
      this.drawPetal(ctx, 0, -petalLength, plant, shape, petalLength);

      ctx.restore();
    }

    // 花心
    this.drawCenter(ctx, x, y, plant);
  }

  drawPetal(ctx, x, y, plant, shape, length) {
    ctx.fillStyle = plant.colors.primary;
    ctx.beginPath();

    switch (shape) {
      case PetalShapes.POINTED:
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + length * 0.3);
        ctx.lineTo(x, y + length);
        ctx.lineTo(x + 8, y + length * 0.3);
        break;
      case PetalShapes.HEART:
        this.drawHeart(ctx, x, y, length * 0.3);
        return;
      case PetalShapes.STAR:
        this.drawStar(ctx, x, y, length * 0.5, length * 0.25);
        return;
      case PetalShapes.CRYSTAL:
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const r = i % 2 === 0 ? length * 0.5 : length * 0.25;
          if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        break;
      case PetalShapes.TENTACLE:
        ctx.moveTo(x, 0);
        for (let i = 0; i <= length; i += 5) {
          const wave = Math.sin(i * 0.3) * 5;
          ctx.lineTo(x + wave, -i);
        }
        ctx.lineTo(x + 5, -length);
        ctx.lineTo(x - 5, -length);
        for (let i = length; i >= 0; i -= 5) {
          const wave = Math.sin(i * 0.3) * 5;
          ctx.lineTo(x + wave, -i);
        }
        break;
      case PetalShapes.FLAME:
        const flicker = Math.sin(this.time * 0.01) * 3;
        ctx.moveTo(x, -length - flicker);
        ctx.quadraticCurveTo(x + 12 + flicker, -length * 0.5, x, 0);
        ctx.quadraticCurveTo(x - 12 - flicker, -length * 0.5, x, -length - flicker);
        break;
      case PetalShapes.VOID:
        ctx.globalAlpha = 0.7;
        ctx.arc(x, y, length * 0.4, 0, Math.PI * 2);
        ctx.globalAlpha = 1;
        break;
      default: // ROUND
        ctx.ellipse(x, y, 8, length * 0.5, 0, 0, Math.PI * 2);
    }

    ctx.closePath();
    ctx.fill();
  }

  drawCenter(ctx, x, y, plant) {
    const centerSize = 10 + plant.level;

    // 外圈
    ctx.fillStyle = plant.colors.secondary;
    ctx.beginPath();
    ctx.arc(x, y, centerSize, 0, Math.PI * 2);
    ctx.fill();

    // 内圈
    if (plant.colors.glow) {
      ctx.fillStyle = plant.colors.glow;
    } else {
      ctx.fillStyle = '#FFD700';
    }
    ctx.beginPath();
    ctx.arc(x, y, centerSize * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEyes(ctx, x, y, plant) {
    const eyeCount = plant.features.eyeCount;
    const spacing = 15;

    for (let i = 0; i < eyeCount; i++) {
      const offsetX = (i - (eyeCount - 1) / 2) * spacing;
      const eyeX = x + offsetX;
      const eyeY = y + (i % 2 === 0 ? 0 : 5);

      // 眼白
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(eyeX, eyeY, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // 瞳孔 - 跟随时间移动
      const lookX = Math.sin(this.time * 0.002 + i) * 2;
      const lookY = Math.cos(this.time * 0.002 + i) * 1;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(eyeX + lookX, eyeY + lookY, 3, 0, Math.PI * 2);
      ctx.fill();

      // 高光
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(eyeX + lookX + 1, eyeY + lookY - 1, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMouth(ctx, x, y, plant) {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    // 微笑
    ctx.beginPath();
    ctx.arc(x, y, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  drawLimbs(ctx, x, y, plant) {
    const limbCount = plant.features.limbCount;

    for (let i = 0; i < limbCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const limbY = y + Math.floor(i / 2) * 20;
      const wave = Math.sin(this.time * 0.003 + i) * 10;

      ctx.strokeStyle = '#228B22';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(x, limbY);
      ctx.quadraticCurveTo(x + side * 30, limbY + 10, x + side * 40 + wave, limbY - 10);
      ctx.stroke();

      // 小手/叶子
      ctx.fillStyle = '#32CD32';
      ctx.beginPath();
      ctx.arc(x + side * 40 + wave, limbY - 10, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === UI 绘制 ===

  drawStatusBar(plant) {
    const ctx = this.ctx;
    const barWidth = 150;
    const barHeight = 16;
    const startX = 20;
    const startY = 70;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    drawRoundedRect(ctx, startX - 10, startY - 35, barWidth + 20, 130, 10);

    // 水分条
    this.drawProgressBar(startX, startY, barWidth, barHeight, plant.water, '水分', COLORS.primary.blue);

    // 养分条
    this.drawProgressBar(startX, startY + 35, barWidth, barHeight, plant.nutrient, '养分', COLORS.primary.green);

    // 健康度
    this.drawProgressBar(startX, startY + 70, barWidth, barHeight, plant.health, '健康', COLORS.primary.pink);
  }

  drawProgressBar(x, y, width, height, value, label, color) {
    const ctx = this.ctx;

    // 标签
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 5);

    // 背景
    ctx.fillStyle = '#E0E0E0';
    drawRoundedRect(ctx, x, y, width, height, height / 2);

    // 进度
    if (value > 0) {
      const progressWidth = width * Math.min(1, Math.max(0, value));
      ctx.fillStyle = color;
      drawRoundedRect(ctx, x, y, progressWidth, height, height / 2);
    }

    // 百分比
    ctx.fillStyle = '#333';
    ctx.font = '10px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(value * 100)}%`, x + width + 25, y + 12);
  }

  drawPlantInfo(plant) {
    const ctx = this.ctx;

    // 稀有度标签
    ctx.fillStyle = plant.rarityColor;
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`[${plant.rarityName}]`, this.width / 2, 160);

    // 植物名称
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(plant.name, this.width / 2, 185);

    // 等级
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial';
    ctx.fillText(`Lv.${plant.level}`, this.width / 2, 205);
  }

  drawGrowthProgress(plant) {
    const ctx = this.ctx;
    const stage = getGrowthStage(plant.progress);

    // 右上角显示
    const x = this.width - 20;
    const y = 70;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    drawRoundedRect(ctx, x - 110, y - 25, 120, 50, 10);

    // 阶段名称
    ctx.fillStyle = '#333';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(stage.name, x - 10, y);

    // 进度
    ctx.font = '12px Arial';
    ctx.fillStyle = '#666';
    ctx.fillText(`${Math.round(plant.progress * 100)}%`, x - 10, y + 18);
  }

  drawButtons(plant) {
    const ctx = this.ctx;

    this.buttons.forEach(btn => {
      const isEnabled = this.isButtonEnabled(btn.id, plant);
      const alpha = isEnabled ? 1 : 0.5;

      ctx.save();
      ctx.globalAlpha = alpha;

      drawCartoonButton(ctx, btn.x, btn.y, btn.width, btn.height, btn.text, btn.color);

      ctx.restore();
    });
  }

  isButtonEnabled(buttonId, plant) {
    switch (buttonId) {
      case 'water':
        return plant.water < 1;
      case 'fertilize':
        return plant.nutrient < 1;
      case 'harvest':
        return plant.isMature();
      default:
        return true;
    }
  }

  // === 动画效果 ===

  drawWaterAnimation() {
    const ctx = this.ctx;

    this.waterDrops = this.waterDrops.filter(drop => {
      drop.y += drop.speed;
      drop.alpha -= 0.02;

      if (drop.alpha <= 0) return false;

      ctx.save();
      ctx.globalAlpha = drop.alpha;
      ctx.fillStyle = COLORS.primary.blue;

      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y - drop.size);
      ctx.quadraticCurveTo(drop.x + drop.size, drop.y, drop.x, drop.y + drop.size);
      ctx.quadraticCurveTo(drop.x - drop.size, drop.y, drop.x, drop.y - drop.size);
      ctx.fill();

      ctx.restore();
      return true;
    });
  }

  drawFertilizerAnimation() {
    const ctx = this.ctx;

    this.fertilizerParticles = this.fertilizerParticles.filter(p => {
      p.y += p.vy;
      p.x += p.vx;
      p.alpha -= 0.015;

      if (p.alpha <= 0) return false;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      return true;
    });
  }

  addWaterDrops(x, y) {
    for (let i = 0; i < 8; i++) {
      this.waterDrops.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y - 50 + Math.random() * 30,
        size: 5 + Math.random() * 5,
        speed: 3 + Math.random() * 2,
        alpha: 1,
      });
    }
  }

  addFertilizerEffect(x, y) {
    for (let i = 0; i < 12; i++) {
      this.fertilizerParticles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + Math.random() * 20,
        vx: (Math.random() - 0.5) * 2,
        vy: -2 - Math.random() * 2,
        size: 3 + Math.random() * 3,
        alpha: 1,
      });
    }
  }

  addHarvestEffect(x, y) {
    this.particles.emit(x, y, 20, {
      colors: [COLORS.highlight, COLORS.primary.orange, COLORS.primary.pink],
      speed: 8,
      maxSize: 10,
    });
  }

  showAchievement(achievement) {
    this.achievementPopup = achievement;
    this.achievementPopupTime = Date.now();
  }

  drawAchievementPopup() {
    if (!this.achievementPopup) return;

    const elapsed = Date.now() - this.achievementPopupTime;
    if (elapsed > 3000) {
      this.achievementPopup = null;
      return;
    }

    const ctx = this.ctx;
    const achievement = this.achievementPopup;
    const alpha = elapsed < 2500 ? 1 : (3000 - elapsed) / 500;

    ctx.save();
    ctx.globalAlpha = alpha;

    const popupWidth = 200;
    const popupHeight = 80;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = 100;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    drawRoundedRect(ctx, popupX, popupY, popupWidth, popupHeight, 10);

    // 图标
    ctx.font = '32px Arial';
    ctx.fillText(achievement.icon, popupX + 30, popupY + 50);

    // 标题
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('成就解锁!', popupX + 70, popupY + 30);

    // 成就名称
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '14px Arial';
    ctx.fillText(achievement.name, popupX + 70, popupY + 55);

    ctx.restore();
  }

  // === 弹窗 ===

  drawHarvestPopup(reward, totalCoins, plant) {
    const ctx = this.ctx;
    const popupWidth = 280;
    const popupHeight = 250;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    drawCartoonPopup(ctx, popupX, popupY, popupWidth, popupHeight, '收获成功!', '', {
      bgColor: COLORS.white,
      borderColor: plant ? plant.rarityColor : COLORS.primary.orange,
    });

    // 植物名称
    if (plant) {
      ctx.fillStyle = plant.rarityColor;
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`[${plant.rarityName}] ${plant.name}`, this.width / 2, popupY + 80);

      ctx.fillStyle = '#666';
      ctx.font = '12px Arial';
      ctx.fillText(`Lv.${plant.level}`, this.width / 2, popupY + 100);
    }

    // 奖励金币
    ctx.fillStyle = COLORS.primary.orange;
    ctx.font = 'bold 36px Arial';
    ctx.fillText(`+${reward}`, this.width / 2, popupY + 145);

    // 金币图标
    ctx.fillStyle = COLORS.highlight;
    ctx.beginPath();
    ctx.arc(this.width / 2 - 40, popupY + 135, 12, 0, Math.PI * 2);
    ctx.fill();

    // 总金币
    ctx.fillStyle = '#666';
    ctx.font = '16px Arial';
    ctx.fillText(`总金币: ${totalCoins}`, this.width / 2, popupY + 180);

    // 提示
    ctx.fillStyle = COLORS.primary.green;
    ctx.font = '14px Arial';
    ctx.fillText('点击继续种植', this.width / 2, popupY + 220);
  }

  drawShopPopup(shopOptions, currentCoins, selectedIndex) {
    const ctx = this.ctx;
    const popupWidth = this.width - 40;
    const popupHeight = 350;
    const popupX = 20;
    const popupY = 100;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    drawRoundedRect(ctx, popupX, popupY, popupWidth, popupHeight, 15);

    // 标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('种子商店', this.width / 2, popupY + 35);

    // 金币显示
    ctx.fillStyle = COLORS.primary.orange;
    ctx.font = '14px Arial';
    ctx.fillText(`金币: ${currentCoins}`, this.width / 2, popupY + 55);

    // 种子选项
    const itemHeight = 55;
    const startY = popupY + 75;

    shopOptions.forEach((option, index) => {
      const y = startY + index * itemHeight;
      const isSelected = index === selectedIndex;

      // 背景
      if (isSelected) {
        ctx.fillStyle = 'rgba(76, 175, 80, 0.2)';
        drawRoundedRect(ctx, popupX + 10, y, popupWidth - 20, itemHeight - 5, 8);
      }

      // 颜色指示
      ctx.fillStyle = option.colors.primary;
      ctx.beginPath();
      ctx.arc(popupX + 35, y + 25, 15, 0, Math.PI * 2);
      ctx.fill();

      // 稀有度标签
      ctx.fillStyle = option.rarityColor;
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(option.rarityName, popupX + 55, y + 18);

      // 名称
      ctx.fillStyle = '#333';
      ctx.font = '14px Arial';
      ctx.fillText(option.name, popupX + 55, y + 35);

      // 等级
      ctx.fillStyle = '#666';
      ctx.font = '12px Arial';
      ctx.fillText(`Lv.${option.level}`, popupX + 55, y + 48);

      // 价格
      const canAfford = currentCoins >= option.price;
      ctx.fillStyle = canAfford ? COLORS.primary.orange : '#999';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`${option.price}`, popupWidth - 10, y + 35);
    });

    ctx.textAlign = 'left';
  }

  // === 更新和渲染 ===

  update(deltaTime) {
    this.time += deltaTime;
    this.particles.update();
    this.animHelper.update(deltaTime);
  }

  render(gameState) {
    // 天气背景由游戏主类绘制
    this.drawBackground();

    if (gameState.plant) {
      this.drawPlant(gameState.plant);
      this.drawStatusBar(gameState.plant);
      this.drawGrowthProgress(gameState.plant);
      this.drawPlantInfo(gameState.plant);
    }

    this.drawWaterAnimation();
    this.drawFertilizerAnimation();
    this.particles.draw(this.ctx);

    if (gameState.state === 'PLAYING' && gameState.plant) {
      this.drawButtons(gameState.plant);
    } else if (gameState.state === 'HARVESTED') {
      this.drawHarvestPopup(gameState.lastReward, gameState.totalCoins, gameState.plant);
    }

    // 成就弹窗
    this.drawAchievementPopup();
  }

  getClickedButton(x, y) {
    for (const btn of this.buttons) {
      if (x >= btn.x && x <= btn.x + btn.width && y >= btn.y && y <= btn.y + btn.height) {
        return btn.id;
      }
    }
    return null;
  }
}