/**
 * 微信小游戏：倒水排序 (Water Sort)
 * 卡通风格美化版 - 增强版
 *
 * 新增功能：
 * - 撤回功能：撤销上一步操作
 * - 提示系统：高亮推荐移动
 * - 步数统计：显示步数和最佳步数
 * - 星级评价：根据步数评定星级
 */

import { LEVELS, COLORS, COLORS_DARK, COLORS_LIGHT } from './levels';
import {
  COLORS as UI_COLORS,
  drawGradientBackground,
  drawRoundedRect,
  drawLevelLabel,
  drawCartoonPopup,
  ParticleSystem,
  drawStar,
} from '../../utils/ui_helper.js';
import { saveWaterSortProgress, loadWaterSortProgress } from '../../utils/storage.js';
import { getUniversalAdManager, RewardTypes } from '../../utils/universal_ad_manager.js';

export class WaterSortGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.currentLevel = 0;
    this.tubes = [];
    this.selectedTubeIndex = -1;

    this.particles = new ParticleSystem();
    this.time = 0;
    this.winAnimationTime = 0;

    // 广告系统
    this.adManager = getUniversalAdManager();

    // 步数统计
    this.moves = 0;
    this.bestMoves = {};
    this.levelStars = {};

    // 历史记录（用于撤回）
    this.history = [];
    this.maxHistory = 50;

    // 提示系统
    this.hintCooldown = 0;
    this.hintMove = null; // { from, to }
    this.showHint = false;

    // 装饰气泡
    this.bubbles = [];
    for (let i = 0; i < 15; i++) {
      this.bubbles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 8 + 4,
        speed: Math.random() * 0.5 + 0.3,
        wobble: Math.random() * Math.PI * 2,
      });
    }

    this.init();
  }

  init() {
    // 从本地存储加载进度
    const progress = loadWaterSortProgress();
    this.currentLevel = progress.currentLevel || 0;
    this.completedLevels = progress.completedLevels || [];
    this.bestMoves = progress.bestMoves || {};
    this.levelStars = progress.levelStars || {};

    this.loadLevel(this.currentLevel);
  }

  loadLevel(levelIndex) {
    if (levelIndex >= LEVELS.length) {
      console.log('所有关卡已完成!');
      this.gameState = 'ALL_COMPLETE';
      // 重置进度
      this.currentLevel = 0;
      this.completedLevels = [];
      saveWaterSortProgress(0, []);
      return;
    }

    const levelData = JSON.parse(JSON.stringify(LEVELS[levelIndex]));
    this.tubes = levelData.map(tubeData => ({
      liquids: tubeData,
      capacity: tubeData.length > 4 ? 6 : 4, // 支持更大容量
    }));

    this.selectedTubeIndex = -1;
    this.gameState = 'PLAYING';
    this.winAnimationTime = 0;
    this.moves = 0;
    this.history = [];
    this.hintMove = null;
    this.showHint = false;
    this.hintCooldown = 0;
  }

  handleTouchStart(res) {
    if (this.gameState === 'WIN') {
      return;
    }

    if (this.gameState === 'ALL_COMPLETE') {
      this.currentLevel = 0;
      this.loadLevel(this.currentLevel);
      return;
    }

    const touch = res.touches[0];
    const tx = touch.clientX;
    const ty = touch.clientY;

    // 检查按钮点击
    if (this.handleButtonClick(tx, ty)) {
      return;
    }

    // 检查试管点击
    const layout = this.getTubeLayout();

    for (let i = 0; i < this.tubes.length; i++) {
      const tubeX = layout.startX + i * (layout.tubeWidth + layout.spacing);
      if (tx > tubeX && tx < tubeX + layout.tubeWidth && ty > layout.startY && ty < layout.startY + layout.tubeHeight) {
        this.onTubeClicked(i);
        break;
      }
    }
  }

  /**
   * 处理按钮点击
   */
  handleButtonClick(tx, ty) {
    const btnY = this.height - 60;
    const btnSize = 50;
    const spacing = 70;
    const startX = (this.width - spacing * 2) / 2;

    // 撤回按钮
    if (tx > startX - btnSize / 2 && tx < startX + btnSize / 2 &&
        ty > btnY - btnSize / 2 && ty < btnY + btnSize / 2) {
      this.undo();
      return true;
    }

    // 提示按钮
    if (tx > startX + spacing - btnSize / 2 && tx < startX + spacing + btnSize / 2 &&
        ty > btnY - btnSize / 2 && ty < btnY + btnSize / 2) {
      if (this.hintCooldown <= 0) {
        this.showHintMove();
      } else {
        // 冷却中，提供看广告选项
        this.showHintAdOption();
      }
      return true;
    }

    // 重置按钮
    if (tx > startX + spacing * 2 - btnSize / 2 && tx < startX + spacing * 2 + btnSize / 2 &&
        ty > btnY - btnSize / 2 && ty < btnY + btnSize / 2) {
      this.loadLevel(this.currentLevel);
      return true;
    }

    return false;
  }

  getTubeLayout() {
    const tubeWidth = 50;
    const tubeHeight = 180;
    const spacing = 15;
    const totalWidth = this.tubes.length * (tubeWidth + spacing) - spacing;
    const startX = (this.width - totalWidth) / 2;
    const startY = this.height / 2 - tubeHeight / 2 + 30;

    return { tubeWidth, tubeHeight, spacing, totalWidth, startX, startY };
  }

  onTubeClicked(index) {
    // 清除提示
    this.showHint = false;

    if (this.selectedTubeIndex === -1) {
      if (this.tubes[index].liquids.length > 0) {
        this.selectedTubeIndex = index;
      }
    } else {
      if (this.selectedTubeIndex !== index) {
        // 保存历史记录
        this.saveHistory();

        // 尝试倒水
        const success = this.pour(this.selectedTubeIndex, index);

        if (success) {
          this.moves++;

          // 检查胜利
          if (this.checkWin()) {
            this.handleWin();
          } else {
            // 自动寻找下一步提示
            this.findHint();
          }
        } else {
          // 撤销失败的历史记录
          this.history.pop();
        }
      }
      this.selectedTubeIndex = -1;
    }
  }

  /**
   * 保存历史记录
   */
  saveHistory() {
    const state = this.tubes.map(tube => [...tube.liquids]);
    this.history.push({
      tubes: state,
      selectedTubeIndex: this.selectedTubeIndex,
    });

    // 限制历史记录数量
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  /**
   * 撤回操作
   */
  undo() {
    if (this.history.length === 0) return;

    const lastState = this.history.pop();
    this.tubes = lastState.tubes.map(liquids => ({
      liquids: [...liquids],
      capacity: liquids.length > 4 ? 6 : 4,
    }));
    this.moves = Math.max(0, this.moves - 1);
    this.selectedTubeIndex = -1;

    // 重新寻找提示
    this.findHint();
  }

  /**
   * 显示提示
   */
  showHintMove() {
    if (this.hintCooldown > 0) return;

    this.findHint();
    this.showHint = true;
    this.hintCooldown = 3000; // 3秒冷却

    // 3秒后自动隐藏提示
    setTimeout(() => {
      this.showHint = false;
    }, 3000);
  }

  /**
   * 显示提示广告选项
   */
  showHintAdOption() {
    const self = this;

    wx.showModal({
      title: '获取提示',
      content: '提示冷却中，观看广告可立即获得提示',
      confirmText: '观看广告',
      cancelText: '取消',
      success(res) {
        if (res.confirm) {
          self.adManager.showRewardedAd(RewardTypes.ITEM.id, () => {
            self.hintCooldown = 0;
            self.showHintMove();
          });
        }
      }
    });
  }

  /**
   * 寻找推荐的下一步
   */
  findHint() {
    this.hintMove = null;

    // 简单的提示算法：寻找可以倒水的组合
    for (let from = 0; from < this.tubes.length; from++) {
      if (this.tubes[from].liquids.length === 0) continue;

      const topColor = this.tubes[from].liquids[this.tubes[from].liquids.length - 1];

      for (let to = 0; to < this.tubes.length; to++) {
        if (from === to) continue;
        if (this.tubes[to].liquids.length >= this.tubes[to].capacity) continue;

        const toTube = this.tubes[to];

        // 空试管或顶部颜色相同
        if (toTube.liquids.length === 0 ||
            toTube.liquids[toTube.liquids.length - 1] === topColor) {
          this.hintMove = { from, to };
          return;
        }
      }
    }
  }

  pour(fromIndex, toIndex) {
    const fromTube = this.tubes[fromIndex];
    const toTube = this.tubes[toIndex];

    if (fromTube.liquids.length === 0) return false;
    if (toTube.liquids.length === toTube.capacity) return false;

    const topColor = fromTube.liquids[fromTube.liquids.length - 1];

    if (toTube.liquids.length > 0 && toTube.liquids[toTube.liquids.length - 1] !== topColor) {
      return false;
    }

    while (fromTube.liquids.length > 0 &&
           fromTube.liquids[fromTube.liquids.length - 1] === topColor &&
           toTube.liquids.length < toTube.capacity) {
      toTube.liquids.push(fromTube.liquids.pop());
    }

    return true;
  }

  checkWin() {
    for (const tube of this.tubes) {
      if (tube.liquids.length > 0 && tube.liquids.length < tube.capacity) {
        return false;
      }
      if (tube.liquids.length === tube.capacity) {
        const firstColor = tube.liquids[0];
        for (let i = 1; i < tube.liquids.length; i++) {
          if (tube.liquids[i] !== firstColor) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /**
   * 处理胜利
   */
  handleWin() {
    this.gameState = 'WIN';
    this.winAnimationTime = 0;

    // 计算星级
    const stars = this.calculateStars();

    // 保存最佳步数
    const bestKey = `level_${this.currentLevel}`;
    if (!this.bestMoves[bestKey] || this.moves < this.bestMoves[bestKey]) {
      this.bestMoves[bestKey] = this.moves;
    }

    // 保存星级
    if (!this.levelStars[bestKey] || stars > this.levelStars[bestKey]) {
      this.levelStars[bestKey] = stars;
    }

    // 庆祝粒子
    for (let i = 0; i < this.tubes.length; i++) {
      const layout = this.getTubeLayout();
      const tubeX = layout.startX + i * (layout.tubeWidth + layout.spacing) + layout.tubeWidth / 2;
      setTimeout(() => {
        this.particles.emit(tubeX, layout.startY + layout.tubeHeight / 2, 20, {
          colors: [UI_COLORS.primary.pink, UI_COLORS.primary.blue, UI_COLORS.highlight, UI_COLORS.primary.green],
          speed: 12,
        });
      }, i * 100);
    }
  }

  /**
   * 计算星级
   */
  calculateStars() {
    const level = LEVELS[this.currentLevel];
    const totalLiquids = level.reduce((sum, tube) => sum + tube.length, 0);
    const minMoves = Math.ceil(totalLiquids / 4); // 理论最小步数

    // 根据步数与最小步数的比值评定星级
    const ratio = this.moves / minMoves;

    if (ratio <= 1.5) return 3;
    if (ratio <= 2.5) return 2;
    return 1;
  }

  handleTouchEnd() {}

  update() {
    this.time += 16;

    // 更新提示冷却
    if (this.hintCooldown > 0) {
      this.hintCooldown -= 16;
    }

    if (this.gameState === 'WIN') {
      this.winAnimationTime += 16;
      if (this.winAnimationTime > 2000) {
        this.currentLevel++;

        // 保存进度
        if (!this.completedLevels.includes(this.currentLevel - 1)) {
          this.completedLevels.push(this.currentLevel - 1);
        }
        saveWaterSortProgress(this.currentLevel, this.completedLevels, this.bestMoves, this.levelStars);

        this.loadLevel(this.currentLevel);
      }
    }

    this.particles.update();

    // 更新气泡
    this.bubbles.forEach(bubble => {
      bubble.y -= bubble.speed;
      bubble.wobble += 0.05;
      bubble.x += Math.sin(bubble.wobble) * 0.3;

      if (bubble.y < -bubble.size) {
        bubble.y = this.height + bubble.size;
        bubble.x = Math.random() * this.width;
      }
    });
  }

  draw() {
    const ctx = this.context;

    // 渐变背景
    drawGradientBackground(ctx, this.width, this.height, '#E0F2FE', '#F0F9FF');

    // 装饰气泡
    this.drawBubbles();

    // 绘制试管
    this.drawTubes();

    // 粒子效果
    this.particles.draw(ctx);

    // 关卡信息
    drawLevelLabel(ctx, 20, 50, this.currentLevel, { bgColor: UI_COLORS.primary.blue });

    // 步数显示
    this.drawMoves();

    // 最佳步数
    this.drawBestMoves();

    // 提示文字
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('选择试管倒水，相同颜色才能叠加', this.width / 2, this.height - 100);
    ctx.textAlign = 'left';

    // 底部按钮
    this.drawButtons();

    if (this.gameState === 'WIN') {
      this.drawWinScreen();
    }

    if (this.gameState === 'ALL_COMPLETE') {
      this.drawAllComplete();
    }
  }

  /**
   * 绘制步数
   */
  drawMoves() {
    const ctx = this.context;

    ctx.fillStyle = UI_COLORS.primary.purple;
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`步数: ${this.moves}`, this.width - 20, 55);
  }

  /**
   * 绘制最佳步数
   */
  drawBestMoves() {
    const ctx = this.context;
    const bestKey = `level_${this.currentLevel}`;
    const best = this.bestMoves[bestKey];

    if (best) {
      ctx.fillStyle = UI_COLORS.primary.orange;
      ctx.font = '14px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`最佳: ${best}`, this.width - 20, 80);
    }

    // 星级显示
    const stars = this.levelStars[bestKey];
    if (stars) {
      ctx.textAlign = 'left';
      for (let i = 0; i < stars; i++) {
        drawStar(ctx, 20 + i * 25, 80, 10, UI_COLORS.highlight, 5);
      }
    }
  }

  /**
   * 绘制底部按钮
   */
  drawButtons() {
    const ctx = this.context;
    const btnY = this.height - 60;
    const btnSize = 50;
    const spacing = 70;
    const startX = (this.width - spacing * 2) / 2;

    // 撤回按钮
    this.drawButton(startX, btnY, btnSize, '↩', this.history.length > 0 ? UI_COLORS.primary.blue : '#999');

    // 提示按钮
    this.drawButton(startX + spacing, btnY, btnSize, '💡', this.hintCooldown <= 0 ? UI_COLORS.primary.orange : '#999');

    // 重置按钮
    this.drawButton(startX + spacing * 2, btnY, btnSize, '🔄', UI_COLORS.primary.pink);
  }

  /**
   * 绘制按钮
   */
  drawButton(x, y, size, icon, color) {
    const ctx = this.context;

    ctx.save();

    // 阴影
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;

    // 按钮背景
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 图标
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, y);
  }

  drawBubbles() {
    const ctx = this.context;

    this.bubbles.forEach(bubble => {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = UI_COLORS.primary.blue;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
      ctx.stroke();

      // 高光
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(bubble.x - bubble.size * 0.3, bubble.y - bubble.size * 0.3, bubble.size * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  drawTubes() {
    const ctx = this.context;
    const layout = this.getTubeLayout();
    const { tubeWidth, tubeHeight, spacing, startX, startY } = layout;
    const liquidHeightUnit = tubeHeight * 0.22;

    this.tubes.forEach((tube, index) => {
      const tubeX = startX + index * (tubeWidth + spacing);

      // 试管阴影
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.beginPath();
      ctx.moveTo(tubeX + 5, startY + 5);
      ctx.lineTo(tubeX + tubeWidth + 5, startY + 5);
      ctx.lineTo(tubeX + tubeWidth + 5, startY + tubeHeight - tubeWidth / 2 + 5);
      ctx.arc(tubeX + tubeWidth / 2 + 5, startY + tubeHeight - tubeWidth / 2 + 5, tubeWidth / 2, 0, Math.PI);
      ctx.lineTo(tubeX + 5, startY + 5);
      ctx.fill();
      ctx.restore();

      // 绘制液体
      let currentY = startY + tubeHeight - tubeWidth / 2;
      tube.liquids.forEach((colorId, i) => {
        const color = COLORS[colorId];
        const colorDark = COLORS_DARK[colorId];
        const colorLight = COLORS_LIGHT[colorId];

        // 液体渐变
        const liquidGradient = ctx.createLinearGradient(tubeX, currentY - liquidHeightUnit, tubeX + tubeWidth, currentY);
        liquidGradient.addColorStop(0, colorLight);
        liquidGradient.addColorStop(0.5, color);
        liquidGradient.addColorStop(1, colorDark);

        ctx.fillStyle = liquidGradient;
        ctx.beginPath();

        if (i === tube.liquids.length - 1) {
          // 顶部液体有圆角
          ctx.moveTo(tubeX, currentY);
          ctx.lineTo(tubeX, currentY - liquidHeightUnit + 8);
          ctx.quadraticCurveTo(tubeX, currentY - liquidHeightUnit, tubeX + 8, currentY - liquidHeightUnit);
          ctx.lineTo(tubeX + tubeWidth - 8, currentY - liquidHeightUnit);
          ctx.quadraticCurveTo(tubeX + tubeWidth, currentY - liquidHeightUnit, tubeX + tubeWidth, currentY - liquidHeightUnit + 8);
          ctx.lineTo(tubeX + tubeWidth, currentY);
        } else {
          ctx.fillRect(tubeX, currentY - liquidHeightUnit, tubeWidth, liquidHeightUnit);
        }
        ctx.fill();

        // 液体高光
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(tubeX + 3, currentY - liquidHeightUnit + 3, 8, liquidHeightUnit - 6);

        currentY -= liquidHeightUnit;
      });

      // 试管玻璃外壳
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(tubeX, startY);
      ctx.lineTo(tubeX, startY + tubeHeight - tubeWidth / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tubeX + tubeWidth, startY);
      ctx.lineTo(tubeX + tubeWidth, startY + tubeHeight - tubeWidth / 2);
      ctx.stroke();

      // 圆底
      ctx.beginPath();
      ctx.arc(tubeX + tubeWidth / 2, startY + tubeHeight - tubeWidth / 2, tubeWidth / 2, 0, Math.PI);
      ctx.stroke();

      // 试管口加粗
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tubeX, startY);
      ctx.lineTo(tubeX + tubeWidth, startY);
      ctx.stroke();

      ctx.restore();

      // 试管玻璃高光
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tubeX + 6, startY + 10);
      ctx.lineTo(tubeX + 6, startY + tubeHeight - tubeWidth / 2 - 10);
      ctx.stroke();
      ctx.restore();

      // 选中效果
      if (this.selectedTubeIndex === index) {
        ctx.save();
        ctx.strokeStyle = UI_COLORS.highlight;
        ctx.lineWidth = 4;
        ctx.shadowColor = UI_COLORS.highlight;
        ctx.shadowBlur = 15;

        ctx.beginPath();
        ctx.moveTo(tubeX - 3, startY - 3);
        ctx.lineTo(tubeX + tubeWidth + 3, startY - 3);
        ctx.lineTo(tubeX + tubeWidth + 3, startY + tubeHeight - tubeWidth / 2 + 3);
        ctx.arc(tubeX + tubeWidth / 2, startY + tubeHeight - tubeWidth / 2 + 3, tubeWidth / 2 + 3, 0, Math.PI);
        ctx.lineTo(tubeX - 3, startY - 3);
        ctx.stroke();

        ctx.restore();
      }

      // 提示高亮
      if (this.showHint && this.hintMove) {
        if (index === this.hintMove.from || index === this.hintMove.to) {
          ctx.save();
          ctx.strokeStyle = UI_COLORS.primary.orange;
          ctx.lineWidth = 4;
          ctx.shadowColor = UI_COLORS.primary.orange;
          ctx.shadowBlur = 20;

          ctx.beginPath();
          ctx.moveTo(tubeX - 3, startY - 3);
          ctx.lineTo(tubeX + tubeWidth + 3, startY - 3);
          ctx.lineTo(tubeX + tubeWidth + 3, startY + tubeHeight - tubeWidth / 2 + 3);
          ctx.arc(tubeX + tubeWidth / 2, startY + tubeHeight - tubeWidth / 2 + 3, tubeWidth / 2 + 3, 0, Math.PI);
          ctx.lineTo(tubeX - 3, startY - 3);
          ctx.stroke();

          ctx.restore();

          // 提示箭头
          if (index === this.hintMove.from) {
            ctx.fillStyle = UI_COLORS.primary.orange;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('↑', tubeX + tubeWidth / 2, startY - 20);
          } else if (index === this.hintMove.to) {
            ctx.fillStyle = UI_COLORS.primary.green;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('↓', tubeX + tubeWidth / 2, startY - 20);
          }
        }
      }
    });
  }

  drawWinScreen() {
    const ctx = this.context;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 星星动画
    for (let i = 0; i < 5; i++) {
      const angle = (this.winAnimationTime * 0.003 + i * Math.PI * 0.4);
      const radius = 80 + Math.sin(this.winAnimationTime * 0.005 + i) * 20;
      const starX = this.width / 2 + Math.cos(angle) * radius;
      const starY = this.height / 2 + Math.sin(angle) * radius * 0.5;
      drawStar(ctx, starX, starY, 12, UI_COLORS.highlight, 5);
    }

    // 文字
    ctx.fillStyle = UI_COLORS.white;
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('过关！', this.width / 2, this.height / 2 - 50);

    // 星级
    const stars = this.calculateStars();
    for (let i = 0; i < stars; i++) {
      drawStar(ctx, this.width / 2 - 40 + i * 40, this.height / 2, 18, UI_COLORS.highlight, 5);
    }

    // 步数
    ctx.font = '20px Arial';
    ctx.fillText(`步数: ${this.moves}`, this.width / 2, this.height / 2 + 40);

    ctx.font = '16px Arial';
    ctx.fillText(`准备进入第 ${this.currentLevel + 2} 关...`, this.width / 2, this.height / 2 + 80);

    ctx.textAlign = 'left';
  }

  drawAllComplete() {
    const ctx = this.context;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 庆祝星星
    for (let i = 0; i < 8; i++) {
      const angle = (this.time * 0.002 + i * Math.PI * 0.25);
      const radius = 100 + Math.sin(this.time * 0.003 + i) * 30;
      const starX = this.width / 2 + Math.cos(angle) * radius;
      const starY = this.height / 2 + Math.sin(angle) * radius * 0.5;
      const colors = [UI_COLORS.primary.pink, UI_COLORS.primary.blue, UI_COLORS.primary.green, UI_COLORS.highlight, UI_COLORS.primary.purple, UI_COLORS.primary.orange];
      drawStar(ctx, starX, starY, 15, colors[i % colors.length], 5);
    }

    ctx.fillStyle = UI_COLORS.white;
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('恭喜通关！', this.width / 2, this.height / 2 - 40);

    ctx.font = '24px Arial';
    ctx.fillText('你已完成所有关卡！', this.width / 2, this.height / 2 + 10);

    ctx.font = '18px Arial';
    ctx.fillStyle = UI_COLORS.highlight;
    ctx.fillText('点击重新开始', this.width / 2, this.height / 2 + 60);

    ctx.textAlign = 'left';
  }
}