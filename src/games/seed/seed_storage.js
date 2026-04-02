/**
 * 种子养成游戏 - 数据存储
 * 管理游戏进度的持久化存储
 */

import { saveData, loadData } from '../../utils/storage.js';
import { Plant, PlantCollection } from './seed_model.js';
import { WeatherSystem } from './weather_system.js';

const STORAGE_KEYS = {
  SEED_GAME_PROGRESS: 'seed_game_progress_v2',
  SEED_COLLECTION: 'seed_collection_v2',
  SEED_ACHIEVEMENTS: 'seed_achievements_v2',
  SEED_HISTORY: 'seed_history_v2',
};

// 成就定义
export const AchievementDefinitions = {
  // 收获成就
  harvest_10: { id: 'harvest_10', name: '初学者园丁', description: '收获10次', icon: '🌱', target: 10 },
  harvest_50: { id: 'harvest_50', name: '勤奋园丁', description: '收获50次', icon: '🌿', target: 50 },
  harvest_100: { id: 'harvest_100', name: '资深园丁', description: '收获100次', icon: '🌳', target: 100 },
  harvest_500: { id: 'harvest_500', name: '园艺大师', description: '收获500次', icon: '🏆', target: 500 },
  harvest_1000: { id: 'harvest_1000', name: '传奇园丁', description: '收获1000次', icon: '👑', target: 1000 },

  // 等级成就
  level_5: { id: 'level_5', name: '初级培育师', description: '种出5级植物', icon: '⭐', target: 5 },
  level_10: { id: 'level_10', name: '中级培育师', description: '种出10级植物', icon: '🌟', target: 10 },
  level_20: { id: 'level_20', name: '高级培育师', description: '种出20级植物', icon: '💫', target: 20 },
  level_50: { id: 'level_50', name: '大师培育师', description: '种出50级植物', icon: '✨', target: 50 },

  // 稀有度成就
  rarity_rare: { id: 'rarity_rare', name: '稀有发现', description: '首次获得稀有植物', icon: '💎' },
  rarity_epic: { id: 'rarity_epic', name: '史诗收藏', description: '首次获得史诗植物', icon: '💜' },
  rarity_legendary: { id: 'rarity_legendary', name: '传说之缘', description: '首次获得传说植物', icon: '💛' },
  rarity_mythic: { id: 'rarity_mythic', name: '神话降临', description: '首次获得神话植物', icon: '🪻' },

  // 收藏成就
  collection_10: { id: 'collection_10', name: '小收藏家', description: '收集10种不同植物', icon: '📚', target: 10 },
  collection_50: { id: 'collection_50', name: '收藏家', description: '收集50种不同植物', icon: '📖', target: 50 },
  collection_100: { id: 'collection_100', name: '大收藏家', description: '收集100种不同植物', icon: '📚', target: 100 },

  // 天气成就
  weather_all: { id: 'weather_all', name: '风雨无阻', description: '经历所有天气类型', icon: '🌤️' },
  weather_chaos: { id: 'weather_chaos', name: '混沌之子', description: '在混沌风暴中成功收获', icon: '🌀' },

  // 特殊成就
  perfect_harvest: { id: 'perfect_harvest', name: '完美收获', description: '以100%健康度收获', icon: '💯' },
  mutation: { id: 'mutation', name: '变异观察者', description: '成功培育出变异植物', icon: '🧬' },
  speed_grow: { id: 'speed_grow', name: '速成达人', description: '30秒内让植物成熟', icon: '⚡' },
};

/**
 * 保存游戏进度
 */
export function saveSeedProgress(plant, weatherSystem) {
  return saveData(STORAGE_KEYS.SEED_GAME_PROGRESS, {
    plant: plant ? plant.toJSON() : null,
    weather: weatherSystem ? weatherSystem.toJSON() : null,
    savedAt: Date.now(),
  });
}

/**
 * 加载游戏进度
 */
export function loadSeedProgress() {
  return loadData(STORAGE_KEYS.SEED_GAME_PROGRESS, null);
}

/**
 * 清除游戏进度
 */
export function clearSeedProgress() {
  try {
    wx.removeStorageSync(STORAGE_KEYS.SEED_GAME_PROGRESS);
    return true;
  } catch (e) {
    console.error('清除游戏进度失败:', e);
    return false;
  }
}

