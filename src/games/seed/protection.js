/**
 * 种子养成游戏 - 保护机制系统
 * 暴雨天气保护交互，保护道具系统，保护奖励
 */

import { getAdManager, RewardTypes as AdRewardTypes } from './ad_manager.js';

// 保护道具类型
export const ProtectionItems = {
  UMBRELLA: {
    id: 'umbrella',
    name: '小雨伞',
    description: '保护植物免受暴雨伤害',
    icon: '☂️',
    duration: 30000, // 30秒
    price: 50,
  },
  GREENHOUSE: {
    id: 'greenhouse',
    name: '小温室',
    description: '完全保护植物免受所有天气伤害',
    icon: '🏠',
    duration: 60000, // 60秒
    price: 100,
  },
  FORCE_FIELD: {
    id: 'force_field',
    name: '能量护盾',
    description: '强力保护，同时增加成长速度',
    icon: '🛡️',
    duration: 45000,
    price: 150,
    bonusGrowth: 0.2, // +20%成长速度
  },
};

// 保护状态
export const ProtectionState = {
  NONE: 'none',
  ACTIVE: 'active',
  EXPIRED: 'expired',
};

/**
 * 保护管理器类
 */
export class ProtectionManager {
  constructor() {
    // 当前保护状态
    this.currentProtection = null;
    this.protectionEndTime = 0;

    // 拥有的保护道具
    this.inventory = {
      umbrella: 2, // 初始赠送2个
      greenhouse: 0,
      force_field: 0,
    };

    // 保护成功奖励记录
    this.protectionRewards = [];

    // UI状态
    this.showWarning = false;
    this.warningDismissed = false;
  }

  /**
   * 检查是否需要保护
   * @param {Object} weather 当前天气
   * @returns {boolean}
   */
  needsProtection(weather) {
    if (!weather) return false;

    const dangerousWeather = ['storm', 'chaos'];
    return dangerousWeather.includes(weather.id);
  }

  /**
   * 检查保护状态
   */
  getProtectionState() {
    if (!this.currentProtection) {
      return { state: ProtectionState.NONE, remaining: 0 };
    }

    const now = Date.now();
    if (now >= this.protectionEndTime) {
      // 保护已过期
      const expired = this.currentProtection;
      this.currentProtection = null;
      return { state: ProtectionState.EXPIRED, item: expired };
    }

    return {
      state: ProtectionState.ACTIVE,
      item: this.currentProtection,
      remaining: this.protectionEndTime - now,
    };
  }

  /**
   * 使用保护道具
   * @param {string} itemId 道具ID
   * @returns {boolean} 是否成功使用
   */
  useItem(itemId) {
    const item = ProtectionItems[itemItem.toUpperCase()] || Object.values(ProtectionItems).find(i => i.id === itemId);
    if (!item) return false;

    // 检查库存
    if (!this.inventory[item.id] || this.inventory[item.id] <= 0) {
      return false;
    }

    // 消耗道具
    this.inventory[item.id]--;

    // 激活保护
    this.currentProtection = item;
    this.protectionEndTime = Date.now() + item.duration;

    return true;
  }

  /**
   * 购买保护道具
   * @param {string} itemId 道具ID
   * @param {number} coins 当前金币
   * @returns {{success: boolean, cost: number}}
   */
  buyItem(itemId, coins) {
    const item = Object.values(ProtectionItems).find(i => i.id === itemId);
    if (!item) return { success: false, cost: 0 };

    if (coins < item.price) {
      return { success: false, cost: item.price };
    }

    this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;

    return { success: true, cost: item.price };
  }

  /**
   * 通过广告获得保护
   */
  useAdProtection() {
    return new Promise((resolve) => {
      const adManager = getAdManager();
      adManager.watchAdForProtect(() => {
        // 激活免费保护（基础小雨伞效果）
        this.currentProtection = {
          ...ProtectionItems.UMBRELLA,
          fromAd: true,
        };
        this.protectionEndTime = Date.now() + ProtectionItems.UMBRELLA.duration;
        resolve(true);
      });
    });
  }

  /**
   * 检查是否有保护效果
   */
  hasProtection() {
    const state = this.getProtectionState();
    return state.state === ProtectionState.ACTIVE;
  }

