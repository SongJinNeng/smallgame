/**
 * 广告UI组件
 * 提供游戏内广告按钮的绘制和交互
 */

import { COLORS, drawRoundedRect } from './ui_helper.js';
import { getUniversalAdManager, RewardTypes } from './universal_ad_manager.js';

export class AdUI {
  constructor() {
    this.adManager = getUniversalAdManager();
    this.buttons = [];
    this.time = 0;
  }

  /**
   * 创建广告按钮配置
   */
  createButton(x, y, type, options = {}) {
    const config = {
      x,
      y,
      width: options.width || 140,
      height: options.height || 40,
      type,
      text: options.text || RewardTypes[type]?.name || '观看广告',
      rewardText: options.rewardText || '',
      onClick: options.onClick || null,
      visible: true,
      cooldown: 0,
    };

    this.buttons.push(config);
    return config;
  }

  /**
   * 更新按钮状态
   */
  update(deltaTime = 16) {
    this.time += deltaTime;

    this.buttons.forEach(btn => {
      btn.cooldown = this.adManager.getRemainingCooldown(btn.type);
    });
  }

  /**
   * 绘制所有广告按钮
   */
  draw(ctx) {
    this.buttons.forEach(btn => {
      if (!btn.visible) return;
      this.drawButton(ctx, btn);
    });
  }

  /**
   * 绘制单个广告按钮
   */
  drawButton(ctx, btn) {
    const canWatch = this.adManager.canWatchAd(btn.type).canWatch;

    ctx.save();

    // 按钮背景
    const bgColor = canWatch ? COLORS.primary.orange : '#999';
    ctx.globalAlpha = canWatch ? 1 : 0.6;

    drawRoundedRect(ctx, btn.x, btn.y, btn.width, btn.height, 8, bgColor);

    // 视频图标
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const iconX = btn.x + 18;
    const iconY = btn.y + btn.height / 2;

    // 播放三角形
    ctx.beginPath();
    ctx.moveTo(iconX - 5, iconY - 6);
    ctx.lineTo(iconX - 5, iconY + 6);
    ctx.lineTo(iconX + 5, iconY);
    ctx.closePath();
    ctx.fill();

    // 文字
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(btn.text, btn.x + 30, btn.y + btn.height / 2);

    // 奖励提示
    if (btn.rewardText && canWatch) {
      ctx.font = '10px Arial';
      ctx.fillStyle = '#FFD700';
      ctx.fillText(btn.rewardText, btn.x + 30, btn.y + btn.height / 2 + 12);
    }

    // 冷却遮罩
    if (btn.cooldown > 0) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      drawRoundedRect(ctx, btn.x, btn.y, btn.width, btn.height, 8, 'rgba(0,0,0,0.5)');

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${btn.cooldown}s`, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }

    ctx.restore();
  }

  /**
   * 绘制游戏结束双倍奖励按钮
   */
  drawDoubleRewardButton(ctx, x, y, score) {
    const canWatch = this.adManager.canWatchAd(RewardTypes.DOUBLE_REWARD.id).canWatch;

    ctx.save();

    const width = 160;
    const height = 50;

    // 按钮背景
    const gradient = ctx.createLinearGradient(x, y, x + width, y);
    gradient.addColorStop(0, canWatch ? '#FF6B35' : '#999');
    gradient.addColorStop(1, canWatch ? '#F7931E' : '#666');

    ctx.fillStyle = gradient;
    drawRoundedRect(ctx, x, y, width, height, 10, gradient);

    // 视频图标
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(x + 25, y + height / 2, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = canWatch ? '#FF6B35' : '#666';
    ctx.beginPath();
    ctx.moveTo(x + 22, y + height / 2 - 5);
    ctx.lineTo(x + 22, y + height / 2 + 5);
    ctx.lineTo(x + 30, y + height / 2);
    ctx.closePath();
    ctx.fill();

    // 文字
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('双倍奖励', x + width / 2 + 15, y + 20);

    ctx.font = '12px Arial';
    ctx.fillText(`${score} → ${score * 2}`, x + width / 2 + 15, y + 36);

    ctx.restore();

    return { x, y, width, height, canWatch };
  }

  /**
   * 绘制复活按钮
   */
  drawReviveButton(ctx, x, y) {
    const canWatch = this.adManager.canWatchAd(RewardTypes.REVIVE.id).canWatch;

    ctx.save();

    const width = 120;
    const height = 45;

    // 发光效果
    if (canWatch) {
      ctx.shadowColor = COLORS.primary.green;
      ctx.shadowBlur = 10 + Math.sin(this.time * 0.005) * 5;
    }

    ctx.fillStyle = canWatch ? COLORS.primary.green : '#999';
    drawRoundedRect(ctx, x, y, width, height, 8, ctx.fillStyle);

    // 心形图标
    ctx.fillStyle = '#FFF';
    ctx.font = '18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❤', x + 20, y + height / 2);

    ctx.font = 'bold 13px Arial';
    ctx.fillText('复活继续', x + width / 2 + 10, y + height / 2);

    ctx.restore();

    return { x, y, width, height, canWatch };
  }

  /**
   * 绘制获取道具按钮
   */
  drawItemButton(ctx, x, y, itemName) {
    const canWatch = this.adManager.canWatchAd(RewardTypes.ITEM.id).canWatch;

    ctx.save();

    const width = 100;
    const height = 36;

    ctx.fillStyle = canWatch ? COLORS.primary.purple : '#999';
    ctx.globalAlpha = canWatch ? 1 : 0.6;
    drawRoundedRect(ctx, x, y, width, height, 6, ctx.fillStyle);

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🎬 ${itemName}`, x + width / 2, y + height / 2);

    ctx.restore();

    return { x, y, width, height, canWatch };
  }

  /**
   * 绘制加时按钮
   */
  drawExtraTimeButton(ctx, x, y, extraSeconds) {
    const canWatch = this.adManager.canWatchAd(RewardTypes.EXTRA_TIME.id).canWatch;

    ctx.save();

    const width = 110;
    const height = 40;

    ctx.fillStyle = canWatch ? COLORS.primary.blue : '#999';
    drawRoundedRect(ctx, x, y, width, height, 8, ctx.fillStyle);

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⏱ +' + extraSeconds + '秒', x + width / 2, y + height / 2);

    ctx.restore();

    return { x, y, width, height, canWatch };
  }

  /**
   * 检查点击
   */
  handleClick(tx, ty) {
    for (const btn of this.buttons) {
      if (!btn.visible) continue;

      if (tx >= btn.x && tx <= btn.x + btn.width &&
          ty >= btn.y && ty <= btn.y + btn.height) {
        if (btn.cooldown <= 0 && btn.onClick) {
          this.adManager.showRewardedAd(btn.type, btn.onClick);
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 清除所有按钮
   */
  clearButtons() {
    this.buttons = [];
  }
}

// 全局实例
let adUIInstance = null;

export function getAdUI() {
  if (!adUIInstance) {
    adUIInstance = new AdUI();
  }
  return adUIInstance;
}

export default AdUI;