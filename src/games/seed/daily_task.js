/**
 * 种子养成游戏 - 每日任务系统
 * 每日刷新任务，完成获得奖励
 */

import {
  loadSeedAchievements,
  saveSeedAchievements,
} from './seed_storage.js';

// 任务类型定义
export const TaskTypes = {
  // 收获类任务
  HARVEST: {
    id: 'harvest',
    category: 'harvest',
    namePrefix: '收获',
    icon: '🌾',
  },
  // 等级类任务
  LEVEL: {
    id: 'level',
    category: 'level',
    namePrefix: '种植等级',
    icon: '⭐',
  },
  // 稀有度类任务
  RARITY: {
    id: 'rarity',
    category: 'rarity',
    namePrefix: '获得',
    icon: '💎',
  },
  // 天气类任务
  WEATHER: {
    id: 'weather',
    category: 'weather',
    namePrefix: '在',
    icon: '🌤️',
  },
  // 金币类任务
  COINS: {
    id: 'coins',
    category: 'coins',
    namePrefix: '获得金币',
    icon: '💰',
  },
  // 浇水类任务
  WATER: {
    id: 'water',
    category: 'water',
    namePrefix: '浇水',
    icon: '💧',
  },
  // 施肥类任务
  FERTILIZE: {
    id: 'fertilize',
    category: 'fertilize',
    namePrefix: '施肥',
    icon: '🌱',
  },
};

// 任务模板
const TASK_TEMPLATES = {
  harvest: [
    { target: 3, reward: 50, name: '收获3次植物' },
    { target: 5, reward: 80, name: '收获5次植物' },
    { target: 10, reward: 150, name: '收获10次植物' },
    { target: 20, reward: 300, name: '收获20次植物' },
  ],
  level: [
    { target: 3, reward: 60, name: '种植等级3以上的植物' },
    { target: 5, reward: 100, name: '种植等级5以上的植物' },
    { target: 10, reward: 200, name: '种植等级10以上的植物' },
  ],
  rarity: [
    { target: 1, rarity: '稀有', reward: 100, name: '获得稀有品质植物' },
    { target: 1, rarity: '史诗', reward: 200, name: '获得史诗品质植物' },
    { target: 1, rarity: '传说', reward: 500, name: '获得传说品质植物' },
  ],
  weather: [
    { target: 1, weather: 'rainy', reward: 50, name: '在雨天收获植物' },
    { target: 1, weather: 'rainbow', reward: 100, name: '在彩虹天收获植物' },
    { target: 1, weather: 'meteor', reward: 80, name: '在流星雨中收获植物' },
  ],
  coins: [
    { target: 500, reward: 30, name: '获得500金币' },
    { target: 1000, reward: 60, name: '获得1000金币' },
    { target: 2000, reward: 120, name: '获得2000金币' },
  ],
  water: [
    { target: 10, reward: 30, name: '浇水10次' },
    { target: 20, reward: 50, name: '浇水20次' },
    { target: 30, reward: 80, name: '浇水30次' },
  ],
  fertilize: [
    { target: 5, reward: 40, name: '施肥5次' },
    { target: 10, reward: 70, name: '施肥10次' },
    { target: 15, reward: 100, name: '施肥15次' },
  ],
};

// 奖励类型
export const RewardTypes = {
  COINS: 'coins',
  SPECIAL_SEED: 'special_seed',
  ITEM: 'item',
};

/**
 * 每日任务管理器
 */
export class DailyTaskManager {
  constructor() {
    // 任务列表
    this.tasks = [];

    // 今日进度
    this.progress = {};

    // 上次刷新时间
    this.lastRefreshTime = 0;

    // 已领取奖励的任务
    this.claimedTasks = [];

    // 初始化
    this.init();
  }

  /**
   * 初始化任务系统
   */
  init() {
    this.loadTasks();
    this.checkAndRefresh();
  }

  /**
   * 加载任务数据
   */
  loadTasks() {
    try {
      const data = wx.getStorageSync('seed_daily_tasks');
      if (data) {
        this.tasks = data.tasks || [];
        this.progress = data.progress || {};
        this.lastRefreshTime = data.lastRefreshTime || 0;
        this.claimedTasks = data.claimedTasks || [];
      }
    } catch (e) {
      console.error('加载每日任务失败:', e);
    }
  }

  /**
   * 保存任务数据
   */
  saveTasks() {
    try {
      wx.setStorageSync('seed_daily_tasks', {
        tasks: this.tasks,
        progress: this.progress,
        lastRefreshTime: this.lastRefreshTime,
        claimedTasks: this.claimedTasks,
      });
    } catch (e) {
      console.error('保存每日任务失败:', e);
    }
  }

