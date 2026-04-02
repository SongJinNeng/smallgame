/**
 * 游戏主入口
 * 猫咪大作战 - Cat Defense
 *
 * 广告功能：
 * - 胜利后双倍金币奖励
 * - 失败后复活继续
 * - 游戏中获取额外金币
 */

import { BattleManager } from './managers/BattleManager';
import { LevelManager } from './managers/LevelManager';
import { WaveManager } from './managers/WaveManager';
import { ResourceManager } from './managers/ResourceManager';
import { imageManager } from './managers/ImageManager';
import { CAT_CLASSES } from './data/cats';
import { getUniversalAdManager, RewardTypes } from '../../utils/universal_ad_manager.js';

// 绘制圆角矩形
function drawRoundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class CatDefenseGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.ctx = context;

    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    // 游戏状态
    this.scene = 'menu';
    this.paused = false;
    this.gameStarted = false;

    // 管理器
    this.resourceManager = new ResourceManager();
    this.battleManager = null;
    this.levelManager = null;
    this.waveManager = null;

    // 时间
    this.lastTime = 0;
    this.deltaTime = 0;
    this.gameTime = 0;

    // 触摸状态
    this.touchStart = null;
    this.selectedCat = null;
    this.dragStartPos = null;

    // UI 状态
    this.shopOpen = false;
    this.showMergeHint = false;
    this.hintTimer = 0;
    this.waveDelay = 0;
    this.waveStarted = false; // 标记当前波次是否已启动

    // 速度倍率
    this.speedMultiplier = 1;

    // 动画时间
    this.animTime = 0;

    // 广告系统
    this.adManager = getUniversalAdManager();
    this.doubleRewardApplied = false;  // 是否已应用双倍奖励
    this.hasUsedRevive = false;        // 是否已使用复活
    this.adButtons = {};               // 广告按钮位置记录
    this.pendingGoldReward = 0;        // 待领取的金币奖励

    // 加载图像资源
    this.loadImages();
  }

  /**
   * 加载图像资源
   */
  async loadImages() {
    console.log('开始加载图像资源...');
    await imageManager.loadAll();
  }

  initManagers() {
    this.battleManager = new BattleManager(this);
    this.levelManager = new LevelManager(this);
    this.waveManager = new WaveManager(this);
    this.gameStarted = true;
  }

  // GameCenter 驱动的更新
  update() {
    const now = Date.now();
    if (this.lastTime === 0) this.lastTime = now;
    this.deltaTime = Math.min(now - this.lastTime, 50);
    this.lastTime = now;

    this.animTime += this.deltaTime;

    if (!this.paused && this.scene === 'playing' && this.gameStarted) {
      this.updateGame(this.deltaTime * this.speedMultiplier);
    }

    // 提示计时器
    if (this.hintTimer > 0) {
      this.hintTimer -= this.deltaTime;
      if (this.hintTimer <= 0) this.showMergeHint = false;
    }
  }

  updateGame(deltaTime) {
    if (!this.gameStarted) return;

    this.gameTime += deltaTime;

    // 波次延迟
    if (this.waveDelay > 0) {
      this.waveDelay -= deltaTime;
      // 延迟结束后启动第一波
      if (this.waveDelay <= 0 && !this.waveStarted) {
        this.startNextWave();
        this.waveStarted = true;
      }
      return;
    }

    // 更新波次
    this.waveManager.update(deltaTime);

    // 检查波次完成
    if (this.waveManager.isWaveComplete()) {
      if (this.levelManager.checkWinCondition()) {
        this.levelManager.victory();
        this.scene = 'result';
      } else {
        this.waveDelay = 2000; // 2秒间隔
        this.waveStarted = false; // 重置标记
      }
    }

    // 更新战斗
    this.battleManager.update(deltaTime, this.gameTime);

    // 同步金币
    this.resourceManager.setGold(this.levelManager.gold);

    // 检查失败
    if (this.levelManager.checkLoseCondition()) {
      this.scene = 'result';
    }
  }

  draw() {
    // 清空画布
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.width, this.height);

    switch (this.scene) {
      case 'menu': this.drawMenu(); break;
      case 'levelSelect': this.drawLevelSelect(); break;
      case 'playing': this.drawGame(); break;
      case 'result': this.drawResult(); break;
    }
  }

  // ==================== 兼容 GameCenter ====================

  handleTouchStart(res) {
    if (this.paused && this.scene === 'playing') return;
    const touch = res.touches[0];
    this.touchStart = { x: touch.clientX, y: touch.clientY };
    this.handleTouch(touch.clientX, touch.clientY);
  }

  handleTouchEnd(res) {
    const touch = res.changedTouches[0];
    this.handleDragEnd(touch.clientX, touch.clientY);
    this.touchStart = null;
  }

  // ==================== 绘制界面 ====================

  drawMenu() {
    const ctx = this.ctx;
    const bounce = Math.sin(this.animTime * 0.003) * 5;

    // 背景渐变
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#2C3E50');
    grad.addColorStop(1, '#1a1a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 标题
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🐱 猫咪大作战 🐱', this.width / 2, 80 + bounce);

    // 副标题
    ctx.fillStyle = '#AAA';
    ctx.font = '14px Arial';
    ctx.fillText('塔防 · 合成 · 放置', this.width / 2, 120);

    // 装饰猫咪
    ctx.font = '60px Arial';
    ctx.fillText('😺', this.width / 2, 200 + bounce);

    // 按钮
    const btnW = 160, btnH = 45;
    const cx = this.width / 2 - btnW / 2;

    this.drawButton(cx, 280, btnW, btnH, '🎮 开始游戏', '#4CAF50');
    this.drawButton(cx, 340, btnW, btnH, '♾️ 无尽模式', '#2196F3');
    this.drawButton(cx, 400, btnW, btnH, '📖 玩法说明', '#9C27B0');

    // 底部提示
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.fillText('合成相同猫咪升级 · 抵御老鼠入侵', this.width / 2, this.height - 30);
  }

  drawLevelSelect() {
    const ctx = this.ctx;

    // 标题
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('选择关卡', this.width / 2, 50);

    // 不绘制返回按钮，由 GameCenter 统一处理

    const levels = this.levelManager ? this.levelManager.getLevelList() : [];
    const startY = 80;

    if (levels.length === 0) {
      ctx.fillStyle = '#AAA';
      ctx.font = '14px Arial';
      ctx.fillText('暂无关卡', this.width / 2, 200);
    } else {
      levels.forEach((level, i) => {
        this.drawLevelItem(20, startY + i * 75, this.width - 40, 68, level);
      });
    }
  }

  drawLevelItem(x, y, w, h, level) {
    const ctx = this.ctx;

    // 背景
    ctx.fillStyle = '#2a2a4a';
    drawRoundRect(ctx, x, y, w, h, 10);
    ctx.fill();

    // 关卡名
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`${level.id}. ${level.name}`, x + 15, y + 28);

    // 描述
    ctx.fillStyle = '#888';
    ctx.font = '12px Arial';
    ctx.fillText(level.description, x + 15, y + 50);

    // 波次
    ctx.fillStyle = '#4CAF50';
    ctx.textAlign = 'right';
    ctx.fillText(`${level.waves} 波`, x + w - 15, y + 40);
  }

  drawGame() {
    if (!this.gameStarted) return;

    const ctx = this.ctx;

    // 战斗区域 - 留出顶部空间给 GameCenter 的返回按钮
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 70, this.width, this.height - 140);

    // 绘制战斗
    this.battleManager.draw(ctx);

    // 波次延迟提示
    if (this.waveDelay > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 70, this.width, this.height - 140);

      // BOSS波警告
      const isBossWave = this.levelManager.isNextWaveBoss();
      if (isBossWave) {
        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('👑 BOSS 波次!', this.width / 2, this.height / 2 - 60);
      }

      // 波次预告
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 24px Arial';
      ctx.fillText(`⚠️ 第 ${this.levelManager.currentWave} 波来袭!`, this.width / 2, this.height / 2 - 20);

      // 倒计时
      const countdown = Math.ceil(this.waveDelay / 1000);
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 36px Arial';
      ctx.fillText(countdown.toString(), this.width / 2, this.height / 2 + 30);

      ctx.fillStyle = '#AAA';
      ctx.font = '14px Arial';
      ctx.fillText('点击商店购买猫咪进行防守', this.width / 2, this.height / 2 + 70);
    }

    // UI
    this.drawTopBar();
    this.drawBottomBar();

    // 商店
    if (this.shopOpen) this.drawShop();

    // 合成提示
    if (this.showMergeHint) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 70, this.width, 40);
      ctx.fillStyle = '#FFD700';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('💡 拖拽相同猫咪进行合成升级!', this.width / 2, 95);
    }

    // 暂停
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('⏸ 已暂停', this.width / 2, this.height / 2);
    }
  }

  drawTopBar() {
    const ctx = this.ctx;

    // 背景 - 从返回按钮下方开始
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 70, this.width, 55);

    // 不绘制返回按钮，由 GameCenter 统一处理

    // 波次
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    const tw = this.levelManager.totalWaves === Infinity ? '∞' : this.levelManager.totalWaves;
    ctx.fillText(`波次 ${this.levelManager.currentWave}/${tw}`, this.width / 2, 95);

    // 暂停按钮
    this.drawButton(this.width - 60, 75, 50, 32, this.paused ? '▶' : '⏸', '#3498DB');

    // 资源 - 左侧显示，避开 GameCenter 返回按钮区域
    ctx.fillStyle = '#FFD700';
    ctx.font = '13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`💰${this.resourceManager.getGold()}`, 90, 88);

    ctx.fillStyle = '#E74C3C';
    ctx.fillText(`❤️${this.levelManager.lives}`, 90, 110);

    // 剩余敌人
    if (this.waveManager && this.waveManager.waveInProgress) {
      const remaining = this.waveManager.getRemainingEnemies();
      ctx.fillStyle = '#FF9800';
      ctx.textAlign = 'right';
      ctx.fillText(`👾${remaining}`, this.width - 70, 110);
    }
  }

  drawBottomBar() {
    const ctx = this.ctx;

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, this.height - 65, this.width, 65);

    const btnW = (this.width - 40) / 3;
    this.drawButton(10, this.height - 55, btnW, 40, '🏪 商店', '#4CAF50');
    this.drawButton(20 + btnW, this.height - 55, btnW, 40, '⚡ 技能', '#9C27B0');
    const speedText = this.speedMultiplier > 1 ? `${this.speedMultiplier}x` : '⏩ 加速';
    this.drawButton(30 + btnW * 2, this.height - 55, btnW, 40, speedText, '#FF9800');
  }

  drawShop() {
    const ctx = this.ctx;

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, this.width, this.height);

    const pw = this.width - 30;
    const ph = 380;
    const px = 15;
    const py = this.height / 2 - ph / 2;

    ctx.fillStyle = '#2a2a4a';
    drawRoundRect(ctx, px, py, pw, ph, 12);
    ctx.fill();

    // 标题
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🏪 猫咪商店', this.width / 2, py + 30);

    ctx.fillStyle = '#FFF';
    ctx.font = '12px Arial';
    ctx.fillText(`金币: ${this.resourceManager.getGold()}`, this.width / 2, py + 50);

    // 商品列表
    const classes = ['warrior', 'archer', 'mage', 'support'];
    classes.forEach((catClass, i) => {
      const config = CAT_CLASSES[catClass];
      const iy = py + 70 + i * 50;

      ctx.fillStyle = '#3a3a5a';
      ctx.fillRect(px + 10, iy, pw - 20, 44);

      ctx.fillStyle = config.color;
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`${config.icon} ${config.name}猫`, px + 25, iy + 18);

      ctx.fillStyle = '#AAA';
      ctx.font = '11px Arial';
      ctx.fillText(config.skill.name, px + 25, iy + 35);

      ctx.fillStyle = '#FFD700';
      ctx.textAlign = 'right';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('💰50', px + pw - 20, iy + 28);
    });

    // 看广告获取金币按钮
    const adBtnY = py + 280;
    const adBtnW = pw - 20;
    const adBtnH = 40;

    this.adButtons.getCoins = {
      x: px + 10,
      y: adBtnY,
      width: adBtnW,
      height: adBtnH,
      canWatch: this.adManager.canWatchAd(RewardTypes.COINS.id).canWatch
    };

    const gradient = ctx.createLinearGradient(px + 10, adBtnY, px + 10 + adBtnW, adBtnY);
    gradient.addColorStop(0, '#FF6B35');
    gradient.addColorStop(1, '#F7931E');
    ctx.fillStyle = gradient;
    drawRoundRect(ctx, px + 10, adBtnY, adBtnW, adBtnH, 6);
    ctx.fill();

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🎬 观看视频 +30金币', this.width / 2, adBtnY + adBtnH / 2);

    ctx.fillStyle = '#666';
    ctx.font = '11px Arial';
    ctx.fillText('点击购买 | 点击外部关闭', this.width / 2, py + ph - 12);
  }

  drawResult() {
    const ctx = this.ctx;
    const isWin = this.levelManager && this.levelManager.gameState === 'victory';

    // 背景
    ctx.fillStyle = isWin ? '#1a472a' : '#4a1a1a';
    ctx.fillRect(0, 0, this.width, this.height);

    // 标题
    ctx.fillStyle = isWin ? '#4CAF50' : '#E74C3C';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(isWin ? '🎉 胜利!' : '💀 失败', this.width / 2, 80);

    // 星级
    if (isWin && this.levelManager) {
      ctx.fillStyle = '#FFD700';
      ctx.font = '32px Arial';
      ctx.fillText('⭐'.repeat(this.levelManager.getStars()), this.width / 2, 125);
    }

    // 统计
    let statY = 160;
    if (this.battleManager) {
      const stats = this.battleManager.getStats();
      ctx.fillStyle = '#FFF';
      ctx.font = '14px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`击败敌人: ${stats.enemiesKilled}`, 40, statY);
      ctx.fillText(`合成次数: ${stats.mergeCount}`, 40, statY + 25);
      if (this.levelManager) {
        ctx.fillText(`通过波次: ${this.levelManager.currentWave}`, 40, statY + 50);
      }

      if (isWin) {
        const rewards = this.levelManager.getRewards();
        this.pendingGoldReward = rewards.gold;

        // 显示金币奖励
        ctx.fillStyle = this.doubleRewardApplied ? '#FFD700' : '#FFF';
        ctx.font = 'bold 16px Arial';
        const goldText = this.doubleRewardApplied
          ? `获得金币: +${rewards.gold * 2} ✨双倍✨`
          : `获得金币: +${rewards.gold}`;
        ctx.fillText(goldText, 40, statY + 85);

        // 双倍奖励按钮（未领取时显示）
        if (!this.doubleRewardApplied && rewards.gold > 0) {
          const btnX = 40;
          const btnY = statY + 110;
          const btnW = 140;
          const btnH = 36;

          this.adButtons.doubleReward = {
            x: btnX, y: btnY, width: btnW, height: btnH,
            canWatch: this.adManager.canWatchAd(RewardTypes.DOUBLE_REWARD.id).canWatch
          };

          const gradient = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
          gradient.addColorStop(0, '#FF6B35');
          gradient.addColorStop(1, '#F7931E');
          ctx.fillStyle = gradient;
          drawRoundRect(ctx, btnX, btnY, btnW, btnH, 6);
          ctx.fill();

          ctx.fillStyle = '#FFF';
          ctx.font = 'bold 12px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('🎬 双倍金币', btnX + btnW / 2, btnY + btnH / 2);
        }
      }
    }

    // 失败时显示复活按钮
    if (!isWin && !this.hasUsedRevive) {
      const btnX = this.width / 2 - 70;
      const btnY = 280;
      const btnW = 140;
      const btnH = 40;

      this.adButtons.revive = {
        x: btnX, y: btnY, width: btnW, height: btnH,
        canWatch: this.adManager.canWatchAd(RewardTypes.REVIVE.id).canWatch
      };

      ctx.fillStyle = '#27AE60';
      drawRoundRect(ctx, btnX, btnY, btnW, btnH, 6);
      ctx.fill();

      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('❤️ 看广告复活', btnX + btnW / 2, btnY + btnH / 2);
    }

    // 继续按钮
    this.drawButton(this.width / 2 - 60, this.height - 100, 120, 42, '继续', '#4CAF50');
  }

  drawButton(x, y, w, h, text, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    drawRoundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2);
  }

  // ==================== 交互处理 ====================

  handleTouch(x, y) {
    switch (this.scene) {
      case 'menu': this.handleMenuTouch(x, y); break;
      case 'levelSelect': this.handleLevelSelectTouch(x, y); break;
      case 'playing': this.handleGameTouch(x, y); break;
      case 'result': this.handleResultTouch(x, y); break;
    }
  }

  handleMenuTouch(x, y) {
    const btnW = 160, btnH = 45;
    const cx = this.width / 2 - btnW / 2;

    if (this.isInRect(x, y, cx, 280, btnW, btnH)) {
      if (!this.gameStarted) this.initManagers();
      this.scene = 'levelSelect';
    }
    if (this.isInRect(x, y, cx, 340, btnW, btnH)) {
      if (!this.gameStarted) this.initManagers();
      this.startEndlessMode();
    }
    if (this.isInRect(x, y, cx, 400, btnW, btnH)) {
      this.showMergeHint = true;
      this.hintTimer = 3000;
    }
  }

  handleLevelSelectTouch(x, y) {
    // 返回按钮由 GameCenter 处理

    if (!this.levelManager) return;

    const levels = this.levelManager.getLevelList();
    const startY = 80;

    levels.forEach((level, i) => {
      if (this.isInRect(x, y, 20, startY + i * 75, this.width - 40, 68)) {
        this.startLevel(level.id);
      }
    });
  }

  handleGameTouch(x, y) {
    // 暂停按钮
    if (this.isInRect(x, y, this.width - 60, 75, 50, 32)) {
      this.paused = !this.paused;
      return;
    }

    // 底部按钮
    const btnW = (this.width - 40) / 3;
    if (this.isInRect(x, y, 10, this.height - 55, btnW, 40)) {
      this.shopOpen = !this.shopOpen;
      return;
    }

    // 技能按钮 - 使用随机猫咪技能
    if (this.isInRect(x, y, 20 + btnW, this.height - 55, btnW, 40)) {
      this.useRandomSkill();
      return;
    }

    // 加速按钮
    if (this.isInRect(x, y, 30 + btnW * 2, this.height - 55, btnW, 40)) {
      this.toggleSpeed();
      return;
    }

    // 商店购买
    if (this.shopOpen) {
      this.handleShopPurchase(x, y);
      return;
    }

    // 选择猫咪
    const cat = this.findCatAt(x, y);
    if (cat) {
      this.selectedCat = cat;
      this.dragStartPos = { x, y };
    }
  }

  handleShopPurchase(x, y) {
    const pw = this.width - 30;
    const ph = 380;
    const px = 15;
    const py = this.height / 2 - ph / 2;

    if (!this.isInRect(x, y, px, py, pw, ph)) {
      this.shopOpen = false;
      return;
    }

    // 看广告获取金币按钮
    if (this.adButtons.getCoins) {
      const btn = this.adButtons.getCoins;
      if (x >= btn.x && x <= btn.x + btn.width &&
          y >= btn.y && y <= btn.y + btn.height) {
        if (btn.canWatch) {
          this.adManager.showRewardedAd(RewardTypes.COINS.id, () => {
            this.levelManager.gold += 30;
          });
        }
        return;
      }
    }

    // 购买猫咪
    const self = this;
    const classes = ['warrior', 'archer', 'mage', 'support'];
    classes.forEach((catClass, i) => {
      const iy = py + 70 + i * 50;
      if (this.isInRect(x, y, px + 10, iy, pw - 20, 44)) {
        if (this.resourceManager.spendGold(50)) {
          const cat = this.battleManager.addCat(catClass);
          if (cat) {
            this.shopOpen = false;
            if (this.battleManager.cats.length === 2) {
              this.showMergeHint = true;
              this.hintTimer = 3000;
            }
          }
        } else {
          // 金币不足，弹出广告选项
          wx.showModal({
            title: '金币不足',
            content: '观看广告可获得30金币购买猫咪',
            confirmText: '观看广告',
            cancelText: '取消',
            success(res) {
              if (res.confirm) {
                self.adManager.showRewardedAd(RewardTypes.COINS.id, () => {
                  self.levelManager.gold += 30;
                });
              }
            }
          });
        }
      }
    });
  }

  handleResultTouch(x, y) {
    const isWin = this.levelManager && this.levelManager.gameState === 'victory';

    // 双倍奖励按钮
    if (this.adButtons.doubleReward) {
      const btn = this.adButtons.doubleReward;
      if (x >= btn.x && x <= btn.x + btn.width &&
          y >= btn.y && y <= btn.y + btn.height) {
        if (!this.doubleRewardApplied && btn.canWatch) {
          this.adManager.showRewardedAd(RewardTypes.DOUBLE_REWARD.id, () => {
            this.doubleRewardApplied = true;
            const bonusGold = this.pendingGoldReward;
            this.levelManager.gold += bonusGold; // 额外加一份
          });
        }
        return;
      }
    }

    // 复活按钮
    if (!isWin && this.adButtons.revive) {
      const btn = this.adButtons.revive;
      if (x >= btn.x && x <= btn.x + btn.width &&
          y >= btn.y && y <= btn.y + btn.height) {
        if (!this.hasUsedRevive && btn.canWatch) {
          this.adManager.showRewardedAd(RewardTypes.REVIVE.id, () => {
            this.hasUsedRevive = true;
            this.revive();
          });
        }
        return;
      }
    }

    // 继续按钮
    if (this.isInRect(x, y, this.width / 2 - 60, this.height - 100, 120, 42)) {
      this.scene = 'levelSelect';
    }
  }

  /**
   * 复活继续游戏
   */
  revive() {
    this.scene = 'playing';
    // 恢复一些生命值
    if (this.levelManager) {
      this.levelManager.health = Math.min(this.levelManager.maxHealth, this.levelManager.health + 3);
    }
    // 给一些金币
    if (this.levelManager) {
      this.levelManager.gold += 20;
    }
  }

  handleDragEnd(x, y) {
    if (!this.selectedCat || !this.dragStartPos || !this.battleManager) {
      this.selectedCat = null;
      this.dragStartPos = null;
      return;
    }

    const dx = x - this.dragStartPos.x;
    const dy = y - this.dragStartPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 30) {
      const targetCat = this.findCatAt(x, y);
      if (targetCat && targetCat !== this.selectedCat) {
        if (this.battleManager.canMerge(this.selectedCat, targetCat)) {
          const newCat = this.battleManager.mergeCats(this.selectedCat, targetCat);
          if (newCat) {
            this.showMergeHint = true;
            this.hintTimer = 1500;
          }
        }
      }
    }

    this.selectedCat = null;
    this.dragStartPos = null;
  }

  // ==================== 游戏逻辑 ====================

  startLevel(levelId) {
    this.scene = 'playing';
    this.paused = false;
    this.shopOpen = false;
    this.levelManager.startLevel(levelId);
    this.waveManager.reset();
    this.battleManager.reset();
    this.gameTime = 0;
    this.waveDelay = 2000;
    this.waveStarted = false;

    // 重置广告状态
    this.doubleRewardApplied = false;
    this.hasUsedRevive = false;
    this.adButtons = {};
    this.pendingGoldReward = 0;

    // 给初始金币购买猫咪
    this.showMergeHint = true;
    this.hintTimer = 3000;
  }

  startEndlessMode() {
    this.scene = 'playing';
    this.paused = false;
    this.shopOpen = false;
    this.levelManager.startEndlessMode();
    this.waveManager.reset();
    this.battleManager.reset();
    this.gameTime = 0;
    this.waveDelay = 2000;

    // 重置广告状态
    this.doubleRewardApplied = false;
    this.hasUsedRevive = false;
    this.adButtons = {};
    this.waveStarted = false;
  }

  startNextWave() {
    if (!this.levelManager.nextWave()) return;

    let waveConfig;
    if (this.levelManager.currentLevel.id === 0) {
      waveConfig = this.levelManager.getEndlessWaveConfig(this.levelManager.currentWave);
    } else {
      waveConfig = this.levelManager.getCurrentWaveConfig();
    }

    this.waveManager.startWave(waveConfig, this.levelManager.currentLevelIndex + 1);
  }

  /**
   * 使用随机猫咪技能
   */
  useRandomSkill() {
    if (!this.battleManager) return;

    const availableCats = this.battleManager.cats.filter(cat =>
      cat.isAlive && cat.skillCooldown <= 0
    );

    if (availableCats.length === 0) {
      this.showMergeHint = true;
      this.hintTimer = 1500;
      return;
    }

    const randomCat = availableCats[Math.floor(Math.random() * availableCats.length)];
    this.battleManager.useSkill(randomCat);
  }

  /**
   * 切换游戏速度
   */
  toggleSpeed() {
    if (this.speedMultiplier === 1) {
      this.speedMultiplier = 2;
    } else if (this.speedMultiplier === 2) {
      this.speedMultiplier = 3;
    } else {
      this.speedMultiplier = 1;
    }
  }

  // ==================== 工具方法 ====================

  findCatAt(x, y) {
    if (!this.battleManager) return null;
    return this.battleManager.cats.find(cat => {
      if (!cat.isAlive) return false;
      const dx = cat.x - x;
      const dy = cat.y - y;
      return Math.sqrt(dx * dx + dy * dy) < 40;
    });
  }

  isInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }

  addGold(amount) {
    if (this.levelManager) this.levelManager.addGold(amount);
  }

  loseLife(amount = 1) {
    if (this.levelManager) this.levelManager.loseLife(amount);
  }
}