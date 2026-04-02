/**
 * 微信小游戏：跳一跳 (Jump and Jump)
 * 卡通风格美化版 - 增强版
 *
 * 新增功能：
 * - 滑动控制：滑动屏幕决定跳跃方向
 * - 连跳奖励：连续落在平台中心获得加成
 * - 特殊平台：弹簧、移动、易碎、金币平台
 * - 收集系统：金币和星星收集
 */

import {
  COLORS,
  drawGradientBackground,
  drawRoundedRect,
  drawShadowRoundedRect,
  drawCartoonEyes,
  drawSmile,
  drawSurprisedMouth,
  drawCloud,
  drawScoreLabel,
  drawCartoonPopup,
  drawStar,
  AnimationHelper,
  ParticleSystem,
} from '../../utils/ui_helper.js';
import { saveJumpHighScore, loadJumpHighScore } from '../../utils/storage.js';
import { getUniversalAdManager, RewardTypes } from '../../utils/universal_ad_manager.js';

// 平台类型
const PlatformType = {
  NORMAL: 'normal',       // 普通平台
  SPRING: 'spring',       // 弹簧平台 - 跳得更高
  MOVING: 'moving',       // 移动平台 - 左右移动
  FRAGILE: 'fragile',     // 易碎平台 - 站立后碎裂
  COIN: 'coin',           // 金币平台 - 获得额外金币
};

