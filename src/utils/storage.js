/**
 * 存储管理工具
 * 用于保存和读取游戏进度
 */

const STORAGE_KEY = {
  WATER_SORT: 'water_sort_progress',
  JUMP_HIGH_SCORE: 'jump_high_score',
  MOLE_HIGH_SCORE: 'mole_high_score',
  USER_INFO: 'user_info',
};

/**
 * 保存数据到本地存储
 */
export function saveData(key, data) {
  try {
    wx.setStorageSync(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('保存数据失败:', e);
    return false;
  }
}

/**
 * 从本地存储读取数据
 */
export function loadData(key, defaultValue = null) {
  try {
    const data = wx.getStorageSync(key);
    if (data) {
      return JSON.parse(data);
    }
    return defaultValue;
  } catch (e) {
    console.error('读取数据失败:', e);
    return defaultValue;
  }
}

/**
 * 删除数据
 */
export function removeData(key) {
  try {
    wx.removeStorageSync(key);
    return true;
  } catch (e) {
    console.error('删除数据失败:', e);
    return false;
  }
}

/**
 * 清空所有数据
 */
export function clearAllData() {
  try {
    wx.clearStorageSync();
    return true;
  } catch (e) {
    console.error('清空数据失败:', e);
    return false;
  }
}

/**
 * 保存倒水排序进度
 */
export function saveWaterSortProgress(currentLevel, completedLevels = [], bestMoves = {}, levelStars = {}) {
  return saveData(STORAGE_KEY.WATER_SORT, {
    currentLevel,
    completedLevels,
    bestMoves,
    levelStars,
    lastPlayTime: Date.now(),
  });
}

/**
 * 读取倒水排序进度
 */
export function loadWaterSortProgress() {
  return loadData(STORAGE_KEY.WATER_SORT, {
    currentLevel: 0,
    completedLevels: [],
    bestMoves: {},
    levelStars: {},
    lastPlayTime: null,
  });
}

/**
 * 保存跳一跳最高分
 */
export function saveJumpHighScore(score) {
  const current = loadJumpHighScore();
  if (score > current) {
    saveData(STORAGE_KEY.JUMP_HIGH_SCORE, { highScore: score });
    return true;
  }
  return false;
}

/**
 * 读取跳一跳最高分
 */
export function loadJumpHighScore() {
  const data = loadData(STORAGE_KEY.JUMP_HIGH_SCORE, { highScore: 0 });
  return data.highScore;
}

/**
 * 保存打地鼠最高分
 */
export function saveMoleHighScore(score) {
  const current = loadMoleHighScore();
  if (score > current) {
    saveData(STORAGE_KEY.MOLE_HIGH_SCORE, { highScore: score });
    return true;
  }
  return false;
}

/**
 * 读取打地鼠最高分
 */
export function loadMoleHighScore() {
  const data = loadData(STORAGE_KEY.MOLE_HIGH_SCORE, { highScore: 0 });
  return data.highScore;
}

/**
 * 获取所有存储的游戏数据
 */
export function getAllGameData() {
  return {
    waterSort: loadWaterSortProgress(),
    jumpHighScore: loadJumpHighScore(),
    moleHighScore: loadMoleHighScore(),
  };
}

export { STORAGE_KEY };