/**
 * 保存收藏数据
 */
export function saveSeedCollection(collection) {
  return saveData(STORAGE_KEYS.SEED_COLLECTION, collection.toJSON());
}

/**
 * 加载收藏数据
 */
export function loadSeedCollection() {
  const data = loadData(STORAGE_KEYS.SEED_COLLECTION, null);
  return PlantCollection.fromJSON(data);
}

/**
 * 保存成就数据
 */
export function saveSeedAchievements(achievements) {
  return saveData(STORAGE_KEYS.SEED_ACHIEVEMENTS, achievements);
}

/**
 * 加载成就数据
 */
export function loadSeedAchievements() {
  return loadData(STORAGE_KEYS.SEED_ACHIEVEMENTS, {
    unlocked: [], // 已解锁的成就ID
    progress: {}, // 成就进度
    totalHarvests: 0,
    highestLevel: 0,
    weatherExperienced: [],
    lastAchievementTime: 0,
  });
}

/**
 * 保存历史记录
 */
export function saveSeedHistory(history) {
  return saveData(STORAGE_KEYS.SEED_HISTORY, {
    records: history.slice(-100), // 保留最近100条
    savedAt: Date.now(),
  });
}

/**
 * 加载历史记录
 */
export function loadSeedHistory() {
  const data = loadData(STORAGE_KEYS.SEED_HISTORY, { records: [] });
  return data.records || [];
}

/**
 * 检查并更新成就
 * @param {Plant} plant 收获的植物
 * @param {PlantCollection} collection 收藏数据
 * @param {Object} weather 天气信息
 * @returns {Array} 新解锁的成就列表
 */
export function checkAndUpdateAchievements(plant, collection, weather = null) {
  const achievements = loadSeedAchievements();
  const newAchievements = [];

  // 更新总收获次数
  achievements.totalHarvests = (achievements.totalHarvests || 0) + 1;

  // 更新最高等级
  if (plant.level > (achievements.highestLevel || 0)) {
    achievements.highestLevel = plant.level;
  }

  // 检查收获成就
  Object.entries(AchievementDefinitions)
    .filter(([key]) => key.startsWith('harvest_'))
    .forEach(([key, def]) => {
      if (!achievements.unlocked.includes(def.id) && achievements.totalHarvests >= def.target) {
        achievements.unlocked.push(def.id);
        newAchievements.push(def);
      }
    });

  // 检查等级成就
  Object.entries(AchievementDefinitions)
    .filter(([key]) => key.startsWith('level_'))
    .forEach(([key, def]) => {
      if (!achievements.unlocked.includes(def.id) && plant.level >= def.target) {
        achievements.unlocked.push(def.id);
        newAchievements.push(def);
      }
    });

  // 检查稀有度成就
  if (plant.rarity < 0.4 && !achievements.unlocked.includes('rarity_rare')) {
    achievements.unlocked.push('rarity_rare');
    newAchievements.push(AchievementDefinitions.rarity_rare);
  }
  if (plant.rarity < 0.2 && !achievements.unlocked.includes('rarity_epic')) {
    achievements.unlocked.push('rarity_epic');
    newAchievements.push(AchievementDefinitions.rarity_epic);
  }
  if (plant.rarity < 0.1 && !achievements.unlocked.includes('rarity_legendary')) {
    achievements.unlocked.push('rarity_legendary');
    newAchievements.push(AchievementDefinitions.rarity_legendary);
  }
  if (plant.rarity < 0.05 && !achievements.unlocked.includes('rarity_mythic')) {
    achievements.unlocked.push('rarity_mythic');
    newAchievements.push(AchievementDefinitions.rarity_mythic);
  }

  // 检查收藏成就
  const collectionSize = collection.collectedPlants.length;
  Object.entries(AchievementDefinitions)
    .filter(([key]) => key.startsWith('collection_'))
    .forEach(([key, def]) => {
      if (!achievements.unlocked.includes(def.id) && collectionSize >= def.target) {
        achievements.unlocked.push(def.id);
        newAchievements.push(def);
      }
    });

  // 检查天气成就
  if (weather) {
    if (!achievements.weatherExperienced.includes(weather.id)) {
      achievements.weatherExperienced.push(weather.id);
    }

    // 检查是否经历所有天气
    const allWeatherIds = ['sunny', 'rainy', 'storm', 'rainbow', 'moonlight', 'meteor', 'chaos'];
    if (allWeatherIds.every(id => achievements.weatherExperienced.includes(id))) {
      if (!achievements.unlocked.includes('weather_all')) {
        achievements.unlocked.push('weather_all');
        newAchievements.push(AchievementDefinitions.weather_all);
      }
    }

    // 混沌风暴成就
    if (weather.id === 'chaos' && !achievements.unlocked.includes('weather_chaos')) {
      achievements.unlocked.push('weather_chaos');
      newAchievements.push(AchievementDefinitions.weather_chaos);
    }
  }

  // 检查完美收获
  if (plant.health >= 1.0 && !achievements.unlocked.includes('perfect_harvest')) {
    achievements.unlocked.push('perfect_harvest');
    newAchievements.push(AchievementDefinitions.perfect_harvest);
  }

  // 检查速成
  if (plant.totalGrowTime <= 30000 && !achievements.unlocked.includes('speed_grow')) {
    achievements.unlocked.push('speed_grow');
    newAchievements.push(AchievementDefinitions.speed_grow);
  }

  // 检查变异
  if (plant.mutations && plant.mutations.length > 0 && !achievements.unlocked.includes('mutation')) {
    achievements.unlocked.push('mutation');
    newAchievements.push(AchievementDefinitions.mutation);
  }

  // 更新时间
  if (newAchievements.length > 0) {
    achievements.lastAchievementTime = Date.now();
  }

  saveSeedAchievements(achievements);
  return newAchievements;
}