  /**
   * 检查并刷新任务
   */
  checkAndRefresh() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    if (this.lastRefreshTime < today) {
      this.generateDailyTasks();
      this.lastRefreshTime = today;
      this.progress = {};
      this.claimedTasks = [];
      this.saveTasks();
    }
  }

  /**
   * 生成每日任务
   */
  generateDailyTasks() {
    this.tasks = [];

    // 收获任务（必选2个）
    const harvestTasks = this.selectRandomTasks(TASK_TEMPLATES.harvest, 2);
    harvestTasks.forEach((t, i) => {
      this.tasks.push(this.createTask('harvest', t, i));
    });

    // 等级任务（1个）
    const levelTask = this.selectRandomTasks(TASK_TEMPLATES.level, 1)[0];
    this.tasks.push(this.createTask('level', levelTask, 2));

    // 稀有度任务（1个）
    const rarityTask = this.selectRandomTasks(TASK_TEMPLATES.rarity, 1)[0];
    this.tasks.push(this.createTask('rarity', rarityTask, 3));

    // 随机选择其他任务类型
    const otherTypes = ['coins', 'water', 'fertilize', 'weather'];
    const selectedTypes = this.selectRandomTasks(otherTypes, 2);

    selectedTypes.forEach((type, i) => {
      const template = this.selectRandomTasks(TASK_TEMPLATES[type], 1)[0];
      this.tasks.push(this.createTask(type, template, 4 + i));
    });

    this.saveTasks();
  }

  /**
   * 随机选择任务
   */
  selectRandomTasks(arr, count) {
    const shuffled = [...arr].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  /**
   * 创建任务对象
   */
  createTask(type, template, index) {
    return {
      id: `daily_${type}_${index}`,
      type,
      name: template.name,
      target: template.target,
      current: 0,
      reward: template.reward,
      rarity: template.rarity,
      weather: template.weather,
      completed: false,
      claimed: false,
    };
  }

  /**
   * 更新任务进度
   * @param {string} type 任务类型
   * @param {number} value 增加值
   * @param {Object} extra 额外信息
   */
  updateProgress(type, value = 1, extra = {}) {
    this.checkAndRefresh();

    this.tasks.forEach(task => {
      if (task.type !== type || task.claimed) return;

      // 检查额外条件
      if (type === 'rarity' && extra.rarityName) {
        if (task.rarity === extra.rarityName) {
          task.current = Math.min(task.target, task.current + value);
        }
      } else if (type === 'weather' && extra.weatherId) {
        if (task.weather === extra.weatherId) {
          task.current = Math.min(task.target, task.current + value);
        }
      } else if (type === 'level' && extra.level) {
        if (extra.level >= task.target) {
          task.current = Math.min(task.target, task.current + value);
        }
      } else if (!task.rarity && !task.weather) {
        // 普通任务
        if (type === 'coins') {
          task.current = Math.min(task.target, task.current + value);
        } else {
          task.current = Math.min(task.target, task.current + value);
        }
      }

      // 检查是否完成
      if (task.current >= task.target) {
        task.completed = true;
      }
    });

    this.saveTasks();
  }

  /**
   * 领取任务奖励
   * @param {string} taskId 任务ID
   * @returns {Object|null} 奖励信息
   */
  claimReward(taskId) {
    const task = this.tasks.find(t => t.id === taskId);

    if (!task || !task.completed || task.claimed) {
      return null;
    }

    task.claimed = true;
    this.claimedTasks.push(taskId);
    this.saveTasks();

    return {
      type: RewardTypes.COINS,
      amount: task.reward,
    };
  }

  /**
   * 一键领取所有奖励
   */
  claimAllRewards() {
    const rewards = [];

    this.tasks.forEach(task => {
      if (task.completed && !task.claimed) {
        task.claimed = true;
        this.claimedTasks.push(task.id);
        rewards.push({
          taskId: task.id,
          type: RewardTypes.COINS,
          amount: task.reward,
        });
      }
    });

    this.saveTasks();
    return rewards;
  }

  /**
   * 获取任务状态
   */
  getTaskStatus() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const claimed = this.tasks.filter(t => t.claimed).length;
    const hasUnclaimed = this.tasks.some(t => t.completed && !t.claimed);

    return {
      total,
      completed,
      claimed,
      hasUnclaimed,
      progress: total > 0 ? completed / total : 0,
    };
  }

  /**
   * 获取剩余刷新时间
   */
  getRemainingTime() {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return tomorrow.getTime() - now.getTime();
  }

  /**
   * 格式化剩余时间
   */
  formatRemainingTime() {
    const ms = this.getRemainingTime();
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}小时${minutes}分钟`;
  }
}

/**
 * 每日任务渲染器
 */
export class DailyTaskRenderer {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;

    this.headerHeight = 80;
    this.itemHeight = 100;
    this.padding = 15;

    this.buttons = [];
    this.time = 0;
  }

  /**
   * 绘制任务界面
   */
  draw(manager) {
    const ctx = this.ctx;

    // 背景
    this.drawBackground();

    // 标题区域
    this.drawHeader(manager);

    // 任务列表
    this.drawTaskList(manager);

    // 一键领取按钮
    this.drawClaimAllButton(manager);
  }

  /**
   * 绘制背景
   */
  drawBackground() {
    const ctx = this.ctx;

    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#FFF8E1');
    gradient.addColorStop(0.5, '#FFFFFF');
    gradient.addColorStop(1, '#FFF8E1');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * 绘制标题区域
   */
  drawHeader(manager) {
    const ctx = this.ctx;

    // 标题
    ctx.fillStyle = '#F57C00';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('每日任务', this.width / 2, 35);

    // 刷新时间
    ctx.fillStyle = '#888';
    ctx.font = '12px Arial';
    ctx.fillText(`${manager.formatRemainingTime()}后刷新`, this.width / 2, 55);

    // 进度条
    const status = manager.getTaskStatus();
    const barWidth = this.width - 60;
    const barX = 30;
    const barY = 65;

    ctx.fillStyle = '#E0E0E0';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth * status.progress, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${status.completed}/${status.total}`, barX + barWidth + 25, barY + 7);

    // 返回按钮
    ctx.fillStyle = '#F57C00';
    ctx.beginPath();
    ctx.roundRect(15, 10, 60, 35, 8);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('返回', 45, 33);

    ctx.textAlign = 'left';
  }

  /**
   * 绘制任务列表
   */
  drawTaskList(manager) {
    const ctx = this.ctx;
    const startY = this.headerHeight + 10;
    const listHeight = this.height - startY - 70;

    this.buttons = [];

    manager.tasks.forEach((task, index) => {
      const y = startY + index * this.itemHeight;

      if (y > startY - this.itemHeight && y < startY + listHeight) {
        this.drawTaskItem(task, y, index);
      }
    });
  }

  /**
   * 绘制单个任务项
   */
  drawTaskItem(task, y, index) {
    const ctx = this.ctx;
    const x = this.padding;
    const width = this.width - this.padding * 2;
    const taskType = TaskTypes[task.type.toUpperCase()] || TaskTypes.HARVEST;

    // 背景
    if (task.claimed) {
      ctx.fillStyle = 'rgba(200,200,200,0.5)';
    } else if (task.completed) {
      ctx.fillStyle = 'rgba(76,175,80,0.2)';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
    }
    ctx.beginPath();
    ctx.roundRect(x, y, width, this.itemHeight - 8, 12);
    ctx.fill();

    // 图标
    ctx.font = '28px Arial';
    ctx.fillText(taskType.icon, x + 15, y + 40);

    // 任务名称
    ctx.fillStyle = task.claimed ? '#999' : '#333';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(task.name, x + 55, y + 30);

    // 进度
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial';
    ctx.fillText(`${task.current}/${task.target}`, x + 55, y + 55);

    // 进度条
    const progressWidth = width - 160;
    ctx.fillStyle = '#E0E0E0';
    ctx.beginPath();
    ctx.roundRect(x + 55, y + 65, progressWidth, 6, 3);
    ctx.fill();

    if (!task.claimed) {
      const progress = Math.min(1, task.current / task.target);
      ctx.fillStyle = task.completed ? '#4CAF50' : '#FF9800';
      ctx.beginPath();
      ctx.roundRect(x + 55, y + 65, progressWidth * progress, 6, 3);
      ctx.fill();
    }

    // 奖励/领取按钮
    const btnX = x + width - 80;
    const btnY = y + 25;
    const btnWidth = 70;
    const btnHeight = 40;

    if (task.claimed) {
      ctx.fillStyle = '#CCC';
      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
      ctx.fill();
      ctx.fillStyle = '#666';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('已领取', btnX + btnWidth / 2, btnY + 26);
    } else if (task.completed) {
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`+${task.reward}`, btnX + btnWidth / 2, btnY + 26);

      this.buttons.push({
        id: `claim_${task.id}`,
        x: btnX,
        y: btnY,
        width: btnWidth,
        height: btnHeight,
      });
    } else {
      ctx.fillStyle = '#FFF';
      ctx.strokeStyle = '#FF9800';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF9800';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${task.reward}币`, btnX + btnWidth / 2, btnY + 26);
    }

    ctx.textAlign = 'left';
  }

  /**
   * 绘制一键领取按钮
   */
  drawClaimAllButton(manager) {
    const ctx = this.ctx;
    const status = manager.getTaskStatus();

    if (!status.hasUnclaimed) return;

    const btnX = this.padding;
    const btnY = this.height - 60;
    const btnWidth = this.width - this.padding * 2;
    const btnHeight = 45;

    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 10);
    ctx.fill();

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('一键领取全部奖励', this.width / 2, btnY + 30);

    ctx.textAlign = 'left';

    this.buttons.push({
      id: 'claim_all',
      x: btnX,
      y: btnY,
      width: btnWidth,
      height: btnHeight,
    });
  }

  /**
   * 处理触摸
   */
  handleTouch(tx, ty) {
    // 返回按钮
    if (tx >= 15 && tx <= 75 && ty >= 10 && ty <= 45) {
      return 'back';
    }

    // 任务领取按钮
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
  }
}

export default DailyTaskManager;