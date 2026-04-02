/**
 * 微信小游戏：打地鼠 (Hit the Mole)
 * 卡通风格美化版 - 增强版
 *
 * 新增功能：
 * - 地鼠种类：普通、金色、炸弹、加速
 * - 连击系统：连续击中获得加成
 * - 难度递进：游戏后期节奏加快
 * - 道具系统：冰冻、双倍分数、时间延长
 * - 广告系统：双倍奖励、道具获取、加时续命
 */

import {
  COLORS,
  drawGradientBackground,
  drawRoundedRect,
  drawCartoonEyes,
  drawSmile,
  drawScoreLabel,
  drawTimerLabel,
  drawCartoonPopup,
  drawStar,
  AnimationHelper,
  ParticleSystem,
} from '../../utils/ui_helper.js';
import { saveMoleHighScore, loadMoleHighScore } from '../../utils/storage.js';
import { getUniversalAdManager, RewardTypes } from '../../utils/universal_ad_manager.js';

// 地鼠类型
const MoleType = {
  NORMAL: 'normal',     // 普通地鼠 - 1分
  GOLDEN: 'golden',     // 金色地鼠 - 3分，出现时间短
  BOMB: 'bomb',         // 炸弹鼠 - 点击扣分，需要躲避
  SPEED: 'speed',       // 加速鼠 - 击中后加快其他地鼠消失
  // 新增趣味角色
  RABBIT: 'rabbit',     // 小兔子 - 打中-3分，放走+2分
  GHOST: 'ghost',       // 幽灵鼠 - 打中让地鼠隐身5秒
  FAKE_GOLDEN: 'fake_golden', // 伪装鼠 - 看似金色，打中-5分
  ANGEL: 'angel',       // 天使鼠 - 打中-5分，放走+5分
  WIZARD: 'wizard',     // 诅咒巫师 - 打中后10秒分数减半
};

// 负面效果类型
const DebuffType = {
  INVISIBLE: 'invisible',   // 隐身
  HALF_SCORE: 'half_score', // 分数减半
  CONFUSION: 'confusion',   // 混乱（位置打乱）
  SHRINK: 'shrink',         // 缩小
};

// 道具类型
const ItemType = {
  FREEZE: 'freeze',     // 冰冻 - 让地鼠停留更久
  DOUBLE: 'double',     // 双倍 - 双倍分数
  TIME: 'time',         // 时间 - 延长游戏时间
};

