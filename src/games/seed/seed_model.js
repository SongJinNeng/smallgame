/**
 * 种子养成游戏 - 数据模型
 * 定义成长阶段、植物实例和收藏管理
 */

import { getRarityInfo } from './seed_names.js';
import { calculateReward } from './seed_generator.js';

// 成长阶段枚举
export const GrowthStage = {
  SEED: {
    id: 0,
    name: '种子',
    progressRange: [0, 0.12],
  },
  SPROUT: {
    id: 1,
    name: '发芽',
    progressRange: [0.12, 0.28],
  },
  SEEDLING: {
    id: 2,
    name: '幼苗',
    progressRange: [0.28, 0.48],
  },
  GROWING: {
    id: 3,
    name: '成长',
    progressRange: [0.48, 0.75],
  },
  BUDDING: {
    id: 4,
    name: '含苞',
    progressRange: [0.75, 0.9],
  },
  MATURE: {
    id: 5,
    name: '成熟',
    progressRange: [0.9, 1.0],
  },
};

/**
 * 获取当前成长阶段
 * @param {number} progress 成长进度 0-1
 * @returns {Object} 成长阶段对象
 */
export function getGrowthStage(progress) {
  for (const stage of Object.values(GrowthStage)) {
    if (progress >= stage.progressRange[0] && progress < stage.progressRange[1]) {
      return stage;
    }
  }
  return GrowthStage.MATURE;
}

/**
 * 植物类 - 支持随机生成的植物数据
 */