/**
 * 获取成就进度
 */
export function getAchievementProgress(achievementId, collection) {
  const achievements = loadSeedAchievements();
  const def = AchievementDefinitions[achievementId];

  if (!def) return null;

  if (achievements.unlocked.includes(achievementId)) {
    return { current: def.target, target: def.target, completed: true };
  }

  let current = 0;

  if (achievementId.startsWith('harvest_')) {
    current = achievements.totalHarvests || 0;
  } else if (achievementId.startsWith('level_')) {
    current = achievements.highestLevel || 0;
  } else if (achievementId.startsWith('collection_')) {
    current = collection.collectedPlants.length;
  }

  return { current, target: def.target, completed: false };
}

/**
 * 获取所有成就状态
 */
export function getAllAchievementsStatus() {
  const achievements = loadSeedAchievements();
  const status = {};

  Object.entries(AchievementDefinitions).forEach(([key, def]) => {
    status[key] = {
      ...def,
      unlocked: achievements.unlocked.includes(def.id),
    };
  });

  return status;
}

/**
 * 恢复完整游戏状态
 */
export function restoreGameState() {
  const progressData = loadSeedProgress();
  const collection = loadSeedCollection();
  const achievements = loadSeedAchievements();
  const history = loadSeedHistory();

  let plant = null;
  let weatherSystem = null;

  if (progressData) {
    if (progressData.plant) {
      plant = Plant.fromJSON(progressData.plant);
    }
    if (progressData.weather) {
      weatherSystem = WeatherSystem.fromJSON(progressData.weather);
    }
  }

  return {
    plant,
    weatherSystem: weatherSystem || new WeatherSystem(),
    collection,
    achievements,
    history,
  };
}

/**
 * 添加历史记录
 */
export function addHistoryRecord(record) {
  const history = loadSeedHistory();
  history.push({
    ...record,
    time: Date.now(),
  });
  saveSeedHistory(history);
}

export { STORAGE_KEYS };

// ============================================
// 每日任务系统
// ============================================

const DAILY_TASKS = [
  { id: 'harvest_3', name: '收获3次', target: 3, reward: 10 },
  { id: 'harvest_5', name: '收获5次', target: 5, reward: 20 },
  { id: 'water_5', name: '浇水5次', target: 5, reward: 5 },
  { id: 'fertilize_3', name: '施肥3次', target: 3, reward: 8 },
  { id: 'level_3', name: '种出3级植物', target: 3, reward: 15 },
  { id: 'level_5', name: '种出5级植物', target: 5, reward: 25 },
  { id: 'rare_plant', name: '获得稀有植物', target: 1, reward: 30 },
];

