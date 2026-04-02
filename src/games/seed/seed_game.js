/**
 * 种子养成游戏 - 主入口
 * 整合随机植物生成、天气系统、商店系统、成就系统
 */

import { Plant, PlantCollection, getGrowthStage } from './seed_model.js';
import { SeedRenderer } from './seed_renderer.js';
import { WeatherSystem, WeatherTypes } from './weather_system.js';
import {
  generateRandomPlant,
  generateShopOptions,
  createPlantInstance,
  calculateSeedPrice,
} from './seed_generator.js';
import { getRarityInfo } from './seed_names.js';
import {
  saveSeedProgress,
  loadSeedProgress,
  saveSeedCollection,
  loadSeedCollection,
  loadSeedAchievements,
  checkAndUpdateAchievements,
  clearSeedProgress,
  addHistoryRecord,
} from './seed_storage.js';
import {
  COLORS,
  drawGradientBackground,
  drawRoundedRect,
  drawCartoonButton,
  drawCartoonPopup,
} from '../../utils/ui_helper.js';

// 游戏状态
const GameState = {
  SHOP: 'SHOP', // 商店选择
  PLAYING: 'PLAYING', // 养成中
  HARVESTED: 'HARVESTED', // 已收获
};

export class SeedGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.renderer = new SeedRenderer(canvas, context, this.width, this.height);
    this.weatherSystem = new WeatherSystem();
    this.plant = null;
    this.collection = new PlantCollection();
    this.state = GameState.SHOP;
    this.lastUpdateTime = Date.now();
    this.lastReward = 0;
    this.time = 0;

    // 冷却时间
    this.waterCooldown = 0;
    this.fertilizeCooldown = 0;

    // 商店选项
    this.shopOptions = [];
    this.selectedShopIndex = 0;

    // 新解锁成就
    this.pendingAchievements = [];

    // 加载保存的数据
    this.loadGame();

    // 如果已有进行中的植物，直接进入游戏
    if (this.plant && this.plant.progress > 0 && !this.plant.isMature()) {
      this.state = GameState.PLAYING;
    } else {
      this.generateShop();
    }
  }

  /**
   * 加载游戏数据
   */
  loadGame() {
    // 加载收藏数据
    this.collection = loadSeedCollection();

    // 加载进行中的植物和天气
    const progressData = loadSeedProgress();
    if (progressData) {
      if (progressData.plant) {
        this.plant = Plant.fromJSON(progressData.plant);
      }
      if (progressData.weather) {
        this.weatherSystem = WeatherSystem.fromJSON(progressData.weather);
      }
    }
  }

  /**
   * 保存游戏数据
   */
  saveGame() {
    if (this.plant) {
      saveSeedProgress(this.plant, this.weatherSystem);
    }
    saveSeedCollection(this.collection);
  }

  /**
   * 生成商店选项
   */
  generateShop() {
    const maxLevel = Math.min(this.collection.maxLevelUnlocked + 2, this.collection.highestLevelGrown + 3);
    this.shopOptions = generateShopOptions(Math.max(1, maxLevel), this.collection.coins);
    this.selectedShopIndex = 0;
  }

  /**
   * 购买种子
   */
  buySeed(plantData) {
    let price = plantData.price;

    // 检查半价
    if (this.weatherSystem.halfPriceActive) {
      price = Math.floor(price / 2);
      this.weatherSystem.useHalfPrice();
    }

    if (!this.collection.spendCoins(price)) {
      return false;
    }

    // 创建植物实例
    this.plant = new Plant(plantData);
    this.state = GameState.PLAYING;
    this.lastUpdateTime = Date.now();
    this.saveGame();
    return true;
  }

  /**
   * 处理触摸开始
   */
  handleTouchStart(res) {
    const touch = res.touches[0];
    const tx = touch.clientX;
    const ty = touch.clientY;

    if (this.state === GameState.SHOP) {
      this.handleShopTouch(tx, ty);
    } else if (this.state === GameState.PLAYING) {
      this.handlePlayingTouch(tx, ty);
    } else if (this.state === GameState.HARVESTED) {
      // 点击任意位置返回商店
      this.state = GameState.SHOP;
      this.plant = null;
      clearSeedProgress();
      this.generateShop();
    }
  }

  /**
   * 处理商店触摸
   */
  handleShopTouch(tx, ty) {
    const popupWidth = this.width - 40;
    const popupX = 20;
    const popupY = 100;
    const itemHeight = 55;
    const startY = popupY + 75;

    // 检查点击了哪个种子选项
    for (let i = 0; i < this.shopOptions.length; i++) {
      const y = startY + i * itemHeight;
      if (tx >= popupX && tx <= popupX + popupWidth && ty >= y && ty <= y + itemHeight - 5) {
        this.selectedShopIndex = i;
        return;
      }
    }

    // 检查购买按钮
    const btnY = popupY + 300;
    const btnWidth = 150;
    const btnHeight = 40;
    const btnX = (this.width - btnWidth) / 2;

    if (tx >= btnX && tx <= btnX + btnWidth && ty >= btnY && ty <= btnY + btnHeight) {
      const selectedPlant = this.shopOptions[this.selectedShopIndex];
      if (selectedPlant && selectedPlant.canAfford) {
        this.buySeed(selectedPlant);
      }
    }

    // 检查刷新按钮
    const refreshBtnX = this.width - 60;
    const refreshBtnY = popupY + 35;
    if (tx >= refreshBtnX - 30 && tx <= refreshBtnX + 30 && ty >= refreshBtnY - 15 && ty <= refreshBtnY + 15) {
      this.generateShop();
    }
  }

  /**
   * 处理游戏中的触摸
   */
  handlePlayingTouch(tx, ty) {
    const buttonId = this.renderer.getClickedButton(tx, ty);

    if (!buttonId) return;

    const now = Date.now();
    const centerX = this.width / 2;
    const plantY = this.height * 0.7 - 100;

    switch (buttonId) {
      case 'water':
        if (this.waterCooldown <= 0 && this.plant.waterPlant()) {
          this.renderer.addWaterDrops(centerX, plantY);
          this.waterCooldown = 3000;
          this.saveGame();
        }
        break;

      case 'fertilize':
        if (this.fertilizeCooldown <= 0 && this.plant.fertilize()) {
          this.renderer.addFertilizerEffect(centerX, plantY);
          this.fertilizeCooldown = 5000;
          this.saveGame();
        }
        break;

      case 'harvest':
        if (this.plant.isMature()) {
          this.harvest();
        }
        break;
    }
  }

  /**
   * 收获植物
   */
  harvest() {
    if (!this.plant || !this.plant.isMature()) return;

    // 检查双倍奖励
    let doubleReward = false;
    if (this.weatherSystem.doubleRewardActive) {
      doubleReward = this.weatherSystem.useDoubleReward();
    }

    const reward = this.plant.harvest(doubleReward);
    this.lastReward = reward;
    this.collection.addCoins(reward);
    this.collection.addToCollection(this.plant);
    this.collection.recordHarvest();

    // 检查成就
    const newAchievements = checkAndUpdateAchievements(this.plant, this.collection, this.weatherSystem.currentWeather);
    if (newAchievements.length > 0) {
      this.pendingAchievements = newAchievements;
      // 显示第一个成就
      this.renderer.showAchievement(newAchievements[0]);
    }

    // 添加历史记录
    addHistoryRecord({
      plantName: this.plant.name,
      level: this.plant.level,
      rarity: this.plant.rarityName,
      reward,
    });

    // 解锁更高等级
    if (this.plant.level > this.collection.maxLevelUnlocked) {
      this.collection.unlockLevel(this.plant.level);
    }

    this.state = GameState.HARVESTED;
    this.renderer.addHarvestEffect(this.width / 2, this.height * 0.5);

    // 清除进度
    clearSeedProgress();
    this.saveGame();
  }

  handleTouchEnd(res) {
    // 不需要处理
  }

  /**
   * 更新游戏状态
   */
  update() {
    const now = Date.now();
    const deltaTime = now - this.lastUpdateTime;
    this.lastUpdateTime = now;
    this.time += deltaTime;

    // 更新冷却时间
    if (this.waterCooldown > 0) {
      this.waterCooldown -= deltaTime;
    }
    if (this.fertilizeCooldown > 0) {
      this.fertilizeCooldown -= deltaTime;
    }

    // 更新天气系统
    this.weatherSystem.update(deltaTime);

    // 更新植物成长
    if (this.state === GameState.PLAYING && this.plant) {
      // 应用天气效果
      if (this.weatherSystem.hasAutoWater()) {
        this.plant.water = Math.min(1, this.plant.water + 0.001 * deltaTime);
      }

      // 更新植物
      this.plant.update(deltaTime, this.weatherSystem.currentWeather);

      // 暴风雨伤害
      if (this.weatherSystem.needsProtection() && !this.plant.isProtected) {
        // 可以添加保护提示
      }

      // 变异机会
      if (this.weatherSystem.hasMutationChance() && Math.random() < 0.0001 * deltaTime) {
        this.applyMutation();
      }

      this.saveGame();
    }

    // 更新渲染器
    this.renderer.update(deltaTime);
  }

  /**
   * 应用变异
   */
  applyMutation() {
    if (!this.plant) return;

    const levelChange = Math.random() < 0.5 ? 1 : -1;
    const rarityChange = (Math.random() - 0.5) * 0.2;

    this.plant.mutate({
      levelChange,
      rarityChange,
      nameChange: generateRandomPlant(Math.max(1, this.plant.level + levelChange)).name,
    });
  }

  /**
   * 绘制游戏
   */
  draw() {
    // 绘制天气背景
    this.weatherSystem.draw(this.context, this.width, this.height);

    if (this.state === GameState.SHOP) {
      this.drawShop();
    } else {
      this.renderer.render({
        state: this.state,
        plant: this.plant,
        lastReward: this.lastReward,
        totalCoins: this.collection.coins,
      });
    }
  }

  /**
   * 绘制商店界面
   */
  drawShop() {
    const ctx = this.context;

    // 半透明遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 标题
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('种子商店', this.width / 2, 70);

    // 金币显示
    ctx.fillStyle = COLORS.primary.orange;
    ctx.font = 'bold 18px Arial';
    ctx.fillText(`金币: ${this.collection.coins}`, this.width / 2, 95);

    // 绘制商店选项
    this.renderer.drawShopPopup(this.shopOptions, this.collection.coins, this.selectedShopIndex);

    // 购买按钮
    const selectedPlant = this.shopOptions[this.selectedShopIndex];
    const canBuy = selectedPlant && selectedPlant.canAfford;
    const btnY = 380;
    const btnWidth = 150;
    const btnHeight = 40;
    const btnX = (this.width - btnWidth) / 2;

    ctx.save();
    if (!canBuy) {
      ctx.globalAlpha = 0.5;
    }
    drawCartoonButton(ctx, btnX, btnY, btnWidth, btnHeight, '购买种子', canBuy ? COLORS.primary.green : '#999');
    ctx.restore();

    // 刷新按钮
    ctx.fillStyle = COLORS.primary.blue;
    ctx.font = '14px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('刷新', this.width - 30, 140);

    // 统计信息
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      `已收集: ${this.collection.collectedPlants.length}种 | 最高: Lv.${this.collection.highestLevelGrown}`,
      this.width / 2,
      this.height - 30
    );

    ctx.textAlign = 'left';
  }
}