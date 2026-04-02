/**
 * 战斗管理器
 * 管理战斗逻辑、猫咪、敌人、投射物
 */

import { Cat } from '../core/Cat';
import { Enemy } from '../core/Enemy';
import { Projectile } from '../core/Projectile';
import { Effect } from '../core/Effect';

export class BattleManager {
  constructor(game) {
    this.game = game;

    // 实体列表
    this.cats = [];
    this.enemies = [];
    this.projectiles = [];
    this.effects = [];

    // 根据屏幕尺寸设置战斗区域 - 调整顶部留出空间给 GameCenter 返回按钮
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.battleArea = {
      x: 30,
      y: 100, // 留出更多空间
      width: windowWidth - 60,
      height: windowHeight - 180
    };

    // 格子系统 - 动态计算格子大小
    this.grid = {
      rows: 3,
      cols: 5,
      cellWidth: 60,
      cellHeight: 80,
      cells: []
    };

    // 根据战斗区域调整格子
    this.grid.cellWidth = Math.floor(this.battleArea.width / this.grid.cols);
    this.grid.cellHeight = Math.floor(this.battleArea.height / this.grid.rows);

    this.initGrid();

    // 统计数据
    this.stats = {
      enemiesKilled: 0,
      mergeCount: 0,
      damageDealt: 0,
      damageTaken: 0
    };
  }

  /**
   * 初始化格子
   */
  initGrid() {
    this.grid.cells = [];
    for (let row = 0; row < this.grid.rows; row++) {
      this.grid.cells[row] = [];
      for (let col = 0; col < this.grid.cols; col++) {
        this.grid.cells[row][col] = {
          row,
          col,
          cat: null,
          x: this.battleArea.x + col * this.grid.cellWidth + this.grid.cellWidth / 2,
          y: this.battleArea.y + row * this.grid.cellHeight + this.grid.cellHeight / 2
        };
      }
    }
  }

  /**
   * 添加猫咪
   */
  addCat(catClass, level = 1) {
    // 找空格子
    const emptyCell = this.findEmptyCell();
    if (!emptyCell) return null;

    const cell = this.grid.cells[emptyCell.row][emptyCell.col];
    const cat = new Cat({
      catClass,
      level,
      x: cell.x,
      y: cell.y,
      gridRow: emptyCell.row,
      gridCol: emptyCell.col
    });

    cell.cat = cat;
    this.cats.push(cat);

    return cat;
  }

  /**
   * 添加猫咪到指定位置
   */
  addCatAt(catClass, level, row, col) {
    if (row < 0 || row >= this.grid.rows || col < 0 || col >= this.grid.cols) return null;

    const cell = this.grid.cells[row][col];
    if (cell.cat) return null;

    const cat = new Cat({
      catClass,
      level,
      x: cell.x,
      y: cell.y,
      gridRow: row,
      gridCol: col
    });

    cell.cat = cat;
    this.cats.push(cat);

    return cat;
  }

  /**
   * 移除猫咪
   */
  removeCat(cat) {
    const index = this.cats.indexOf(cat);
    if (index >= 0) {
      this.cats.splice(index, 1);

      // 清除格子引用
      if (cat.gridRow >= 0 && cat.gridCol >= 0) {
        this.grid.cells[cat.gridRow][cat.gridCol].cat = null;
      }
    }
  }

  /**
   * 移动猫咪
   */
  moveCat(cat, newRow, newCol) {
    if (newRow < 0 || newRow >= this.grid.rows || newCol < 0 || newCol >= this.grid.cols) return false;

    const targetCell = this.grid.cells[newRow][newCol];
    if (targetCell.cat) return false;

    // 清除旧格子
    if (cat.gridRow >= 0 && cat.gridCol >= 0) {
      this.grid.cells[cat.gridRow][cat.gridCol].cat = null;
    }

    // 设置新位置
    cat.gridRow = newRow;
    cat.gridCol = newCol;
    cat.x = targetCell.x;
    cat.y = targetCell.y;
    targetCell.cat = cat;

    return true;
  }