export class JumpGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.CONFIG = {
      GRAVITY: 0.5,
      MAX_CHARGE_TIME: 1500,
      CHARGE_COEFFICIENT: 0.05,
      PLATFORM_WIDTH: 80,
      PLATFORM_HEIGHT: 40,
      PLAYER_SIZE: 35,
      SPRING_BOOST: 1.5,     // 弹簧平台跳跃加成
    };

    this.animHelper = new AnimationHelper();
    this.particles = new ParticleSystem();
    this.time = 0;

    // 广告系统
    this.adManager = getUniversalAdManager();
    this.doubleRewardApplied = false;
    this.hasUsedRevive = false;
    this.adButtons = {};

    // 平台颜色主题
    this.platformColors = [
      { main: '#10B981', shadow: '#059669', light: '#34D399' },
      { main: '#3B82F6', shadow: '#2563EB', light: '#60A5FA' },
      { main: '#8B5CF6', shadow: '#7C3AED', light: '#A78BFA' },
      { main: '#EC4899', shadow: '#DB2777', light: '#F472B6' },
      { main: '#F59E0B', shadow: '#D97706', light: '#FBBF24' },
    ];

    // 触摸状态
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchCurrentX = 0;
    this.touchCurrentY = 0;
    this.isSwiping = false;

    // 方向指示器
    this.directionIndicator = { angle: 0, active: false };

    this.init();
  }

  init() {
    this.score = 0;
    this.coins = 0;
    this.stars = 0;
    this.highScore = loadJumpHighScore();
    this.gameState = 'IDLE';
    this.chargeStartTime = 0;
    this.chargeAmount = 0;

    // 重置广告状态
    this.doubleRewardApplied = false;
    this.hasUsedRevive = false;
    this.adButtons = {};

    // 连跳系统
    this.perfectLanding = 0;  // 完美落地次数
    this.combo = 0;           // 连击数
    this.lastLandingTime = 0;

    // 初始化平台
    this.platforms = [];
    const startPlatform = {
      x: this.width / 2 - this.CONFIG.PLATFORM_WIDTH / 2,
      y: this.height - 150,
      width: this.CONFIG.PLATFORM_WIDTH,
      height: this.CONFIG.PLATFORM_HEIGHT,
      colorIndex: 0,
      type: PlatformType.NORMAL,
      movingDir: 0,
      fragile: false,
    };
    this.platforms.push(startPlatform);

    // 初始化玩家
    this.player = {
      x: startPlatform.x + this.CONFIG.PLATFORM_WIDTH / 2,
      y: startPlatform.y - this.CONFIG.PLAYER_SIZE / 2,
      vx: 0,
      vy: 0,
      squash: 1,
      stretch: 1,
      onSpring: false,
    };

    // 空中收集物
    this.collectibles = [];

    // 飘字效果
    this.floatingTexts = [];

    this.spawnPlatform();

    // 云朵装饰
    this.clouds = [];
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.4,
        scale: Math.random() * 0.5 + 0.3,
        speed: Math.random() * 0.3 + 0.1,
      });
    }
  }

  /**
   * 生成下一个平台
   */
  spawnPlatform() {
    const lastPlatform = this.platforms[this.platforms.length - 1];
    const distance = 100 + Math.random() * 150;
    const direction = Math.random() > 0.5 ? 1 : -1;

    // 随机平台类型
    const platformType = this.getRandomPlatformType();

    const nextPlatform = {
      x: lastPlatform.x + direction * distance,
      y: lastPlatform.y - 100,
      width: this.CONFIG.PLATFORM_WIDTH,
      height: this.CONFIG.PLATFORM_HEIGHT,
      colorIndex: (this.platforms.length) % this.platformColors.length,
      type: platformType,
      movingDir: platformType === PlatformType.MOVING ? (Math.random() > 0.5 ? 1 : -1) : 0,
      fragile: false,
      originalX: 0,
    };
    nextPlatform.originalX = nextPlatform.x;

    if (nextPlatform.x < 20) nextPlatform.x = 20;
    if (nextPlatform.x > this.width - this.CONFIG.PLATFORM_WIDTH - 20) {
      nextPlatform.x = this.width - this.CONFIG.PLATFORM_WIDTH - 20;
    }

    this.platforms.push(nextPlatform);

    // 生成收集物
    this.spawnCollectibles(nextPlatform);
  }

  /**
   * 获取随机平台类型
   */
  getRandomPlatformType() {
    const rand = Math.random();
    const score = this.score;

    // 随着分数增加，特殊平台出现概率增加
    if (rand < 0.03) return PlatformType.SPRING;          // 3% 弹簧
    if (rand < 0.06 + score * 0.002) return PlatformType.MOVING;  // 移动平台
    if (rand < 0.08 + score * 0.003) return PlatformType.FRAGILE; // 易碎平台
    if (rand < 0.12) return PlatformType.COIN;            // 4% 金币平台

    return PlatformType.NORMAL;
  }

  /**
   * 生成收集物
   */
  spawnCollectibles(platform) {
    // 30%概率生成星星
    if (Math.random() < 0.3) {
      this.collectibles.push({
        x: platform.x + platform.width / 2 + (Math.random() - 0.5) * 50,
        y: platform.y - 60 - Math.random() * 40,
        type: 'star',
        collected: false,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }

    // 20%概率生成金币
    if (Math.random() < 0.2) {
      this.collectibles.push({
        x: platform.x + platform.width / 2 + (Math.random() - 0.5) * 60,
        y: platform.y - 80 - Math.random() * 30,
        type: 'coin',
        collected: false,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
  }

  handleTouchStart(res) {
    if (this.gameState === 'OVER') {
      const touch = res.touches[0];
      const tx = touch.clientX;
      const ty = touch.clientY;

      // 检查广告按钮点击
      if (this.handleGameOverAdClick(tx, ty)) {
        return;
      }

      this.init();
      return;
    }

    const touch = res.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;
    this.isSwiping = true;

    if (this.gameState === 'IDLE') {
      this.gameState = 'CHARGING';
      this.chargeStartTime = Date.now();
    }
  }

  /**
   * 处理游戏结束时的广告按钮点击
   */
  handleGameOverAdClick(tx, ty) {
    // 双倍奖励按钮
    if (this.adButtons.doubleReward) {
      const btn = this.adButtons.doubleReward;
      if (tx >= btn.x && tx <= btn.x + btn.width &&
          ty >= btn.y && ty <= btn.y + btn.height) {
        if (!this.doubleRewardApplied && btn.canWatch) {
          this.adManager.showRewardedAd(RewardTypes.DOUBLE_REWARD.id, () => {
            this.doubleRewardApplied = true;
            this.score *= 2;
            if (this.score > this.highScore) {
              saveJumpHighScore(this.score);
              this.highScore = this.score;
            }
          });
        }
        return true;
      }
    }

    // 复活按钮
    if (this.adButtons.revive) {
      const btn = this.adButtons.revive;
      if (tx >= btn.x && tx <= btn.x + btn.width &&
          ty >= btn.y && ty <= btn.y + btn.height) {
        if (!this.hasUsedRevive && btn.canWatch) {
          this.adManager.showRewardedAd(RewardTypes.REVIVE.id, () => {
            this.hasUsedRevive = true;
            this.revive();
          });
        }
        return true;
      }
    }

    return false;
  }

  /**
   * 复活继续游戏
   */
  revive() {
    this.gameState = 'IDLE';
    // 确保玩家在最后一个平台上
    const lastPlatform = this.platforms[this.platforms.length - 1];
    this.player.x = lastPlatform.x + lastPlatform.width / 2;
    this.player.y = lastPlatform.y - this.CONFIG.PLAYER_SIZE;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = true;
  }

  handleTouchMove(res) {
    if (!this.isSwiping || this.gameState !== 'CHARGING') return;

    const touch = res.touches[0];
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;

    // 计算滑动方向
    const dx = this.touchCurrentX - this.touchStartX;
    const dy = this.touchCurrentY - this.touchStartY;

    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      this.directionIndicator.active = true;
      this.directionIndicator.angle = Math.atan2(dy, dx);
    }
  }

  handleTouchEnd() {
    this.isSwiping = false;
    this.directionIndicator.active = false;

    if (this.gameState === 'CHARGING') {
      const chargeTime = Math.min(Date.now() - this.chargeStartTime, this.CONFIG.MAX_CHARGE_TIME);
      const jumpPower = chargeTime * this.CONFIG.CHARGE_COEFFICIENT;

      // 计算跳跃方向
      const dx = this.touchCurrentX - this.touchStartX;
      const dy = this.touchCurrentY - this.touchStartY;

      let jumpAngle;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        // 有滑动：使用滑动方向
        jumpAngle = Math.atan2(dy, dx);
      } else {
        // 无滑动：自动瞄准下一个平台
        const targetPlatform = this.platforms[this.platforms.length - 1];
        const targetDx = targetPlatform.x + targetPlatform.width / 2 - this.player.x;
        const targetDy = targetPlatform.y - this.player.y;
        jumpAngle = Math.atan2(targetDy, targetDx);
      }

      this.player.vx = Math.cos(jumpAngle) * jumpPower;
      this.player.vy = Math.sin(jumpAngle) * jumpPower - 5; // 增加向上分量

      // 限制最大速度
      const maxV = 25;
      const currentSpeed = Math.sqrt(this.player.vx * this.player.vx + this.player.vy * this.player.vy);
      if (currentSpeed > maxV) {
        this.player.vx = (this.player.vx / currentSpeed) * maxV;
        this.player.vy = (this.player.vy / currentSpeed) * maxV;
      }

      this.gameState = 'JUMPING';
      this.player.squash = 1;
      this.player.stretch = 1;
      this.player.onSpring = false;
    }
  }

  update() {
    this.time += 16;

    // 更新移动平台
    this.updateMovingPlatforms();

    // 更新收集物
    this.updateCollectibles();

    if (this.gameState === 'CHARGING') {
      const chargeTime = Date.now() - this.chargeStartTime;
      this.chargeAmount = Math.min(chargeTime / this.CONFIG.MAX_CHARGE_TIME, 1);
      // 蓄力时压缩效果
      this.player.squash = 1 - this.chargeAmount * 0.3;
      this.player.stretch = 1 + this.chargeAmount * 0.2;
    }

    if (this.gameState === 'JUMPING') {
      this.player.vy += this.CONFIG.GRAVITY;
      this.player.x += this.player.vx;
      this.player.y += this.player.vy;

      // 跳跃时拉伸效果
      const speed = Math.sqrt(this.player.vx * this.player.vx + this.player.vy * this.player.vy);
      this.player.stretch = 1 + Math.min(speed * 0.02, 0.3);
      this.player.squash = 1 / this.player.stretch;

      // 检查收集物
      this.checkCollectibles();

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (
          this.player.vy > 0 &&
          this.player.x > p.x &&
          this.player.x < p.x + p.width &&
          this.player.y + this.CONFIG.PLAYER_SIZE / 2 > p.y &&
          this.player.y + this.CONFIG.PLAYER_SIZE / 2 < p.y + p.height + this.player.vy
        ) {
          // 检查是否是易碎平台
          if (p.type === PlatformType.FRAGILE && !p.fragile) {
            p.fragile = true;
            // 易碎平台：短暂停留后碎裂
            setTimeout(() => {
              const idx = this.platforms.indexOf(p);
              if (idx > -1) {
                // 碎裂粒子效果
                this.particles.emit(p.x + p.width / 2, p.y, 20, {
                  colors: ['#A78BFA', '#8B5CF6'],
                  speed: 8,
                });
              }
            }, 200);
            continue;
          }

          if (p.fragile) continue;

          this.player.y = p.y - this.CONFIG.PLAYER_SIZE / 2;
          this.player.vx = 0;
          this.player.vy = 0;

          if (i === this.platforms.length - 1) {
            // 计算落地得分
            const landingScore = this.calculateLandingScore(p);
            this.score += landingScore;

            // 检查是否在弹簧平台
            if (p.type === PlatformType.SPRING) {
              this.player.onSpring = true;
            }

            this.gameState = 'IDLE';

            // 庆祝粒子
            this.particles.emit(this.player.x, this.player.y, 15, {
              colors: [COLORS.primary.green, COLORS.highlight, COLORS.primary.blue],
            });

            this.spawnPlatform();
            this.scrollCamera();
          } else {
            this.gameState = 'IDLE';
            this.combo = 0;
            this.perfectLanding = 0;
          }

          // 落地弹跳效果
          this.player.squash = 0.7;
          this.player.stretch = 1.3;
          return;
        }
      }

      if (this.player.y > this.height) {
        this.gameState = 'OVER';
        if (this.score > this.highScore) {
          saveJumpHighScore(this.score);
        }
      }
    }

    // 弹簧平台自动弹跳
    if (this.gameState === 'IDLE' && this.player.onSpring) {
      // 找到玩家所在的弹簧平台
      const currentPlatform = this.findPlayerPlatform();
      if (currentPlatform && currentPlatform.type === PlatformType.SPRING) {
        this.player.vy = -15 * this.CONFIG.SPRING_BOOST;
        this.player.onSpring = false;
        this.gameState = 'JUMPING';

        // 弹簧粒子效果
        this.particles.emit(this.player.x, this.player.y + this.CONFIG.PLAYER_SIZE / 2, 10, {
          colors: [COLORS.primary.green, COLORS.highlight],
          speed: 5,
        });
      }
    }

    // 恢复正常形状
    if (this.gameState === 'IDLE') {
      this.player.squash += (1 - this.player.squash) * 0.1;
      this.player.stretch += (1 - this.player.stretch) * 0.1;
    }

    // 更新飘字
    this.floatingTexts = this.floatingTexts.filter(ft => {
      ft.y -= 1;
      ft.alpha -= 0.02;
      return ft.alpha > 0;
    });

    this.particles.update();
  }

  /**
   * 找到玩家所在的平台
   */
  findPlayerPlatform() {
    for (const p of this.platforms) {
      if (
        this.player.x > p.x &&
        this.player.x < p.x + p.width &&
        Math.abs(this.player.y + this.CONFIG.PLAYER_SIZE / 2 - p.y) < 5
      ) {
        return p;
      }
    }
    return null;
  }

  /**
   * 更新移动平台
   */
  updateMovingPlatforms() {
    this.platforms.forEach(p => {
      if (p.type === PlatformType.MOVING) {
        p.x += p.movingDir * 1.5;

        // 边界检测
        if (p.x < 20 || p.x > this.width - p.width - 20) {
          p.movingDir *= -1;
        }
      }
    });
  }

  /**
   * 更新收集物
   */
  updateCollectibles() {
    this.collectibles.forEach(c => {
      if (!c.collected) {
        c.bobOffset += 0.05;
      }
    });
  }

  /**
   * 检查收集物碰撞
   */
  checkCollectibles() {
    this.collectibles.forEach(c => {
      if (c.collected) return;

      const dx = this.player.x - c.x;
      const dy = this.player.y - c.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 30) {
        c.collected = true;

        if (c.type === 'star') {
          this.stars++;
          this.score += 2;
          this.showFloatingText(c.x, c.y, '+2', COLORS.highlight);
        } else if (c.type === 'coin') {
          this.coins++;
          this.score += 1;
          this.showFloatingText(c.x, c.y, '+1', COLORS.primary.orange);
        }

        // 收集粒子
        this.particles.emit(c.x, c.y, 8, {
          colors: [c.type === 'star' ? COLORS.highlight : COLORS.primary.orange],
          speed: 5,
        });
      }
    });
  }

  /**
   * 显示飘字
   */
  showFloatingText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, alpha: 1 });
  }

  /**
   * 计算落地得分
   */
  calculateLandingScore(platform) {
    const now = Date.now();
    let score = 1;

    // 检查是否落在平台中心（完美落地）
    const platformCenter = platform.x + platform.width / 2;
    const distanceFromCenter = Math.abs(this.player.x - platformCenter);
    const isPerfect = distanceFromCenter < 15;

    if (isPerfect) {
      this.perfectLanding++;
      this.combo++;

      // 完美落地奖励
      score += 1;

      // 连击奖励
      if (this.combo >= 3) {
        score += Math.floor(this.combo / 3);
      }

      // 完美落地提示
      this.showFloatingText(this.player.x, this.player.y - 40, '完美!', COLORS.primary.purple);

      // 完美落地粒子
      this.particles.emit(this.player.x, this.player.y, 10, {
        colors: [COLORS.primary.purple, COLORS.highlight],
        speed: 6,
      });
    } else {
      this.combo = 0;
    }

    // 金币平台奖励
    if (platform.type === PlatformType.COIN) {
      this.coins += 3;
      score += 3;
      this.showFloatingText(this.player.x, this.player.y - 60, '+3金币', COLORS.primary.orange);
    }

    this.lastLandingTime = now;
    return score;
  }

  scrollCamera() {
    const targetY = this.height - 150;
    const dy = targetY - this.platforms[this.platforms.length - 1].y;

    this.platforms.forEach(p => p.y += dy);
    this.player.y += dy;

    // 移动收集物
    this.collectibles.forEach(c => c.y += dy);

    // 清理过远的收集物和平台
    this.collectibles = this.collectibles.filter(c => c.y < this.height + 100 && !c.collected);
    this.platforms = this.platforms.filter(p => p.y < this.height + 100);
  }

  draw() {
    const ctx = this.context;

    // 天空渐变背景
    drawGradientBackground(ctx, this.width, this.height, '#E0F2FE', '#FFFFFF');

    // 远处山丘剪影
    this.drawHills();

    // 绘制云朵
    this.clouds.forEach(cloud => {
      const moveX = (this.time * cloud.speed * 0.05) % (this.width + 200) - 100;
      drawCloud(ctx, moveX, cloud.y, cloud.scale, 'rgba(255,255,255,0.8)');
    });

    // 绘制收集物
    this.drawCollectibles();

    // 绘制平台
    this.platforms.forEach((p, index) => {
      this.drawPlatform(p, index === 0);
    });

    // 绘制玩家
    this.drawPlayer();

    // 粒子效果
    this.particles.draw(ctx);

    // 飘字效果
    this.drawFloatingTexts();

    // UI元素
    drawScoreLabel(ctx, 20, 50, this.score, { bgColor: COLORS.primary.purple });

    // 金币和星星
    this.drawCollectibleCount();

    // 连击显示
    if (this.combo >= 2) {
      this.drawCombo();
    }

    // 蓄力指示器
    if (this.gameState === 'CHARGING') {
      this.drawChargeIndicator();
      // 方向指示器
      if (this.directionIndicator.active) {
        this.drawDirectionIndicator();
      }
    }

    if (this.gameState === 'OVER') {
      this.drawGameOver();
    }
  }

  /**
   * 绘制收集物数量
   */
  drawCollectibleCount() {
    const ctx = this.context;

    // 金币
    ctx.fillStyle = COLORS.primary.orange;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`🪙 ${this.coins}`, 20, 80);

    // 星星
    ctx.fillStyle = COLORS.highlight;
    ctx.fillText(`⭐ ${this.stars}`, 20, 105);
  }

  /**
   * 绘制连击
   */
  drawCombo() {
    const ctx = this.context;
    const comboX = this.width / 2;
    const comboY = 80;

    ctx.save();
    const scale = 1 + Math.sin(this.time * 0.01) * 0.1;
    ctx.translate(comboX, comboY);
    ctx.scale(scale, scale);

    ctx.fillStyle = COLORS.primary.pink;
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.combo}连击!`, 0, 0);

    ctx.restore();
  }

  /**
   * 绘制收集物
   */
  drawCollectibles() {
    const ctx = this.context;

    this.collectibles.forEach(c => {
      if (c.collected) return;

      const bobY = Math.sin(c.bobOffset) * 5;

      ctx.save();
      ctx.translate(c.x, c.y + bobY);

      if (c.type === 'star') {
        // 星星
        drawStar(ctx, 0, 0, 12, COLORS.highlight, 5);

        // 发光效果
        ctx.globalAlpha = 0.3 + Math.sin(this.time * 0.01) * 0.2;
        drawStar(ctx, 0, 0, 16, COLORS.highlight, 5);
      } else if (c.type === 'coin') {
        // 金币
        ctx.fillStyle = COLORS.primary.orange;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();

        // 金币高光
        ctx.fillStyle = '#FCD34D';
        ctx.beginPath();
        ctx.arc(-3, -3, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  /**
   * 绘制方向指示器
   */
  drawDirectionIndicator() {
    const ctx = this.context;
    const { angle } = this.directionIndicator;
    const length = 80;

    const startX = this.player.x;
    const startY = this.player.y;
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;

    ctx.save();
    ctx.strokeStyle = COLORS.primary.blue;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.6;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // 箭头
    const arrowSize = 10;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - Math.cos(angle - 0.5) * arrowSize, endY - Math.sin(angle - 0.5) * arrowSize);
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - Math.cos(angle + 0.5) * arrowSize, endY - Math.sin(angle + 0.5) * arrowSize);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 绘制飘字
   */
  drawFloatingTexts() {
    const ctx = this.context;

    this.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  drawHills() {
    const ctx = this.context;

    // 远处山丘
    ctx.fillStyle = '#D1FAE5';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.7);
    ctx.quadraticCurveTo(this.width * 0.25, this.height * 0.5, this.width * 0.5, this.height * 0.65);
    ctx.quadraticCurveTo(this.width * 0.75, this.height * 0.55, this.width, this.height * 0.7);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.fill();

    // 近处山丘
    ctx.fillStyle = '#A7F3D0';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.8);
    ctx.quadraticCurveTo(this.width * 0.3, this.height * 0.7, this.width * 0.6, this.height * 0.78);
    ctx.quadraticCurveTo(this.width * 0.8, this.height * 0.72, this.width, this.height * 0.8);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.fill();
  }

  drawPlatform(platform, isFirst = false) {
    const ctx = this.context;
    const colors = this.platformColors[platform.colorIndex];
    const { x, y, width, height, type } = platform;

    // 易碎平台碎裂效果
    if (platform.fragile) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.restore();
      return;
    }

    // 平台阴影
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    drawRoundedRect(ctx, x + 3, y + 5, width, height, 10);
    ctx.restore();

    // 根据类型绘制不同样式
    let mainColor = colors.main;
    let shadowColor = colors.shadow;
    let lightColor = colors.light;

    switch (type) {
      case PlatformType.SPRING:
        mainColor = '#10B981';
        shadowColor = '#059669';
        lightColor = '#34D399';
        break;
      case PlatformType.MOVING:
        mainColor = '#3B82F6';
        shadowColor = '#2563EB';
        lightColor = '#60A5FA';
        break;
      case PlatformType.FRAGILE:
        mainColor = '#A78BFA';
        shadowColor = '#7C3AED';
        lightColor = '#C4B5FD';
        break;
      case PlatformType.COIN:
        mainColor = '#F59E0B';
        shadowColor = '#D97706';
        lightColor = '#FCD34D';
        break;
    }

    // 平台主体
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, lightColor);
    gradient.addColorStop(0.5, mainColor);
    gradient.addColorStop(1, shadowColor);
    ctx.fillStyle = gradient;
    drawRoundedRect(ctx, x, y, width, height, 10);

    // 高光
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    drawRoundedRect(ctx, x + 5, y + 3, width - 10, height * 0.3, 5);
    ctx.restore();

    // 特殊平台图标
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF';

    switch (type) {
      case PlatformType.SPRING:
        ctx.fillText('⬆️', x + width / 2, y + height / 2 + 5);
        break;
      case PlatformType.MOVING:
        ctx.fillText('↔️', x + width / 2, y + height / 2 + 5);
        break;
      case PlatformType.FRAGILE:
        ctx.fillText('⚠️', x + width / 2, y + height / 2 + 5);
        break;
      case PlatformType.COIN:
        ctx.fillText('🪙', x + width / 2, y + height / 2 + 5);
        break;
    }

    // 第一个平台标记
    if (isFirst) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Arial';
      ctx.fillText('START', x + width / 2, y + height / 2 + 4);
    }
  }

  drawPlayer() {
    const ctx = this.context;
    const { x, y, squash, stretch } = this.player;
    const size = this.CONFIG.PLAYER_SIZE;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(squash, stretch);

    // 玩家阴影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.7, size * 0.5, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 玩家主体
    let bodyColor = COLORS.primary.blue;
    if (this.gameState === 'CHARGING') {
      // 蓄力时颜色渐变
      const r = Math.floor(59 + this.chargeAmount * (239 - 59));
      const g = Math.floor(130 - this.chargeAmount * 130);
      const b = Math.floor(246 - this.chargeAmount * 246);
      bodyColor = `rgb(${r},${g},${b})`;
    }

    // 身体
    const bodyGradient = ctx.createRadialGradient(-size * 0.2, -size * 0.2, 0, 0, 0, size * 0.6);
    bodyGradient.addColorStop(0, '#93C5FD');
    bodyGradient.addColorStop(1, bodyColor);
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛 - 看向移动方向
    const lookX = this.player.vx * 0.01;
    const lookY = this.player.vy * 0.01;
    drawCartoonEyes(ctx, 0, -size * 0.1, size * 0.4, { x: lookX, y: lookY });

    // 嘴巴
    if (this.gameState === 'CHARGING' && this.chargeAmount > 0.5) {
      drawSurprisedMouth(ctx, 0, size * 0.15, size * 0.3);
    } else {
      drawSmile(ctx, 0, size * 0.15, size * 0.3);
    }

    // 腮红
    ctx.fillStyle = 'rgba(251, 113, 133, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.3, size * 0.05, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.3, size * 0.05, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawChargeIndicator() {
    const ctx = this.context;
    const barWidth = 150;
    const barHeight = 12;
    const x = (this.width - barWidth) / 2;
    const y = this.height - 80;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    drawRoundedRect(ctx, x, y, barWidth, barHeight, 6);

    // 进度
    const gradient = ctx.createLinearGradient(x, y, x + barWidth, y);
    gradient.addColorStop(0, COLORS.primary.green);
    gradient.addColorStop(0.5, COLORS.highlight);
    gradient.addColorStop(1, COLORS.primary.pink);
    ctx.fillStyle = gradient;
    drawRoundedRect(ctx, x, y, barWidth * this.chargeAmount, barHeight, 6);

    // 边框
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x, y, barWidth, barHeight, 6, false, true);

    // 提示文字
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('滑动控制方向，松开跳跃！', this.width / 2, y + 30);
  }

  drawGameOver() {
    const ctx = this.context;
    const popupWidth = 300;
    const popupHeight = 400;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    drawCartoonPopup(ctx, popupX, popupY, popupWidth, popupHeight, '游戏结束', '', {
      bgColor: COLORS.white,
      borderColor: COLORS.primary.pink,
    });

    // 当前分数
    ctx.fillStyle = this.doubleRewardApplied ? COLORS.primary.orange : COLORS.primary.purple;
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.score, this.width / 2, popupY + 80);

    // 双倍奖励标识
    if (this.doubleRewardApplied) {
      ctx.fillStyle = COLORS.primary.orange;
      ctx.font = 'bold 14px Arial';
      ctx.fillText('✨ 双倍奖励 ✨', this.width / 2, popupY + 110);
    } else {
      ctx.fillStyle = '#666';
      ctx.font = '14px Arial';
      ctx.fillText('本次得分', this.width / 2, popupY + 110);
    }

    // 收集统计
    ctx.fillStyle = COLORS.primary.orange;
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`🪙 ${this.coins}  ⭐ ${this.stars}`, this.width / 2, popupY + 145);

    // 最高分
    ctx.fillStyle = COLORS.primary.purple;
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`最高分: ${this.highScore}`, this.width / 2, popupY + 180);

    // 双倍奖励按钮
    if (!this.doubleRewardApplied && this.score > 0) {
      const btnX = popupX + 20;
      const btnY = popupY + 210;
      const btnWidth = 260;
      const btnHeight = 45;

      this.adButtons.doubleReward = {
        x: btnX,
        y: btnY,
        width: btnWidth,
        height: btnHeight,
        canWatch: this.adManager.canWatchAd(RewardTypes.DOUBLE_REWARD.id).canWatch,
      };

      // 按钮背景
      const gradient = ctx.createLinearGradient(btnX, btnY, btnX + btnWidth, btnY);
      gradient.addColorStop(0, '#FF6B35');
      gradient.addColorStop(1, '#F7931E');
      ctx.fillStyle = gradient;
      drawRoundedRect(ctx, btnX, btnY, btnWidth, btnHeight, 8, gradient);

      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 13px Arial';
      ctx.fillText('🎬 观看视频 双倍分数', btnX + btnWidth / 2, btnY + 18);
      ctx.font = '11px Arial';
      ctx.fillText(`${this.score} → ${this.score * 2}`, btnX + btnWidth / 2, btnY + 33);
    }

    // 统计信息
    ctx.fillStyle = '#666';
    ctx.font = '11px Arial';
    ctx.fillText('平台类型: 普通/弹簧↑/移动↔/易碎⚠/金币🪙', this.width / 2, popupY + 280);

    // 重新开始提示
    ctx.fillStyle = COLORS.primary.blue;
    ctx.font = '18px Arial';
    ctx.fillText('点击重新开始', this.width / 2, popupY + 320);

    ctx.textAlign = 'left';
  }
}