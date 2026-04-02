/**
 * 关卡管理器
 */

import { LEVELS, ENDLESS_CONFIG } from '../data/levels';
import { calculateEnemyStats, LEVEL_DIFFICULTY } from '../data/enemies';

export class LevelManager {
  constructor(game) {
    this.game = game;

    this.currentLevel = null;
    this.currentLevelIndex = 0;
    this.currentWave = 0;
    this.totalWaves = 0;

    this.lives = 3;
    this.maxLives = 3;
    this.gold = 0;
    this.startGold = 100;

    this.isBossWave = false;
    this.bossSpawned = false;

    this.gameState = 'idle'; // idle, playing, paused, victory, defeat
  }

  /**
   * 开始关卡
   */
  startLevel(levelId) {
    const level = LEVELS.find(l => l.id === levelId);
    if (!level) return false;

    this.currentLevel = level;
    this.currentLevelIndex = LEVELS.indexOf(level);
    this.currentWave = 0;
    this.totalWaves = level.waves;
    this.lives = this.maxLives;
    this.gold = level.startGold || this.startGold;
    this.isBossWave = false;
    this.bossSpawned = false;
    this.gameState = 'playing';

    // 重置战斗管理器
    this.game.battleManager.reset();

    return true;
  }

  /**
   * 开始下一波
   */
  nextWave() {
    if (this.currentWave >= this.totalWaves) {
      this.victory();
      return false;
    }

    this.currentWave++;

    // 检查是否是BOSS波
    const waveConfig = this.currentLevel.wavesConfig
      ? this.currentLevel.wavesConfig[this.currentWave - 1]
      : null;
    if (waveConfig && waveConfig.isBoss) {
      this.isBossWave = true;
      this.bossSpawned = false;
    } else {
      this.isBossWave = false;
    }

    return true;
  }

  /**
   * 检查下一波是否是BOSS波
   */
  isNextWaveBoss() {
    if (!this.currentLevel || !this.currentLevel.wavesConfig) {
      // 无尽模式每5波有BOSS
      return (this.currentWave + 1) % ENDLESS_CONFIG.bossInterval === 0;
    }
    const nextWaveConfig = this.currentLevel.wavesConfig[this.currentWave];
    return nextWaveConfig && nextWaveConfig.isBoss;
  }

  /**
   * 获取当前波次配置
   */
  getCurrentWaveConfig() {
    if (!this.currentLevel) return null;

    return this.currentLevel.wavesConfig[this.currentWave - 1];
  }

  /**
   * 检查胜利条件
   */
  checkWinCondition() {
    return this.currentWave >= this.totalWaves &&
           this.game.battleManager.enemies.length === 0;
  }

  /**
   * 检查失败条件
   */
  checkLoseCondition() {
    return this.lives <= 0;
  }

  /**
   * 胜利
   */
  victory() {
    this.gameState = 'victory';
  }

  /**
   * 失败
   */
  defeat() {
    this.gameState = 'defeat';
  }

  /**
   * 失去生命
   */
  loseLife(amount = 1) {
    this.lives -= amount;
    if (this.lives <= 0) {
      this.defeat();
    }
  }

  /**
   * 添加金币
   */
  addGold(amount) {
    this.gold += amount;
  }

  /**
   * 消费金币
   */
  spendGold(amount) {
    if (this.gold >= amount) {
      this.gold -= amount;
      return true;
    }
    return false;
  }

  /**
   * 获取星级评价
   */
  getStars() {
    if (this.gameState !== 'victory') return 0;

    if (this.lives === this.maxLives) return 3;
    if (this.lives >= this.maxLives / 2) return 2;
    return 1;
  }

  /**
   * 获取关卡列表
   */
  getLevelList() {
    return LEVELS.map(level => ({
      id: level.id,
      name: level.name,
      waves: level.waves,
      description: level.description
    }));
  }

  /**
   * 获取结算奖励
   */
  getRewards() {
    const baseGold = 50 * this.currentWave;
    const stars = this.getStars();
    const bonusMultiplier = 1 + (stars - 1) * 0.5;

    return {
      gold: Math.floor(baseGold * bonusMultiplier),
      exp: this.currentWave * 10,
      stars: stars
    };
  }

  /**
   * 暂停游戏
   */
  pause() {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
    }
  }

  /**
   * 继续游戏
   */
  resume() {
    if (this.gameState === 'paused') {
      this.gameState = 'playing';
    }
  }

  /**
   * 无尽模式
   */
  startEndlessMode() {
    this.currentLevel = {
      id: 0,
      name: '无尽模式',
      waves: Infinity,
      wavesConfig: [],
      startGold: 150
    };

    this.currentWave = 0;
    this.totalWaves = Infinity;
    this.lives = this.maxLives;
    this.gold = 150;
    this.gameState = 'playing';

    this.game.battleManager.reset();
  }

  /**
   * 获取无尽模式波次配置
   */
  getEndlessWaveConfig(waveNumber) {
    const baseCount = LEVEL_DIFFICULTY.baseEnemyCount;
    const countMultiplier = Math.pow(ENDLESS_CONFIG.countMultiplierPer5Waves, Math.floor(waveNumber / 5));
    const enemyCount = Math.floor(baseCount * countMultiplier);

    const config = {
      enemies: []
    };

    // 每5波有BOSS
    if (waveNumber % ENDLESS_CONFIG.bossInterval === 0) {
      config.enemies.push({ type: 'boss', count: 1 });
      config.isBoss = true;
    }

    // 添加普通敌人
    const types = ['normal', 'fast', 'tank'];
    const fastThreshold = 3;
    const tankThreshold = 6;

    if (waveNumber >= tankThreshold) {
      config.enemies.push({ type: 'tank', count: Math.floor(enemyCount * 0.2) });
    }
    if (waveNumber >= fastThreshold) {
      config.enemies.push({ type: 'fast', count: Math.floor(enemyCount * 0.3) });
    }
    config.enemies.push({ type: 'normal', count: enemyCount - config.enemies.reduce((sum, e) => sum + e.count, 0) });

    return config;
  }
}