  /**
   * 找空格子
   */
  findEmptyCell() {
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (!this.grid.cells[row][col].cat) {
          return { row, col };
        }
      }
    }
    return null;
  }

  /**
   * 生成敌人
   */
  spawnEnemy(type, level = 1) {
    const enemy = new Enemy({
      type,
      level,
      x: this.battleArea.x + this.battleArea.width + 50,
      y: this.battleArea.y + Math.random() * this.battleArea.height + 50,
      targetX: this.battleArea.x - 50,
      targetY: this.battleArea.y + this.battleArea.height / 2
    });

    this.enemies.push(enemy);
    return enemy;
  }

  /**
   * 更新战斗
   */
  update(deltaTime, currentTime) {
    // 更新猫咪
    this.cats.forEach(cat => {
      cat.update(deltaTime);

      // 自动攻击
      this.processCatAttack(cat, currentTime);
    });

    // 更新敌人
    this.enemies = this.enemies.filter(enemy => {
      enemy.update(deltaTime);

      // 检查是否到达终点
      if (enemy.hasReachedEnd(this.battleArea.x - 50)) {
        this.game.loseLife(enemy.damage);
        return false;
      }

      return enemy.isAlive;
    });

    // 更新投射物
    this.projectiles = this.projectiles.filter(proj => {
      proj.update(deltaTime);

      // 检查碰撞
      this.enemies.forEach(enemy => {
        if (proj.checkCollision(enemy)) {
          proj.hit();
          this.stats.damageDealt += proj.damage;

          // 添加命中特效
          this.addEffect('hit', enemy.x, enemy.y, 200);
        }
      });

      return proj.isAlive;
    });

    // 更新特效
    this.effects = this.effects.filter(effect => {
      effect.update(deltaTime);
      return !effect.isFinished;
    });

    // 检查敌人死亡
    this.checkEnemyDeath();
  }

  /**
   * 处理猫咪攻击
   */
  processCatAttack(cat, currentTime) {
    // 找最近的敌人
    const target = this.findNearestEnemy(cat);
    if (!target) return;

    // 尝试攻击
    const attackData = cat.tryAttack(target, currentTime);
    if (attackData) {
      // 创建投射物
      const proj = new Projectile({
        x: cat.x,
        y: cat.y - 10,
        target: target,
        damage: cat.attack,
        speed: 400,
        type: cat.catClass === 'archer' ? 'arrow' : cat.catClass === 'mage' ? 'magic' : cat.catClass === 'support' ? 'heal' : 'normal'
      });

      this.projectiles.push(proj);
    }
  }

  /**
   * 找最近的敌人
   */
  findNearestEnemy(cat) {
    let nearest = null;
    let minDistance = cat.range;

    this.enemies.forEach(enemy => {
      if (!enemy.isAlive) return;

      const distance = cat.getDistanceTo(enemy);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = enemy;
      }
    });

    return nearest;
  }

  /**
   * 检查敌人死亡
   */
  checkEnemyDeath() {
    this.enemies.forEach(enemy => {
      if (!enemy.isAlive && enemy.hp <= 0) {
        // 添加死亡特效
        this.addEffect('death', enemy.x, enemy.y, 500);

        // 给奖励
        this.game.addGold(enemy.reward);

        // 更新统计
        this.stats.enemiesKilled++;
      }
    });
  }

  /**
   * 添加特效
   */
  addEffect(type, x, y, duration = 300) {
    const effect = new Effect({
      type,
      x,
      y,
      duration,
      color: type === 'death' ? '#FF5722' : type === 'merge' ? '#FFD700' : '#FFF'
    });

    this.effects.push(effect);
    return effect;
  }

  /**
   * 合成猫咪
   */
  mergeCats(cat1, cat2) {
    if (!this.canMerge(cat1, cat2)) return null;

    // 创建新猫咪
    const newLevel = cat1.level + 1;
    const newRow = cat1.gridRow;
    const newCol = cat1.gridCol;

    // 移除旧猫咪
    this.removeCat(cat1);
    this.removeCat(cat2);

    // 添加新猫咪
    const newCat = this.addCatAt(cat1.catClass, newLevel, newRow, newCol);

    // 添加合成特效
    this.addEffect('merge', newCat.x, newCat.y, 600);

    // 更新统计
    this.stats.mergeCount++;

    return newCat;
  }

  /**
   * 检查是否可以合成
   */
  canMerge(cat1, cat2) {
    return cat1 && cat2 &&
           cat1.catClass === cat2.catClass &&
           cat1.level === cat2.level &&
           cat1.level < 10;
  }

  /**
 * 使用技能
   */
  useSkill(cat) {
    const skillData = cat.useSkill();
    if (!skillData) return null;

    // 根据职业执行不同效果
    switch (cat.catClass) {
      case 'warrior':
        // 冲锋斩击 - 对范围内敌人造成伤害
        this.enemies.forEach(enemy => {
          if (enemy.isAlive && cat.getDistanceTo(enemy) < cat.range * 1.5) {
            enemy.takeDamage(cat.attack * 2);
          }
        });
        this.addEffect('skill', cat.x, cat.y, 400);
        break;

      case 'mage':
        // 魔法风暴 - 对所有范围内敌人造成伤害
        this.enemies.forEach(enemy => {
          if (enemy.isAlive && cat.getDistanceTo(enemy) < cat.range) {
            enemy.takeDamage(cat.attack * 1.5);
            enemy.applyEffect({ type: 'burn', duration: 3000, damagePerTick: 5, tickInterval: 500 });
          }
        });
        this.addEffect('skill', cat.x, cat.y, 500);
        break;

      case 'support':
        // 治愈光环 - 治疗范围内所有猫咪
        this.cats.forEach(c => {
          if (c.isAlive && cat.getDistanceTo(c) < cat.range) {
            c.heal(c.maxHp * 0.15);
            this.addEffect('heal', c.x, c.y, 600);
          }
        });
        break;

      case 'archer':
        // 穿透箭矢 - 对直线上所有敌人造成伤害
        this.enemies.forEach(enemy => {
          if (enemy.isAlive) {
            enemy.takeDamage(cat.attack * 1.5);
          }
        });
        this.addEffect('skill', cat.x, cat.y, 400);
        break;
    }

    return skillData;
  }

  /**
   * 绘制战斗场景
   */
  draw(ctx) {
    // 绘制战斗区域背景
    ctx.fillStyle = 'rgba(30, 30, 60, 0.3)';
    ctx.fillRect(
      this.battleArea.x,
      this.battleArea.y,
      this.battleArea.width,
      this.battleArea.height
    );

    // 绘制格子
    this.drawGrid(ctx);

    // 绘制敌人路径指示
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(this.battleArea.x + this.battleArea.width, this.battleArea.y + this.battleArea.height / 2);
    ctx.lineTo(this.battleArea.x, this.battleArea.y + this.battleArea.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 绘制终点标记
    ctx.fillStyle = 'rgba(231, 76, 60, 0.5)';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🚫', this.battleArea.x - 10, this.battleArea.y + this.battleArea.height / 2);

    // 绘制敌人
    this.enemies.forEach(enemy => enemy.draw(ctx));

    // 绘制投射物
    this.projectiles.forEach(proj => proj.draw(ctx));

    // 绘制猫咪
    this.cats.forEach(cat => cat.draw(ctx));

    // 绘制特效
    this.effects.forEach(effect => effect.draw(ctx));
  }

  /**
   * 绘制格子
   */
  drawGrid(ctx) {
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        const cell = this.grid.cells[row][col];
        const x = cell.x - this.grid.cellWidth / 2;
        const y = cell.y - this.grid.cellHeight / 2;

        // 格子背景
        ctx.fillStyle = cell.cat ? 'rgba(100, 200, 100, 0.1)' : 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(x + 2, y + 2, this.grid.cellWidth - 4, this.grid.cellHeight - 4);

        // 格子边框
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.strokeRect(x, y, this.grid.cellWidth, this.grid.cellHeight);
      }
    }
  }

  /**
   * 重置战斗
   */
  reset() {
    this.cats = [];
    this.enemies = [];
    this.projectiles = [];
    this.effects = [];
    this.initGrid();
    this.stats = {
      enemiesKilled: 0,
      mergeCount: 0,
      damageDealt: 0,
      damageTaken: 0
    };
  }

  /**
   * 获取战斗统计
   */
  getStats() {
    return { ...this.stats };
  }
}