  /**
   * 获取成长加成
   */
  getGrowthBonus() {
    if (!this.hasProtection()) return 0;

    return this.currentProtection?.bonusGrowth || 0;
  }

  /**
   * 记录保护成功
   * @param {Object} weather 天气信息
   */
  recordProtectionSuccess(weather) {
    const reward = {
      time: Date.now(),
      weatherId: weather.id,
      coins: this.calculateProtectionReward(weather),
    };

    this.protectionRewards.push(reward);

    // 只保留最近10条
    if (this.protectionRewards.length > 10) {
      this.protectionRewards.shift();
    }

    return reward;
  }

  /**
   * 计算保护奖励
   */
  calculateProtectionReward(weather) {
    switch (weather.id) {
      case 'storm':
        return 30;
      case 'chaos':
        return 50;
      default:
        return 10;
    }
  }

  /**
   * 显示天气警告
   */
  showWeatherWarning() {
    this.showWarning = true;
    this.warningDismissed = false;
  }

  /**
   * 关闭警告
   */
  dismissWarning() {
    this.warningDismissed = true;
    this.showWarning = false;
  }

  /**
   * 保存状态
   */
  save() {
    try {
      wx.setStorageSync('seed_protection', {
        inventory: this.inventory,
        protectionRewards: this.protectionRewards,
      });
    } catch (e) {
      console.error('保存保护状态失败:', e);
    }
  }

  /**
   * 加载状态
   */
  load() {
    try {
      const data = wx.getStorageSync('seed_protection');
      if (data) {
        this.inventory = data.inventory || { umbrella: 2, greenhouse: 0, force_field: 0 };
        this.protectionRewards = data.protectionRewards || [];
      }
    } catch (e) {
      console.error('加载保护状态失败:', e);
    }
  }
}

/**
 * 保护机制UI渲染器
 */
export class ProtectionRenderer {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;

