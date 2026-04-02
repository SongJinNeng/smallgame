/**
 * 波次管理器
 */

import { Enemy } from '../core/Enemy';

export class WaveManager {
  constructor(game) {
    this.game = game;

    this.currentWave = 0;
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;
    this.spawnInterval = 800; // 敌人生成间隔(ms)

    this.waveInProgress = false;
    this.waveComplete = false;
  }

  /**
   * 开始波次
   */
  startWave(waveConfig, level) {
    this.currentWave++;
    this.waveInProgress = true;
    this.waveComplete = false;
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;

    // 根据配置生成敌人队列
    if (waveConfig && waveConfig.enemies) {
      waveConfig.enemies.forEach(config => {
        for (let i = 0; i < config.count; i++) {
          this.enemiesToSpawn.push({
            type: config.type,
            level: level
          });
        }
      });
    }

    // 打乱顺序
    this.shuffleArray(this.enemiesToSpawn);
  }

  /**
   * 更新波次
   */
  update(deltaTime) {
    if (!this.waveInProgress) return;

    // 检查是否还有敌人要生成
    if (this.enemiesToSpawn.length > 0) {
      this.spawnTimer += deltaTime;

      if (this.spawnTimer >= this.spawnInterval) {
        this.spawnTimer = 0;
        this.spawnNextEnemy();
      }
    } else {
      // 检查是否所有敌人都被消灭
      if (this.game.battleManager.enemies.length === 0) {
        this.waveComplete = true;
        this.waveInProgress = false;
      }
    }
  }

  /**
   * 生成下一个敌人
   */
  spawnNextEnemy() {
    if (this.enemiesToSpawn.length === 0) return null;

    const enemyConfig = this.enemiesToSpawn.shift();
    const enemy = this.game.battleManager.spawnEnemy(enemyConfig.type, enemyConfig.level);

    return enemy;
  }

  /**
   * 检查波次是否完成
   */
  isWaveComplete() {
    return this.waveComplete && !this.waveInProgress;
  }

  /**
   * 获取剩余敌人数
   */
  getRemainingEnemies() {
    return this.enemiesToSpawn.length + this.game.battleManager.enemies.length;
  }

  /**
   * 打乱数组
   */
  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * 重置
   */
  reset() {
    this.currentWave = 0;
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;
    this.waveInProgress = false;
    this.waveComplete = false;
  }
}