/**
 * 获取每日任务
 */
export function getDailyTasks() {
  const today = new Date().toDateString();
  const saved = loadData('seed_daily_tasks', null);

  if (!saved || saved.date !== today) {
    // 生成新的每日任务
    const shuffled = [...DAILY_TASKS].sort(() => Math.random() - 0.5);
    const tasks = shuffled.slice(0, 3).map(t => ({
      ...t,
      progress: 0,
      completed: false,
      claimed: false,
    }));

    saveData('seed_daily_tasks', { date: today, tasks });
    return tasks;
  }

  return saved.tasks;
}

/**
 * 更新任务进度
 */
export function updateTaskProgress(taskType, value = 1) {
  const tasks = getDailyTasks();

  tasks.forEach(task => {
    if (task.completed || task.claimed) return;

    if (task.id.startsWith(taskType)) {
      task.progress = Math.min(task.progress + value, task.target);
      if (task.progress >= task.target) {
        task.completed = true;
      }
    }
  });

  const today = new Date().toDateString();
  saveData('seed_daily_tasks', { date: today, tasks });
  return tasks;
}

/**
 * 领取任务奖励
 */
export function claimTaskReward(taskIndex, collection) {
  const tasks = getDailyTasks();
  const task = tasks[taskIndex];

  if (!task || !task.completed || task.claimed) {
    return { success: false, reward: 0 };
  }

  task.claimed = true;
  collection.addCoins(task.reward);

  const today = new Date().toDateString();
  saveData('seed_daily_tasks', { date: today, tasks });

  return { success: true, reward: task.reward };
}

// ============================================
// 杂交系统
// ============================================

/**
 * 杂交两个植物
 */
export function crossbreedPlants(plant1, plant2) {
  // 计算新品种属性
  const avgLevel = Math.floor((plant1.level + plant2.level) / 2);
  const levelVariation = Math.floor(Math.random() * 3) - 1;
  const newLevel = Math.max(1, avgLevel + levelVariation);

  // 稀有度有概率提升
  const avgRarity = (plant1.rarity + plant2.rarity) / 2;
  const rarityBonus = Math.random() < 0.2 ? 0.1 : 0;
  const newRarity = Math.max(0, avgRarity - rarityBonus);

  // 随机继承一个植物的特性
  const features = [];
  if (plant1.features && Math.random() < 0.5) {
    const idx = Math.floor(Math.random() * plant1.features.length);
    features.push(plant1.features[idx]);
  }
  if (plant2.features && Math.random() < 0.5) {
    const idx = Math.floor(Math.random() * plant2.features.length);
    if (!features.includes(plant2.features[idx])) {
      features.push(plant2.features[idx]);
    }
  }

  return {
    level: newLevel,
    rarity: newRarity,
    features,
    parent1: plant1.name,
    parent2: plant2.name,
    isHybrid: true,
  };
}

/**
 * 保存杂交记录
 */
export function saveHybridRecord(hybrid, parents) {
  const records = loadData('seed_hybrids', []);
  records.push({
    hybrid,
    parents,
    time: Date.now(),
  });
  saveData('seed_hybrids', records.slice(-50)); // 保留最近50条
}

/**
 * 获取杂交历史
 */
export function getHybridHistory() {
  return loadData('seed_hybrids', []);
}

// ============================================
// 排行榜系统
// ============================================

/**
 * 更新排行榜数据
 */
export function updateLeaderboard(collection) {
  const leaderboard = loadData('seed_leaderboard', {
    coins: 0,
    plants: 0,
    highestLevel: 0,
  });

  if (collection.coins > leaderboard.coins) {
    leaderboard.coins = collection.coins;
  }
  if (collection.collectedPlants.length > leaderboard.plants) {
    leaderboard.plants = collection.collectedPlants.length;
  }
  if (collection.highestLevelGrown > leaderboard.highestLevel) {
    leaderboard.highestLevel = collection.highestLevelGrown;
  }

  saveData('seed_leaderboard', leaderboard);
  return leaderboard;
}

/**
 * 获取排行榜数据
 */
export function getLeaderboard() {
  return loadData('seed_leaderboard', {
    coins: 0,
    plants: 0,
    highestLevel: 0,
  });
}