    this.buttons = [];
    this.time = 0;
  }

  /**
   * 绘制保护状态指示器
   */
  drawProtectionIndicator(manager, x, y) {
    const ctx = this.ctx;
    const state = manager.getProtectionState();

    if (state.state === ProtectionState.NONE) {
      return;
    }

    // 保护图标
    const item = state.item;
    ctx.font = '24px Arial';
    ctx.fillText(item.icon, x, y);

    // 剩余时间
    if (state.state === ProtectionState.ACTIVE) {
      const seconds = Math.ceil(state.remaining / 1000);
      ctx.fillStyle = '#4CAF50';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${seconds}s`, x + 12, y + 20);
      ctx.textAlign = 'left';
    }
  }

  /**
   * 绘制天气警告弹窗
   */
  drawWeatherWarning(manager, weather) {
    if (!manager.showWarning || manager.warningDismissed) {
      return;
    }

    const ctx = this.ctx;
    this.buttons = [];

    // 遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 弹窗
    const popupWidth = 300;
    const popupHeight = 280;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.roundRect(popupX, popupY, popupWidth, popupHeight, 15);
    ctx.fill();

    // 警告图标
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⚠️', this.width / 2, popupY + 60);

    // 标题
    ctx.fillStyle = '#F44336';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('天气警告', this.width / 2, popupY + 100);

    // 天气信息
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.fillText(`${weather.icon} ${weather.name}来袭！`, this.width / 2, popupY + 135);
    ctx.font = '14px Arial';
    ctx.fillStyle = '#666';
    ctx.fillText('植物可能受到伤害', this.width / 2, popupY + 160);

    // 保护按钮
    const btnY = popupY + 190;
    const btnWidth = 120;
    const btnHeight = 40;

    // 道具保护
    const itemBtnX = popupX + 20;
    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.roundRect(itemBtnX, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.fillText('使用道具', itemBtnX + btnWidth / 2, btnY + 26);

    this.buttons.push({
      id: 'use_item',
      x: itemBtnX,
      y: btnY,
      width: btnWidth,
      height: btnHeight,
    });

    // 广告保护
    const adBtnX = popupX + 160;
    ctx.fillStyle = '#FF9800';
    ctx.beginPath();
    ctx.roundRect(adBtnX, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.fillText('看广告免费', adBtnX + btnWidth / 2, btnY + 26);

    this.buttons.push({
      id: 'watch_ad',
      x: adBtnX,
      y: btnY,
      width: btnWidth,
      height: btnHeight,
    });

    // 忽略按钮
    ctx.fillStyle = '#999';
    ctx.font = '12px Arial';
    ctx.fillText('忽略', this.width / 2, popupY + popupHeight - 15);

    ctx.textAlign = 'left';
  }

  /**
   * 绘制保护道具选择弹窗
   */
  drawItemSelection(manager) {
    const ctx = this.ctx;

    // 遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 弹窗
    const popupWidth = 300;
    const popupHeight = 320;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.roundRect(popupX, popupY, popupWidth, popupHeight, 15);
    ctx.fill();

    // 标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('选择保护道具', this.width / 2, popupY + 35);

    // 道具列表
    const items = Object.values(ProtectionItems);
    const itemHeight = 60;
    const startY = popupY + 60;

    items.forEach((item, index) => {
      const y = startY + index * itemHeight;
      const owned = manager.inventory[item.id] || 0;

      // 背景
      ctx.fillStyle = owned > 0 ? 'rgba(76,175,80,0.1)' : 'rgba(200,200,200,0.2)';
      ctx.beginPath();
      ctx.roundRect(popupX + 15, y, popupWidth - 30, itemHeight - 5, 8);
      ctx.fill();

      // 图标
      ctx.font = '28px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(item.icon, popupX + 25, y + 35);

      // 名称和描述
      ctx.fillStyle = '#333';
      ctx.font = 'bold 14px Arial';
      ctx.fillText(item.name, popupX + 65, y + 25);
      ctx.fillStyle = '#666';
      ctx.font = '11px Arial';
      ctx.fillText(item.description, popupX + 65, y + 42);

      // 数量/购买
      ctx.textAlign = 'right';
      if (owned > 0) {
        ctx.fillStyle = '#4CAF50';
        ctx.font = 'bold 14px Arial';
        ctx.fillText(`x${owned}`, popupX + popupWidth - 25, y + 35);
      } else {
        ctx.fillStyle = '#FF9800';
        ctx.font = '12px Arial';
        ctx.fillText(`${item.price}币`, popupX + popupWidth - 25, y + 35);
      }

      // 记录按钮
      this.buttons.push({
        id: `item_${item.id}`,
        x: popupX + 15,
        y,
        width: popupWidth - 30,
        height: itemHeight - 5,
      });
    });

    // 关闭按钮
    const closeY = popupY + popupHeight - 45;
    ctx.fillStyle = '#999';
    ctx.beginPath();
    ctx.roundRect(popupX + 100, closeY, 100, 35, 8);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('关闭', this.width / 2, closeY + 23);

    this.buttons.push({
      id: 'close',
      x: popupX + 100,
      y: closeY,
      width: 100,
      height: 35,
    });

    ctx.textAlign = 'left';
  }

  /**
   * 绘制保护成功奖励弹窗
   */
  drawProtectionSuccess(reward) {
    const ctx = this.ctx;

    // 遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 弹窗
    const popupWidth = 250;
    const popupHeight = 180;
    const popupX = (this.width - popupWidth) / 2;
    const popupY = (this.height - popupHeight) / 2;

    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.roundRect(popupX, popupY, popupWidth, popupHeight, 15);
    ctx.fill();

    // 图标
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🛡️', this.width / 2, popupY + 60);

    // 标题
    ctx.fillStyle = '#4CAF50';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('保护成功！', this.width / 2, popupY + 100);

    // 奖励
    ctx.fillStyle = '#FF9800';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`+${reward.coins} 金币`, this.width / 2, popupY + 140);

    // 提示
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.fillText('点击继续', this.width / 2, popupY + popupHeight - 10);

    ctx.textAlign = 'left';
  }

  /**
   * 处理触摸
   */
  handleTouch(tx, ty) {
    for (const btn of this.buttons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return btn.id;
      }
    }
    return null;
  }

  /**
   * 更新
   */
  update(deltaTime) {
    this.time += deltaTime;
    this.buttons = [];
  }
}

export default ProtectionManager;