export class MoleGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.CONFIG = {
      COLS: 3,
      ROWS: 3,
      HOLE_RADIUS: 45,
      MOLE_SIZE: 55,
      MOLE_APPEAR_TIME: 800,
      MOLE_STAY_TIME: 1000,
      GAME_DURATION: 30000,
    };

    this.animHelper = new AnimationHelper();
    this.particles = new ParticleSystem();
    this.time = 0;

    // 广告系统
    this.adManager = getUniversalAdManager();
    this.doubleRewardApplied = false; // 是否已应用双倍奖励
    this.hasWatchedReviveAd = false; // 是否已看过复活广告
    this.adButtons = {}; // 广告按钮位置记录

    this.init();
  }

  init() {
    this.score = 0;
    this.highScore = loadMoleHighScore();
    this.gameState = 'PLAYING';
    this.moles = [];

    // 重置广告状态
    this.doubleRewardApplied = false;
    this.hasWatchedReviveAd = false;
    this.adButtons = {};

    // 连击系统
    this.combo = 0;
    this.lastHitTime = 0;
    this.comboTimeout = 2000; // 2秒内连击有效
    this.maxCombo = 0;

    // 难度递进
    this.difficultyLevel = 1;

    // 道具系统
    this.items = {
      freeze: { active: false, duration: 0, cooldown: 0 },
      double: { active: false, duration: 0, cooldown: 0 },
      time: { bonus: 0, cooldown: 0 },
    };
    this.itemButtons = [];
    this.setupItemButtons();

    // 负面效果系统
    this.debuffs = {
      invisible: { active: false, duration: 0 },
      halfScore: { active: false, duration: 0 },
      confusion: { active: false, duration: 0 },
      shrink: { active: false, duration: 0 },
    };

    // 放走奖励追踪
    this.releaseRewards = {
      angel: 0,    // 连续放走天使鼠次数
      rabbit: 0,   // 连续放走兔子次数
    };

    // 初始化地鼠洞
    const spacing = 110;
    const startX = (this.width - (this.CONFIG.COLS - 1) * spacing) / 2;
    const startY = this.height / 2 - 50;

    for (let r = 0; r < this.CONFIG.ROWS; r++) {
      for (let c = 0; c < this.CONFIG.COLS; c++) {
        this.moles.push({
          x: startX + c * spacing,
          y: startY + r * spacing,
          active: false,
          type: MoleType.NORMAL,
          lastChangeTime: 0,
          popProgress: 0,
          hit: false,
          hitTime: 0,
          dizzyRotation: 0,
        });
      }
    }

    this.lastSpawnTime = 0;
    this.startTime = Date.now();
  }

  /**
   * 设置道具按钮位置
   */
  setupItemButtons() {
    const btnSize = 50;
    const startY = this.height - 80;
    const spacing = 70;
    const startX = (this.width - spacing * 2) / 2;

    this.itemButtons = [
      { type: ItemType.FREEZE, x: startX, y: startY, size: btnSize },
      { type: ItemType.DOUBLE, x: startX + spacing, y: startY, size: btnSize },
      { type: ItemType.TIME, x: startX + spacing * 2, y: startY, size: btnSize },
    ];
  }

  /**
   * 获取随机地鼠类型
   */
  getRandomMoleType() {
    const rand = Math.random();
    const progress = (Date.now() - this.startTime) / this.CONFIG.GAME_DURATION;

    // 根据游戏进度调整概率
    // 原有类型
    if (rand < 0.05) return MoleType.GOLDEN;       // 5% 金色
    if (rand < 0.08 + progress * 0.07) return MoleType.BOMB;  // 8%-15% 炸弹（随进度增加）
    if (rand < 0.13 + progress * 0.07) return MoleType.SPEED; // 13%-20% 加速

    // 新增趣味角色
    if (rand < 0.18) return MoleType.RABBIT;       // 5% 小兔子
    if (rand < 0.22) return MoleType.GHOST;        // 4% 幽灵鼠
    if (rand < 0.26 + progress * 0.05) return MoleType.FAKE_GOLDEN; // 4%-9% 伪装鼠
    if (rand < 0.29) return MoleType.ANGEL;        // 3% 天使鼠
    if (rand < 0.32 + progress * 0.08) return MoleType.WIZARD; // 3%-11% 诅咒巫师

    return MoleType.NORMAL;
  }

  /**
   * 获取当前难度参数
   */
  getDifficultyParams() {
    const elapsed = Date.now() - this.startTime;
    const progress = elapsed / this.CONFIG.GAME_DURATION;

    // 难度递进：出现更快、停留更短
    const appearTime = Math.max(400, this.CONFIG.MOLE_APPEAR_TIME - progress * 400);
    const stayTime = Math.max(600, this.CONFIG.MOLE_STAY_TIME - progress * 300);

    return { appearTime, stayTime, progress };
  }

  handleTouchStart(res) {
    const touch = res.touches[0];
    const tx = touch.clientX;
    const ty = touch.clientY;

    // 游戏结束时的点击处理
    if (this.gameState === 'OVER') {
      // 检查广告按钮点击
      if (this.handleGameOverAdClick(tx, ty)) {
        return;
      }

      // 点击重新开始
      this.init();
      return;
    }

    // 检查道具按钮点击
    this.handleItemClick(tx, ty);

    // 检查地鼠点击
    this.handleMoleClick(tx, ty);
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
              saveMoleHighScore(this.score);
              this.highScore = this.score;
            }
          });
        }
        return true;
      }
    }

    return false;
  }

  /**
   * 处理道具点击
   */
  handleItemClick(tx, ty) {
    for (const btn of this.itemButtons) {
      const dx = tx - btn.x;
      const dy = ty - btn.y;
      if (Math.sqrt(dx * dx + dy * dy) < btn.size / 2) {
        // 优先使用分数，分数不足时可以看广告
        this.activateItem(btn.type, tx, ty);
        return;
      }
    }
  }

  /**
   * 激活道具（支持广告）
   */
  activateItem(type, clickX, clickY) {
    const now = Date.now();

    // 定义道具配置
    const itemConfigs = {
      [ItemType.FREEZE]: { cost: 5, duration: 5000, cd: 15000, effect: '冰冻!', color: COLORS.primary.blue },
      [ItemType.DOUBLE]: { cost: 3, duration: 8000, cd: 20000, effect: '双倍!', color: COLORS.primary.orange },
      [ItemType.TIME]: { cost: 8, bonus: 10000, cd: 30000, effect: '+10秒!', color: COLORS.primary.green },
    };

    const config = itemConfigs[type];
    if (!config) return;

    const itemState = this.items[type === ItemType.TIME ? 'time' : type];

    // 检查冷却
    if (itemState.cooldown > 0) return;

    // 有足够分数，直接使用
    if (this.score >= config.cost) {
      this.score -= config.cost;
      this.applyItemEffect(type, config);
      return;
    }

    // 分数不足，弹出广告选项
    this.showItemAdOption(type, config, clickX, clickY);
  }

  /**
   * 应用道具效果
   */
  applyItemEffect(type, config) {
    if (type === ItemType.TIME) {
      this.items.time.bonus += config.bonus;
      this.items.time.cooldown = config.cd;
    } else {
      const itemState = this.items[type];
      itemState.active = true;
      itemState.duration = config.duration;
      itemState.cooldown = config.cd;
    }
    this.showItemEffect(config.effect, config.color);
  }

  /**
   * 显示道具广告选项
   */
  showItemAdOption(type, config, x, y) {
    const self = this;

    // 使用微信原生模态框让用户选择
    wx.showModal({
      title: '获取道具',
      content: `分数不足！观看广告可免费获得该道具`,
      confirmText: '观看广告',
      cancelText: '取消',
      success(res) {
        if (res.confirm) {
          self.adManager.showRewardedAd(RewardTypes.ITEM.id, () => {
            self.applyItemEffect(type, config);
          });
        }
      }
    });
  }

  /**
   * 显示道具效果文字
   */
  showItemEffect(text, color) {
    // 添加特效粒子
    this.particles.emit(this.width / 2, this.height / 2, 20, {
      colors: [color, COLORS.white],
      speed: 8,
    });
  }

  /**
   * 处理地鼠点击
   */
  handleMoleClick(tx, ty) {
    const now = Date.now();

    this.moles.forEach(mole => {
      if (mole.active && !mole.hit) {
        const dx = tx - mole.x;
        const dy = ty - (mole.y - this.CONFIG.MOLE_SIZE * 0.5 * mole.popProgress);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < this.CONFIG.MOLE_SIZE) {
          this.hitMole(mole, now);
        }
      }
    });
  }

  /**
   * 击中地鼠
   */
  hitMole(mole, now) {
    mole.hit = true;
    mole.hitTime = now;

    // 根据地鼠类型计算分数
    let points = 0;
    let particleColors = [COLORS.highlight, COLORS.primary.orange, COLORS.primary.pink];

    switch (mole.type) {
      case MoleType.NORMAL:
        points = 1;
        break;

      case MoleType.GOLDEN:
        points = 3;
        particleColors = [COLORS.highlight, '#FFD700', COLORS.primary.orange];
        this.particles.emit(mole.x, mole.y - this.CONFIG.MOLE_SIZE * 0.5, 20, {
          colors: ['#FFD700', COLORS.highlight],
          speed: 12,
        });
        break;

      case MoleType.BOMB:
        points = -2;
        this.combo = 0;
        particleColors = ['#333', '#666', COLORS.primary.pink];
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            this.particles.emit(mole.x, mole.y - this.CONFIG.MOLE_SIZE * 0.5, 15, {
              colors: ['#FF4500', '#FF6347', '#FFD700'],
              speed: 15,
            });
          }, i * 50);
        }
        break;

      case MoleType.SPEED:
        points = 2;
        this.moles.forEach(m => {
          if (m.active && !m.hit && m !== mole) {
            m.lastChangeTime -= 300;
          }
        });
        particleColors = [COLORS.primary.purple, COLORS.highlight, COLORS.primary.blue];
        break;

      // 新增趣味角色处理
      case MoleType.RABBIT:
        points = -3;
        this.combo = 0;
        this.releaseRewards.rabbit = 0; // 重置放走奖励
        particleColors = ['#FFB6C1', '#FFC0CB', '#FFF'];
        this.showFloatingText(mole.x, mole.y - this.CONFIG.MOLE_SIZE, '欺负小动物!', '#FF69B4');
        break;

      case MoleType.GHOST:
        points = -1;
        this.debuffs.invisible.active = true;
        this.debuffs.invisible.duration = 5000;
        particleColors = ['#8B5CF6', '#A78BFA', '#C4B5FD'];
        this.showFloatingText(mole.x, mole.y - this.CONFIG.MOLE_SIZE, '隐身诅咒!', COLORS.primary.purple);
        break;

      case MoleType.FAKE_GOLDEN:
        points = -5;
        this.combo = 0;
        particleColors = ['#333', '#FFD700', '#FF4500'];
        this.showFloatingText(mole.x, mole.y - this.CONFIG.MOLE_SIZE, '伪装陷阱!', COLORS.primary.pink);
        break;

      case MoleType.ANGEL:
        points = -5;
        this.releaseRewards.angel = 0;
        particleColors = ['#FFF', '#E0E7FF', '#C7D2FE'];
        this.showFloatingText(mole.x, mole.y - this.CONFIG.MOLE_SIZE, '惩罚天使!', '#FF0000');
        break;

      case MoleType.WIZARD:
        points = -2;
        this.debuffs.halfScore.active = true;
        this.debuffs.halfScore.duration = 10000;
        particleColors = ['#4C1D95', '#5B21B6', '#7C3AED'];
        this.showFloatingText(mole.x, mole.y - this.CONFIG.MOLE_SIZE, '诅咒!分数减半!', COLORS.primary.purple);
        break;
    }

    // 连击计算
    if (points > 0) {
      if (now - this.lastHitTime < this.comboTimeout) {
        this.combo++;
      } else {
        this.combo = 1;
      }
      this.lastHitTime = now;
      this.maxCombo = Math.max(this.maxCombo, this.combo);

      const comboBonus = Math.floor(this.combo / 3);
      points += comboBonus;
    }

    // 双倍道具（只对正分有效）
    if (this.items.double.active && points > 0) {
      points *= 2;
    }

    // 诅咒效果（分数减半，只对正分有效）
    if (this.debuffs.halfScore.active && points > 0) {
      points = Math.floor(points / 2);
    }

    this.score = Math.max(0, this.score + points);

    this.particles.emit(mole.x, mole.y - this.CONFIG.MOLE_SIZE * 0.5, 10, {
      colors: particleColors,
      speed: 8,
    });

    this.showScorePopup(mole.x, mole.y - this.CONFIG.MOLE_SIZE, points, mole.type);
  }

  /**
   * 处理角色放走（自然消失）奖励
   */
  handleReleaseReward(mole) {
    if (mole.hit) return;

    switch (mole.type) {
      case MoleType.RABBIT:
        this.releaseRewards.rabbit++;
        if (this.releaseRewards.rabbit >= 2) {
          this.score += 2;
          this.showFloatingText(mole.x, mole.y, '+2 保护动物!', '#4ADE80');
          this.particles.emit(mole.x, mole.y, 10, {
            colors: ['#4ADE80', '#FFF', '#FFB6C1'],
            speed: 6,
          });
        }
        break;

      case MoleType.ANGEL:
        this.releaseRewards.angel++;
        this.score += 5;
        this.showFloatingText(mole.x, mole.y, '+5 天使祝福!', '#FFD700');
        this.particles.emit(mole.x, mole.y, 15, {
          colors: ['#FFD700', '#FFF', '#E0E7FF'],
          speed: 8,
        });
        // 放走天使有机会获得额外奖励
        if (this.releaseRewards.angel >= 2 && Math.random() < 0.3) {
          this.items.time.bonus += 3000;
          this.showFloatingText(mole.x, mole.y - 30, '+3秒 神圣祝福!', '#FFD700');
        }
        break;
    }
  }

  /**
   * 显示漂浮文字
   */
  floatingTexts = [];
  showFloatingText(x, y, text, color) {
    this.floatingTexts.push({
      x, y,
      text,
      color,
      alpha: 1,
      offsetY: 0,
      time: Date.now(),
    });
  }

  /**
   * 显示得分飘字
   */
  scorePopups = [];
  showScorePopup(x, y, points, moleType) {
    let text = points > 0 ? `+${points}` : `${points}`;
    let color = COLORS.primary.green;

    if (moleType === MoleType.GOLDEN) color = '#FFD700';
    else if (moleType === MoleType.BOMB) color = COLORS.primary.pink;
    else if (moleType === MoleType.SPEED) color = COLORS.primary.purple;

    if (this.combo >= 3) {
      text += ` x${this.combo}`;
    }

    this.scorePopups.push({
      x, y,
      text,
      color,
      alpha: 1,
      offsetY: 0,
      time: Date.now(),
    });
  }

  handleTouchEnd() {}

  update() {
    if (this.gameState !== 'PLAYING') return;

    this.time += 16;
    const now = Date.now();
    const { appearTime, stayTime } = this.getDifficultyParams();

    // 更新道具状态
    this.updateItems(now);

    // 随机出现地鼠
    if (now - this.lastSpawnTime > appearTime) {
      const inactiveMoles = this.moles.filter(m => !m.active && !m.hit);
      if (inactiveMoles.length > 0) {
        const randomMole = inactiveMoles[Math.floor(Math.random() * inactiveMoles.length)];
        randomMole.active = true;
        randomMole.type = this.getRandomMoleType();
        randomMole.hit = false;
        randomMole.popProgress = 0;
        randomMole.lastChangeTime = now;
        this.lastSpawnTime = now;
      }
    }

    // 更新地鼠状态
    this.moles.forEach(mole => {
      if (mole.active) {
        // 出现动画
        if (mole.popProgress < 1) {
          mole.popProgress = Math.min(1, mole.popProgress + 0.15);
        }

        // 计算实际停留时间（冰冻效果）
        let actualStayTime = stayTime;
        if (this.items.freeze.active) {
          actualStayTime *= 2; // 冰冻时停留时间翻倍
        }

        // 金色地鼠停留时间更短
        if (mole.type === MoleType.GOLDEN) {
          actualStayTime *= 0.6;
        }

        // 消失
        if (!mole.hit && now - mole.lastChangeTime > actualStayTime) {
          mole.popProgress -= 0.15;
          if (mole.popProgress <= 0) {
            // 放走奖励
            this.handleReleaseReward(mole);
            mole.active = false;
            mole.popProgress = 0;
            // 漏掉地鼠重置连击
            if (mole.type !== MoleType.BOMB &&
                mole.type !== MoleType.RABBIT &&
                mole.type !== MoleType.ANGEL &&
                mole.type !== MoleType.GHOST &&
                mole.type !== MoleType.WIZARD &&
                mole.type !== MoleType.FAKE_GOLDEN) {
              this.combo = 0;
            }
          }
        }
      }

      // 击中后晕眩
      if (mole.hit) {
        mole.dizzyRotation = Math.sin((now - mole.hitTime) * 0.02) * 0.3;
        if (now - mole.hitTime > 500) {
          mole.active = false;
          mole.hit = false;
          mole.popProgress = 0;
        }
      }
    });

    // 更新得分飘字
    this.scorePopups = this.scorePopups.filter(popup => {
      popup.offsetY -= 1;
      popup.alpha -= 0.02;
      return popup.alpha > 0;
    });

    // 更新漂浮文字
    this.floatingTexts = this.floatingTexts.filter(text => {
      text.offsetY -= 1.5;
      text.alpha -= 0.015;
      return text.alpha > 0;
    });

    // 更新负面效果
    this.updateDebuffs();

    this.particles.update();

    // 游戏时间
    const totalDuration = this.CONFIG.GAME_DURATION + this.items.time.bonus;
    if (now - this.startTime > totalDuration) {
      this.gameState = 'OVER';
      // 保存最高分
      if (this.score > this.highScore) {
        saveMoleHighScore(this.score);
      }
    }
  }

  /**
   * 更新道具状态
   */
  updateItems(now) {
    // 更新冰冻
    if (this.items.freeze.active) {
      this.items.freeze.duration -= 16;
      if (this.items.freeze.duration <= 0) {
        this.items.freeze.active = false;
      }
    }
    if (this.items.freeze.cooldown > 0) {
      this.items.freeze.cooldown -= 16;
    }

    // 更新双倍
    if (this.items.double.active) {
      this.items.double.duration -= 16;
      if (this.items.double.duration <= 0) {
        this.items.double.active = false;
      }
    }
    if (this.items.double.cooldown > 0) {
      this.items.double.cooldown -= 16;
    }

    // 更新时间道具冷却
    if (this.items.time.cooldown > 0) {
      this.items.time.cooldown -= 16;
    }
  }

  /**
   * 更新负面效果
   */
  updateDebuffs() {
    // 更新隐身
    if (this.debuffs.invisible.active) {
      this.debuffs.invisible.duration -= 16;
      if (this.debuffs.invisible.duration <= 0) {
        this.debuffs.invisible.active = false;
      }
    }

    // 更新分数减半
    if (this.debuffs.halfScore.active) {
      this.debuffs.halfScore.duration -= 16;
      if (this.debuffs.halfScore.duration <= 0) {
        this.debuffs.halfScore.active = false;
      }
    }

    // 更新混乱
    if (this.debuffs.confusion.active) {
      this.debuffs.confusion.duration -= 16;
      if (this.debuffs.confusion.duration <= 0) {
        this.debuffs.confusion.active = false;
      }
    }

    // 更新缩小
    if (this.debuffs.shrink.active) {
      this.debuffs.shrink.duration -= 16;
      if (this.debuffs.shrink.duration <= 0) {
        this.debuffs.shrink.active = false;
      }
    }
  }

  draw() {
    const ctx = this.context;

    // 天空渐变
    drawGradientBackground(ctx, this.width, this.height, '#87CEEB', '#E0F7FA');

    // 太阳
    this.drawSun();

    // 远处山丘
    this.drawHills();

    // 草地
    this.drawGrass();

    // 绘制地洞和地鼠
    this.moles.forEach(mole => {
      this.drawHole(mole);
    });

    // 粒子效果
    this.particles.draw(ctx);

    // 得分飘字
    this.drawScorePopups();

    // 漂浮文字
    this.drawFloatingTexts();

    // 负面效果显示
    this.drawDebuffIndicators();

    UI:
    drawScoreLabel(ctx, 20, 50, this.score, { bgColor: COLORS.primary.green });

    // 连击显示
    if (this.combo >= 2) {
      this.drawCombo();
    }

    const totalDuration = this.CONFIG.GAME_DURATION + this.items.time.bonus;
    const remaining = Math.max(0, Math.ceil((totalDuration - (Date.now() - this.startTime)) / 1000));
    drawTimerLabel(ctx, this.width - 20, 50, remaining, { bgColor: remaining <= 10 ? COLORS.primary.pink : COLORS.primary.orange });

    // 道具按钮
    this.drawItemButtons();

    // 道具激活效果
    this.drawActiveItemEffects();

    if (this.gameState === 'OVER') {
      this.drawGameOver();
    }
  }

  /**
   * 绘制连击效果
   */
  drawCombo() {
    const ctx = this.context;
    const comboX = this.width / 2;
    const comboY = 50;

    // 连击背景
    ctx.save();
    const scale = 1 + Math.sin(this.time * 0.01) * 0.1;
    ctx.translate(comboX, comboY);
    ctx.scale(scale, scale);

    ctx.fillStyle = COLORS.primary.purple;
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.combo}连击!`, 0, 0);

    ctx.restore();
  }

  /**
   * 绘制得分飘字
   */
  drawScorePopups() {
    const ctx = this.context;

    this.scorePopups.forEach(popup => {
      ctx.save();
      ctx.globalAlpha = popup.alpha;
      ctx.fillStyle = popup.color;
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(popup.text, popup.x, popup.y + popup.offsetY);
      ctx.restore();
    });
  }

  /**
   * 绘制漂浮文字
   */
  drawFloatingTexts() {
    const ctx = this.context;

    this.floatingTexts.forEach(text => {
      ctx.save();
      ctx.globalAlpha = text.alpha;
      ctx.fillStyle = text.color;
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.text, text.x, text.y + text.offsetY);
      ctx.restore();
    });
  }

  /**
   * 绘制负面效果指示器
   */
  drawDebuffIndicators() {
    const ctx = this.context;
    let yOffset = 90;
    const x = this.width - 100;

    // 隐身效果
    if (this.debuffs.invisible.active) {
      const remaining = Math.ceil(this.debuffs.invisible.duration / 1000);
      ctx.fillStyle = COLORS.primary.purple;
      ctx.font = '14px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`👁 隐身 ${remaining}s`, x, yOffset);
      yOffset += 25;
    }

    // 分数减半
    if (this.debuffs.halfScore.active) {
      const remaining = Math.ceil(this.debuffs.halfScore.duration / 1000);
      ctx.fillStyle = COLORS.primary.pink;
      ctx.font = '14px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`💫 分数÷2 ${remaining}s`, x, yOffset);
      yOffset += 25;
    }
  }

  /**
   * 绘制道具按钮
   */
  drawItemButtons() {
    const ctx = this.context;

    this.itemButtons.forEach(btn => {
      const itemState = this.items[btn.type];
      const isReady = itemState.cooldown <= 0 ||
                      (itemState.active !== undefined && itemState.active);
      const canAfford = this.getCost(btn.type) <= this.score;

      ctx.save();

      // 按钮背景
      const bgColor = this.getItemButtonColor(btn.type);
      ctx.fillStyle = isReady && canAfford ? bgColor : '#999';
      ctx.globalAlpha = isReady && canAfford ? 1 : 0.5;

      ctx.beginPath();
      ctx.arc(btn.x, btn.y, btn.size / 2, 0, Math.PI * 2);
      ctx.fill();

      // 激活状态发光
      if (itemState.active) {
        ctx.strokeStyle = COLORS.highlight;
        ctx.lineWidth = 3;
        ctx.shadowColor = COLORS.highlight;
        ctx.shadowBlur = 10;
        ctx.stroke();
      }

      // 图标
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.getItemIcon(btn.type), btn.x, btn.y);

      // 冷却覆盖
      if (itemState.cooldown > 0 && !itemState.active) {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(btn.x, btn.y, btn.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 花费提示
      ctx.fillStyle = '#666';
      ctx.font = '10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${this.getCost(btn.type)}分`, btn.x, btn.y + btn.size / 2 + 12);
    });
  }

  /**
   * 获取道具花费
   */
  getCost(type) {
    switch (type) {
      case ItemType.FREEZE: return 5;
      case ItemType.DOUBLE: return 3;
      case ItemType.TIME: return 8;
      default: return 0;
    }
  }

  /**
   * 获取道具按钮颜色
   */
  getItemButtonColor(type) {
    switch (type) {
      case ItemType.FREEZE: return COLORS.primary.blue;
      case ItemType.DOUBLE: return COLORS.primary.orange;
      case ItemType.TIME: return COLORS.primary.green;
      default: return '#999';
    }
  }

  /**
   * 获取道具图标
   */
  getItemIcon(type) {
    switch (type) {
      case ItemType.FREEZE: return '冻';
      case ItemType.DOUBLE: return 'x2';
      case ItemType.TIME: return '+10';
      default: return '?';
    }
  }

  /**
   * 绘制激活道具效果
   */
  drawActiveItemEffects() {
    const ctx = this.context;

    // 冰冻效果 - 屏幕边缘蓝色光晕
    if (this.items.freeze.active) {
      ctx.save();
      ctx.strokeStyle = COLORS.primary.blue;
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.3 + Math.sin(this.time * 0.01) * 0.2;
      ctx.strokeRect(5, 5, this.width - 10, this.height - 10);
      ctx.restore();
    }

    // 双倍效果 - 分数旁边显示x2
    if (this.items.double.active) {
      ctx.fillStyle = COLORS.primary.orange;
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'left';
      ctx.fillText('x2', 95, 55);
    }
  }

  drawSun() {
    const ctx = this.context;
    const sunX = this.width - 80;
    const sunY = 100;

    // 光芒
    ctx.save();
    ctx.strokeStyle = COLORS.highlight;
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.time * 0.001;
      const innerR = 35;
      const outerR = 50;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(angle) * innerR, sunY + Math.sin(angle) * innerR);
      ctx.lineTo(sunX + Math.cos(angle) * outerR, sunY + Math.sin(angle) * outerR);
      ctx.stroke();
    }
    ctx.restore();

    // 太阳本体
    const sunGradient = ctx.createRadialGradient(sunX - 10, sunY - 10, 0, sunX, sunY, 30);
    sunGradient.addColorStop(0, '#FEF08A');
    sunGradient.addColorStop(1, COLORS.highlight);
    ctx.fillStyle = sunGradient;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHills() {
    const ctx = this.context;

    // 远处山丘
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.5);
    ctx.quadraticCurveTo(this.width * 0.2, this.height * 0.35, this.width * 0.4, this.height * 0.45);
    ctx.quadraticCurveTo(this.width * 0.6, this.height * 0.38, this.width * 0.8, this.height * 0.42);
    ctx.quadraticCurveTo(this.width * 0.9, this.height * 0.4, this.width, this.height * 0.45);
    ctx.lineTo(this.width, this.height * 0.6);
    ctx.lineTo(0, this.height * 0.6);
    ctx.fill();
  }

  drawGrass() {
    const ctx = this.context;

    // 草地渐变
    const grassGradient = ctx.createLinearGradient(0, this.height * 0.5, 0, this.height);
    grassGradient.addColorStop(0, '#4ADE80');
    grassGradient.addColorStop(0.5, '#22C55E');
    grassGradient.addColorStop(1, '#16A34A');
    ctx.fillStyle = grassGradient;
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.55);
    ctx.quadraticCurveTo(this.width * 0.3, this.height * 0.5, this.width * 0.5, this.height * 0.55);
    ctx.quadraticCurveTo(this.width * 0.7, this.height * 0.52, this.width, this.height * 0.55);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.fill();
  }

  drawHole(mole) {
    const ctx = this.context;
    const { x, y, active, popProgress, hit, dizzyRotation } = mole;
    const holeRadius = this.CONFIG.HOLE_RADIUS;

    // 洞的阴影
    ctx.fillStyle = '#064E3B';
    ctx.beginPath();
    ctx.ellipse(x, y, holeRadius + 5, holeRadius * 0.5 + 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 洞口（泥土边缘）
    const dirtGradient = ctx.createRadialGradient(x, y - 5, holeRadius * 0.3, x, y, holeRadius);
    dirtGradient.addColorStop(0, '#92400E');
    dirtGradient.addColorStop(0.5, '#78350F');
    dirtGradient.addColorStop(1, '#451A03');
    ctx.fillStyle = dirtGradient;
    ctx.beginPath();
    ctx.ellipse(x, y, holeRadius, holeRadius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 洞的内部（深色）
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.ellipse(x, y, holeRadius * 0.8, holeRadius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 绘制地鼠（考虑隐身效果）
    if (active && popProgress > 0) {
      // 隐身效果：地鼠闪烁半透明
      if (this.debuffs.invisible.active) {
        ctx.save();
        ctx.globalAlpha = 0.2 + Math.sin(this.time * 0.02) * 0.15;
        this.drawMole(mole);
        ctx.restore();
      } else {
        this.drawMole(mole);
      }
    }

    // 草地装饰
    this.drawGrassDecor(x - holeRadius - 5, y + 5);
    this.drawGrassDecor(x + holeRadius + 5, y + 5);
  }

  drawMole(mole) {
    const ctx = this.context;
    const { x, y, popProgress, hit, dizzyRotation, type } = mole;
    const size = this.CONFIG.MOLE_SIZE;

    // 计算地鼠位置
    const moleY = y - size * 0.5 * popProgress;

    ctx.save();
    ctx.translate(x, moleY);

    // 晕眩时旋转
    if (hit) {
      ctx.rotate(dizzyRotation);
    }

    // 根据类型设置颜色
    let bodyColor1, bodyColor2, bodyColor3, bellyColor;

    switch (type) {
      case MoleType.GOLDEN:
        bodyColor1 = '#FFD700';
        bodyColor2 = '#FFA500';
        bodyColor3 = '#FF8C00';
        bellyColor = '#FFFACD';
        break;

      case MoleType.BOMB:
        bodyColor1 = '#333';
        bodyColor2 = '#222';
        bodyColor3 = '#111';
        bellyColor = '#666';
        break;

      case MoleType.SPEED:
        bodyColor1 = '#8B5CF6';
        bodyColor2 = '#7C3AED';
        bodyColor3 = '#6D28D9';
        bellyColor = '#DDD6FE';
        break;

      // 新增角色颜色
      case MoleType.RABBIT:
        bodyColor1 = '#FFFFFF';
        bodyColor2 = '#F5F5F5';
        bodyColor3 = '#E8E8E8';
        bellyColor = '#FFE4E1';
        break;

      case MoleType.GHOST:
        bodyColor1 = '#A78BFA';
        bodyColor2 = '#8B5CF6';
        bodyColor3 = '#7C3AED';
        bellyColor = '#E9D5FF';
        break;

      case MoleType.FAKE_GOLDEN:
        // 看起来像金色，但稍暗
        bodyColor1 = '#DAA520';
        bodyColor2 = '#CD853F';
        bodyColor3 = '#B8860B';
        bellyColor = '#F0E68C';
        break;

      case MoleType.ANGEL:
        bodyColor1 = '#FFFFFF';
        bodyColor2 = '#F0F9FF';
        bodyColor3 = '#E0F2FE';
        bellyColor = '#FFF';
        break;

      case MoleType.WIZARD:
        bodyColor1 = '#4C1D95';
        bodyColor2 = '#5B21B6';
        bodyColor3 = '#6D28D9';
        bellyColor = '#DDD6FE';
        break;

      default:
        bodyColor1 = '#D97706';
        bodyColor2 = '#B45309';
        bodyColor3 = '#92400E';
        bellyColor = '#FCD34D';
    }

    // 地鼠身体
    const bodyGradient = ctx.createRadialGradient(-size * 0.15, -size * 0.15, 0, 0, 0, size * 0.55);
    bodyGradient.addColorStop(0, bodyColor1);
    bodyGradient.addColorStop(0.7, bodyColor2);
    bodyGradient.addColorStop(1, bodyColor3);
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.45, size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 肚子
    ctx.fillStyle = bellyColor;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.15, size * 0.25, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 炸弹鼠特殊绘制 - 引线
    if (type === MoleType.BOMB && !hit) {
      ctx.strokeStyle = '#FF4500';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.5);
      ctx.quadraticCurveTo(size * 0.2, -size * 0.7, size * 0.1, -size * 0.8);
      ctx.stroke();

      // 火花
      if (Math.random() > 0.5) {
        ctx.fillStyle = COLORS.highlight;
        ctx.beginPath();
        ctx.arc(size * 0.1, -size * 0.8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 金色地鼠闪光效果
    if (type === MoleType.GOLDEN && !hit) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(this.time * 0.01) * 0.3;
      ctx.strokeStyle = COLORS.highlight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.48, size * 0.53, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // === 新增角色特殊绘制 ===

    // 小兔子 - 长耳朵
    if (type === MoleType.RABBIT && !hit) {
      ctx.fillStyle = '#FFF';
      // 左耳
      ctx.beginPath();
      ctx.ellipse(-size * 0.2, -size * 0.55, size * 0.08, size * 0.25, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB6C1';
      ctx.beginPath();
      ctx.ellipse(-size * 0.2, -size * 0.55, size * 0.04, size * 0.15, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // 右耳
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.ellipse(size * 0.2, -size * 0.55, size * 0.08, size * 0.25, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB6C1';
      ctx.beginPath();
      ctx.ellipse(size * 0.2, -size * 0.55, size * 0.04, size * 0.15, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 幽灵鼠 - 半透明+飘动
    if (type === MoleType.GHOST && !hit) {
      ctx.globalAlpha = 0.6 + Math.sin(this.time * 0.008) * 0.2;
      // 幽灵尾巴
      ctx.fillStyle = '#C4B5FD';
      for (let i = 0; i < 3; i++) {
        const waveOffset = Math.sin(this.time * 0.01 + i) * 5;
        ctx.beginPath();
        ctx.arc(-size * 0.15 + i * size * 0.15 + waveOffset, size * 0.35, size * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 伪装鼠 - 微妙的警告标记
    if (type === MoleType.FAKE_GOLDEN && !hit) {
      // 眼睛有微妙的红光
      ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(-size * 0.15, -size * 0.1, size * 0.12, 0, Math.PI * 2);
      ctx.arc(size * 0.15, -size * 0.1, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 天使鼠 - 光环和翅膀
    if (type === MoleType.ANGEL && !hit) {
      // 光环
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.8 + Math.sin(this.time * 0.01) * 0.2;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.6, size * 0.25, size * 0.08, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 翅膀
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      // 左翅
      ctx.beginPath();
      ctx.ellipse(-size * 0.45, 0, size * 0.2, size * 0.35, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // 右翅
      ctx.beginPath();
      ctx.ellipse(size * 0.45, 0, size * 0.2, size * 0.35, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 诅咒巫师 - 帽子和魔杖
    if (type === MoleType.WIZARD && !hit) {
      // 巫师帽
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.9);
      ctx.lineTo(-size * 0.25, -size * 0.35);
      ctx.lineTo(size * 0.25, -size * 0.35);
      ctx.closePath();
      ctx.fill();
      // 帽檐
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.35, size * 0.3, size * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      // 魔杖闪光
      ctx.fillStyle = '#A78BFA';
      ctx.beginPath();
      ctx.arc(size * 0.35, -size * 0.2, 5 + Math.sin(this.time * 0.02) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眼睛
    if (hit) {
      // 晕眩眼
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-size * 0.2 - 5, -size * 0.1 - 5);
      ctx.lineTo(-size * 0.2 + 5, -size * 0.1 + 5);
      ctx.moveTo(-size * 0.2 + 5, -size * 0.1 - 5);
      ctx.lineTo(-size * 0.2 - 5, -size * 0.1 + 5);
      ctx.moveTo(size * 0.2 - 5, -size * 0.1 - 5);
      ctx.lineTo(size * 0.2 + 5, -size * 0.1 + 5);
      ctx.moveTo(size * 0.2 + 5, -size * 0.1 - 5);
      ctx.lineTo(size * 0.2 - 5, -size * 0.1 + 5);
      ctx.stroke();
    } else if (type === MoleType.BOMB) {
      // 炸弹鼠愤怒眼
      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.arc(-size * 0.15, -size * 0.1, size * 0.1, 0, Math.PI * 2);
      ctx.arc(size * 0.15, -size * 0.1, size * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawCartoonEyes(ctx, 0, -size * 0.1, size * 0.5, { x: 0, y: 0.3 });
    }

    // 鼻子
    ctx.fillStyle = type === MoleType.BOMB ? '#FF0000' : '#EC4899';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.05, size * 0.1, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // 嘴巴
    if (!hit) {
      if (type === MoleType.BOMB) {
        // 愤怒嘴
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-size * 0.15, size * 0.15);
        ctx.lineTo(0, size * 0.1);
        ctx.lineTo(size * 0.15, size * 0.15);
        ctx.stroke();
      } else {
        drawSmile(ctx, 0, size * 0.15, size * 0.3);
      }
    }

    // 牙齿
    if (type !== MoleType.BOMB) {
      ctx.fillStyle = '#FFF';
      ctx.fillRect(-size * 0.06, size * 0.15, size * 0.05, size * 0.08);
      ctx.fillRect(size * 0.01, size * 0.15, size * 0.05, size * 0.08);
    }

    // 类型标识（小图标）
    if (!hit && type !== MoleType.NORMAL) {
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFF';

      let label = '';
      switch (type) {
        case MoleType.GOLDEN: label = '3分'; break;
        case MoleType.SPEED: label = '加速'; break;
        case MoleType.BOMB: label = '-2'; break;
        case MoleType.RABBIT: label = '放走+2'; break;
        case MoleType.GHOST: label = '隐身!'; break;
        case MoleType.FAKE_GOLDEN: label = '3分?'; break;
        case MoleType.ANGEL: label = '放走+5'; break;
        case MoleType.WIZARD: label = '诅咒!'; break;
      }
      ctx.fillText(label, 0, size * 0.4);
    }

    // 晕眩星星
    if (hit) {
      const starTime = (Date.now() - mole.hitTime) * 0.005;
      for (let i = 0; i < 3; i++) {
        const angle = starTime + (i * Math.PI * 2) / 3;
        const starX = Math.cos(angle) * size * 0.6;
        const starY = -size * 0.5 + Math.sin(angle) * size * 0.2;
        drawStar(ctx, starX, starY, 6, COLORS.highlight, 5);
      }
    }

    ctx.restore();
  }

  drawGrassDecor(x, y) {
    const ctx = this.context;
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 3, y - 15, x, y - 20);
    ctx.quadraticCurveTo(x + 3, y - 15, x, y);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 5, y);
    ctx.quadraticCurveTo(x + 2, y - 12, x + 5, y - 18);
    ctx.quadraticCurveTo(x + 8, y - 12, x + 5, y);
    ctx.fill();
  }

  drawGameOver() {
    const ctx = this.context;
    const popupWidth = 300;
    const popupHeight = 420;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    drawCartoonPopup(ctx, popupX, popupY, popupWidth, popupHeight, '时间到!', '', {
      bgColor: COLORS.white,
      borderColor: COLORS.primary.orange,
    });

    // 当前分数
    const displayScore = this.doubleRewardApplied ? this.score : this.score;
    ctx.fillStyle = this.doubleRewardApplied ? COLORS.primary.purple : COLORS.primary.orange;
    ctx.font = 'bold 56px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayScore, this.width / 2, popupY + 80);

    // 双倍奖励标识
    if (this.doubleRewardApplied) {
      ctx.fillStyle = COLORS.primary.orange;
      ctx.font = 'bold 14px Arial';
      ctx.fillText('✨ 双倍奖励 ✨', this.width / 2, popupY + 115);
    } else {
      ctx.fillStyle = '#666';
      ctx.font = '14px Arial';
      ctx.fillText('本次得分', this.width / 2, popupY + 110);
    }

    // 最高分
    ctx.fillStyle = COLORS.primary.purple;
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`最高分: ${this.highScore}`, this.width / 2, popupY + 145);

    // 最大连击
    ctx.fillStyle = COLORS.primary.blue;
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`最大连击: ${this.maxCombo}`, this.width / 2, popupY + 175);

    // 双倍奖励按钮（未领取时显示）
    if (!this.doubleRewardApplied && this.score > 0) {
      const btnX = popupX + 20;
      const btnY = popupY + 205;
      const btnWidth = 260;
      const btnHeight = 50;

      // 记录按钮位置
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
      drawRoundedRect(ctx, btnX, btnY, btnWidth, btnHeight, 10, gradient);

      // 视频图标
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(btnX + 30, btnY + btnHeight / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6B35';
      ctx.beginPath();
      ctx.moveTo(btnX + 27, btnY + btnHeight / 2 - 5);
      ctx.lineTo(btnX + 27, btnY + btnHeight / 2 + 5);
      ctx.lineTo(btnX + 35, btnY + btnHeight / 2);
      ctx.closePath();
      ctx.fill();

      // 文字
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('观看视频 双倍奖励', btnX + btnWidth / 2 + 10, btnY + 20);
      ctx.font = '12px Arial';
      ctx.fillText(`${this.score} → ${this.score * 2}`, btnX + btnWidth / 2 + 10, btnY + 38);
    }

    // 角色类型说明
    ctx.fillStyle = '#888';
    ctx.font = '11px Arial';
    let helpY = popupY + 270;
    ctx.fillText('🐹 普通+1 | ⭐ 金色+3 | ⚡ 加速+2', this.width / 2, helpY);
    ctx.fillText('💣 炸弹-2 | 🐰 兔子(放走+2) | 👻 幽灵(隐身)', this.width / 2, helpY + 18);
    ctx.fillText('🎭 伪装-5 | 😇 天使(放走+5) | 🧙 巫师(分数÷2)', this.width / 2, helpY + 36);

    // 重新开始提示
    ctx.fillStyle = COLORS.primary.green;
    ctx.font = '18px Arial';
    ctx.fillText('点击重新开始', this.width / 2, popupY + 360);

    ctx.textAlign = 'left';
  }
}