export class Plant {
  /**
   * @param {Object} plantData 从生成器获取的植物数据
   */
  constructor(plantData) {
    // 基础信息（来自生成器）
    this.id = plantData.id;
    this.name = plantData.name;
    this.level = plantData.level;
    this.rarity = plantData.rarity;
    this.rarityName = plantData.rarityName;
    this.rarityColor = plantData.rarityColor;
    this.colors = { ...plantData.colors };
    this.features = { ...plantData.features };
    this.traits = [...(plantData.traits || [])];
    this.price = plantData.price;
    this.baseReward = plantData.baseReward;
    this.baseGrowTime = plantData.growTime;

    // 种植状态
    this.instanceId = plantData.instanceId || `instance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.progress = plantData.progress || 0;
    this.water = plantData.water || 0.5;
    this.nutrient = plantData.nutrient || 0.5;
    this.health = plantData.health || 1.0;
    this.totalGrowTime = plantData.totalGrowTime || 0;
    this.plantedAt = plantData.plantedAt || Date.now();
    this.lastUpdateTime = plantData.lastUpdateTime || Date.now();

    // 成长时间（考虑特性加成）
    this.growTime = this.calculateActualGrowTime();

    // 天气影响记录
    this.weatherEffects = plantData.weatherEffects || [];

    // 是否被保护（暴雨天气）
    this.isProtected = plantData.isProtected || false;

    // 变异记录
    this.mutations = plantData.mutations || [];
  }

  /**
   * 计算实际成长时间
   */
  calculateActualGrowTime() {
    let time = this.baseGrowTime;

    // 特性影响
    this.traits.forEach(trait => {
      if (trait.effect === 'growSpeed') {
        time *= 1 - trait.value;
      }
    });

    return time;
  }

  /**
   * 获取当前成长阶段
   */
  getStage() {
    return getGrowthStage(this.progress);
  }

  /**
   * 是否已成熟
   */
  isMature() {
    return this.progress >= 1.0;
  }

  /**
   * 浇水
   */
  waterPlant() {
    const now = Date.now();
    if (now - (this.lastWaterTime || 0) < 3000) {
      return false;
    }
    this.water = Math.min(1, this.water + 0.35);
    this.lastWaterTime = now;
    return true;
  }

  /**
   * 施肥
   */
  fertilize() {
    const now = Date.now();
    if (now - (this.lastNutrientTime || 0) < 5000) {
      return false;
    }
    this.nutrient = Math.min(1, this.nutrient + 0.3);
    this.lastNutrientTime = now;
    return true;
  }

  /**
   * 保护植物（暴雨天气）
   */
  protect() {
    this.isProtected = true;
    return true;
  }

  /**
   * 应用天气效果
   * @param {Object} weather 天气对象
   */
  applyWeatherEffect(weather) {
    this.weatherEffects.push({
      weatherId: weather.id,
      time: Date.now(),
      growthModifier: weather.growthModifier,
    });

    // 保留最近10条天气记录
    if (this.weatherEffects.length > 10) {
      this.weatherEffects.shift();
    }
  }

  /**
   * 变异
   * @param {Object} mutationData 变异数据
   */
  mutate(mutationData) {
    this.mutations.push({
      ...mutationData,
      time: Date.now(),
    });

    // 应用变异效果
    if (mutationData.levelChange) {
      this.level += mutationData.levelChange;
    }
    if (mutationData.rarityChange) {
      this.rarity = Math.max(0.01, this.rarity + mutationData.rarityChange);
      const rarityInfo = getRarityInfo(this.rarity);
      this.rarityName = rarityInfo.name;
      this.rarityColor = rarityInfo.color;
    }
    if (mutationData.nameChange) {
      this.name = mutationData.nameChange;
    }
  }

  /**
   * 更新成长状态
   * @param {number} deltaTime 时间增量（毫秒）
   * @param {Object} weather 当前天气（可选）
   */
  update(deltaTime, weather = null) {
    // 水分和养分自然衰减
    const waterDecayBase = 0.0005;
    const nutrientDecayBase = 0.0003;

    let waterDecay = waterDecayBase;
    let nutrientDecay = nutrientDecayBase;

    // 天气影响衰减
    if (weather) {
      waterDecay *= weather.waterDecayModifier;
    }

    // 特性影响衰减
    this.traits.forEach(trait => {
      if (trait.effect === 'waterDecay') {
        waterDecay *= 1 + trait.value;
      }
    });

    this.water = Math.max(0, this.water - waterDecay * deltaTime);
    this.nutrient = Math.max(0, this.nutrient - nutrientDecay * deltaTime);

    // 计算健康度
    this.updateHealth(deltaTime, weather);

    // 计算成长速度
    let growSpeed = this.calculateGrowthSpeed(weather);

    // 更新成长进度
    const progressIncrease = (deltaTime / this.growTime) * growSpeed;
    this.progress = Math.min(1, this.progress + progressIncrease);

    this.totalGrowTime += deltaTime;
    this.lastUpdateTime = Date.now();
  }

  /**
   * 更新健康度
   */
  updateHealth(deltaTime, weather) {
    // 基础健康度变化
    if (this.water < 0.2 || this.nutrient < 0.2) {
      this.health = Math.max(0.3, this.health - 0.001 * deltaTime);
    } else if (this.water > 0.4 && this.nutrient > 0.4) {
      this.health = Math.min(1, this.health + 0.0005 * deltaTime);
    }

    // 特性影响
    this.traits.forEach(trait => {
      if (trait.effect === 'healthRegen') {
        this.health = Math.min(1, this.health + trait.value * 0.0001 * deltaTime);
      }
    });

    // 天气影响
    if (weather && weather.needsProtection && !this.isProtected) {
      const risk = weather.getHealthRisk();
      this.health = Math.max(0.3, this.health - risk * 0.001 * deltaTime);
    }
  }

  /**
   * 计算成长速度
   */
  calculateGrowthSpeed(weather = null) {
    // 基础因素
    const waterFactor = Math.min(1, this.water / 0.5);
    const nutrientFactor = Math.min(1, this.nutrient / 0.5);
    let speed = (waterFactor * 0.4 + nutrientFactor * 0.4 + 0.2) * this.health;

    // 天气加成
    if (weather) {
      speed *= weather.growthModifier;
    }

    // 特性加成
    this.traits.forEach(trait => {
      if (trait.effect === 'growSpeed') {
        speed *= 1 + trait.value;
      }
    });

    return speed;
  }

  /**
   * 收获
   * @param {boolean} doubleReward 是否双倍奖励
   * @returns {number} 奖励金币
   */
  harvest(doubleReward = false) {
    if (!this.isMature()) {
      return 0;
    }

    let reward = calculateReward(this.level, this.rarity, this.health);

    // 双倍奖励
    if (doubleReward) {
      reward *= 2;
    }

    return Math.floor(reward);
  }

  /**
   * 获取展示信息
   */
  getDisplayInfo() {
    return {
      name: this.name,
      level: this.level,
      rarity: this.rarityName,
      rarityColor: this.rarityColor,
      stage: this.getStage().name,
      progress: Math.round(this.progress * 100),
      health: Math.round(this.health * 100),
      traits: this.traits.map(t => t.name),
    };
  }

  /**
   * 序列化为JSON
   */
  toJSON() {
    return {
      id: this.id,
      instanceId: this.instanceId,
      name: this.name,
      level: this.level,
      rarity: this.rarity,
      rarityName: this.rarityName,
      rarityColor: this.rarityColor,
      colors: this.colors,
      features: this.features,
      traits: this.traits,
      price: this.price,
      baseReward: this.baseReward,
      baseGrowTime: this.baseGrowTime,
      growTime: this.growTime,
      progress: this.progress,
      water: this.water,
      nutrient: this.nutrient,
      health: this.health,
      totalGrowTime: this.totalGrowTime,
      plantedAt: this.plantedAt,
      lastUpdateTime: this.lastUpdateTime,
      lastWaterTime: this.lastWaterTime,
      lastNutrientTime: this.lastNutrientTime,
      isProtected: this.isProtected,
      weatherEffects: this.weatherEffects,
      mutations: this.mutations,
    };
  }

  /**
   * 从JSON恢复
   */
  static fromJSON(data) {
    if (!data) return null;
    const plant = new Plant(data);
    return plant;
  }
}

/**
 * 收藏管理类
 */
export class PlantCollection {
  constructor() {
    this.coins = 100; // 初始金币
    this.maxLevelUnlocked = 1; // 已解锁的最高等级
    this.collectedPlants = []; // 收藏的植物
    this.totalHarvests = 0; // 总收获次数
    this.totalCoinsEarned = 0; // 总获得金币
    this.highestLevelGrown = 0; // 种出的最高等级植物
    this.rarestPlant = null; // 最稀有的植物
  }

  /**
   * 花费金币购买种子
   */
  spendCoins(amount) {
    if (this.coins >= amount) {
      this.coins -= amount;
      return true;
    }
    return false;
  }

  /**
   * 增加金币
   */
  addCoins(amount) {
    this.coins += amount;
    this.totalCoinsEarned += amount;
  }

  /**
   * 添加收藏
   */
  addToCollection(plant) {
    // 检查是否已收藏
    if (!this.collectedPlants.find(p => p.id === plant.id)) {
      this.collectedPlants.push({
        id: plant.id,
        name: plant.name,
        level: plant.level,
        rarity: plant.rarity,
        rarityName: plant.rarityName,
        rarityColor: plant.rarityColor,
        harvestedAt: Date.now(),
      });

      // 更新最高等级
      if (plant.level > this.highestLevelGrown) {
        this.highestLevelGrown = plant.level;
      }

      // 更新最稀有
      if (!this.rarestPlant || plant.rarity < this.rarestPlant.rarity) {
        this.rarestPlant = {
          name: plant.name,
          rarity: plant.rarity,
          rarityName: plant.rarityName,
        };
      }
    }
  }

  /**
   * 记录收获
   */
  recordHarvest() {
    this.totalHarvests++;
  }

  /**
   * 解锁更高等级
   */
  unlockLevel(level) {
    if (level > this.maxLevelUnlocked) {
      this.maxLevelUnlocked = level;
    }
  }

  /**
   * 获取收藏统计
   */
  getStats() {
    return {
      coins: this.coins,
      totalHarvests: this.totalHarvests,
      totalCoinsEarned: this.totalCoinsEarned,
      collectionSize: this.collectedPlants.length,
      maxLevelUnlocked: this.maxLevelUnlocked,
      highestLevelGrown: this.highestLevelGrown,
      rarestPlant: this.rarestPlant,
    };
  }

  /**
   * 序列化为JSON
   */
  toJSON() {
    return {
      coins: this.coins,
      maxLevelUnlocked: this.maxLevelUnlocked,
      collectedPlants: this.collectedPlants,
      totalHarvests: this.totalHarvests,
      totalCoinsEarned: this.totalCoinsEarned,
      highestLevelGrown: this.highestLevelGrown,
      rarestPlant: this.rarestPlant,
    };
  }

  /**
   * 从JSON恢复
   */
  static fromJSON(data) {
    const collection = new PlantCollection();
    if (data) {
      collection.coins = data.coins || 100;
      collection.maxLevelUnlocked = data.maxLevelUnlocked || 1;
      collection.collectedPlants = data.collectedPlants || [];
      collection.totalHarvests = data.totalHarvests || 0;
      collection.totalCoinsEarned = data.totalCoinsEarned || 0;
      collection.highestLevelGrown = data.highestLevelGrown || 0;
      collection.rarestPlant = data.rarestPlant || null;
    }
    return collection;
  }
}