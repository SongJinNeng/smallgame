/**
 * 种子养成游戏 - 排行榜系统
 * 支持云端排行榜、好友排行、多种排名类型
 */

import {
  loadSeedCollection,
  loadSeedAchievements,
} from './seed_storage.js';

// 排行榜类型
export const LeaderboardTypes = {
  HIGHEST_LEVEL: {
    id: 'highest_level',
    name: '最高等级',
    description: '种出的最高等级植物',
    icon: '🏆',
  },
  COLLECTION: {
    id: 'collection',
    name: '收藏数量',
    description: '收集的植物种类数',
    icon: '📚',
  },
  TOTAL_HARVESTS: {
    id: 'total_harvests',
    name: '收获次数',
    description: '总收获次数',
    icon: '🌾',
  },
  TOTAL_COINS: {
    id: 'total_coins',
    name: '累计金币',
    description: '累计获得的金币',
    icon: '💰',
  },
};

// 排行榜时间范围
export const TimeRanges = {
  ALL_TIME: { id: 'all_time', name: '总榜' },
  WEEKLY: { id: 'weekly', name: '周榜' },
  DAILY: { id: 'daily', name: '日榜' },
};

// 云函数名称
const CLOUD_FUNCTIONS = {
  GET_LEADERBOARD: 'getSeedGameLeaderboard',
  UPLOAD_SCORE: 'uploadSeedGameScore',
  GET_FRIEND_RANK: 'getSeedGameFriendRank',
};

/**
 * 排行榜管理器类
 */
export class LeaderboardManager {
  constructor() {
    // 当前选择
    this.currentType = LeaderboardTypes.HIGHEST_LEVEL.id;
    this.currentTimeRange = TimeRanges.ALL_TIME.id;

    // 数据
    this.rankList = [];
    this.myRank = null;
    this.friendRank = [];

    // UI状态
    this.isLoading = false;
    this.lastUpdateTime = 0;
    this.cacheExpiry = 60000; // 1分钟缓存

    // 玩家信息
    this.playerInfo = null;
  }

  /**
   * 初始化
   */
  async init() {
    await this.loadPlayerInfo();
    await this.refreshLeaderboard();
  }

  /**
   * 加载玩家信息
   */
  async loadPlayerInfo() {
    const collection = loadSeedCollection();
    const achievements = loadSeedAchievements();

    this.playerInfo = {
      openId: await this.getOpenId(),
      nickName: await this.getNickName(),
      avatarUrl: await this.getAvatarUrl(),

      // 分数数据
      highestLevel: collection.highestLevelGrown || 0,
      collectionCount: collection.collectedPlants.length || 0,
      totalHarvests: achievements.totalHarvests || 0,
      totalCoins: achievements.totalCoins || 0,
    };
  }

  /**
   * 获取OpenId
   */
  async getOpenId() {
    return new Promise((resolve) => {
      wx.cloud.callFunction({
        name: 'getOpenId',
        success: (res) => {
          resolve(res.result.openId);
        },
        fail: () => {
          resolve('unknown');
        }
      });
    });
  }

  /**
   * 获取昵称
   */
  async getNickName() {
    return new Promise((resolve) => {
      wx.getUserInfo({
        success: (res) => {
          resolve(res.userInfo.nickName);
        },
        fail: () => {
          resolve('神秘园丁');
        }
      });
    });
  }

  /**
   * 获取头像
   */
  async getAvatarUrl() {
    return new Promise((resolve) => {
      wx.getUserInfo({
        success: (res) => {
          resolve(res.userInfo.avatarUrl);
        },
        fail: () => {
          resolve('');
        }
      });
    });
  }

  /**
   * 上传分数到云端
   */
  async uploadScore() {
    if (!this.playerInfo) {
      await this.loadPlayerInfo();
    }

    try {
      const result = await wx.cloud.callFunction({
        name: CLOUD_FUNCTIONS.UPLOAD_SCORE,
        data: {
          type: this.currentType,
          score: this.getScoreByType(this.currentType),
          playerInfo: {
            nickName: this.playerInfo.nickName,
            avatarUrl: this.playerInfo.avatarUrl,
          },
        },
      });

      console.log('上传分数成功:', result);
      return true;
    } catch (e) {
      console.error('上传分数失败:', e);
      return false;
    }
  }

  /**
   * 根据类型获取分数
   */
  getScoreByType(typeId) {
    if (!this.playerInfo) return 0;

    switch (typeId) {
      case LeaderboardTypes.HIGHEST_LEVEL.id:
        return this.playerInfo.highestLevel;
      case LeaderboardTypes.COLLECTION.id:
        return this.playerInfo.collectionCount;
      case LeaderboardTypes.TOTAL_HARVESTS.id:
        return this.playerInfo.totalHarvests;
      case LeaderboardTypes.TOTAL_COINS.id:
        return this.playerInfo.totalCoins;
      default:
        return 0;
    }
  }

  /**
   * 刷新排行榜
   */
  async refreshLeaderboard() {
    // 检查缓存
    const now = Date.now();
    if (now - this.lastUpdateTime < this.cacheExpiry && this.rankList.length > 0) {
      return;
    }

    this.isLoading = true;

    try {
      // 获取排行榜数据
      const result = await wx.cloud.callFunction({
        name: CLOUD_FUNCTIONS.GET_LEADERBOARD,
        data: {
          type: this.currentType,
          timeRange: this.currentTimeRange,
          limit: 50,
        },
      });

      if (result.result) {
        this.rankList = result.result.list || [];
        this.myRank = result.result.myRank || null;
        this.lastUpdateTime = now;
      }
    } catch (e) {
      console.error('获取排行榜失败:', e);

      // 使用本地模拟数据
      this.generateMockData();
    }

    this.isLoading = false;
  }

  /**
   * 获取好友排行
   */
  async getFriendRank() {
    try {
      const result = await wx.cloud.callFunction({
        name: CLOUD_FUNCTIONS.GET_FRIEND_RANK,
        data: {
          type: this.currentType,
        },
      });

      if (result.result) {
        this.friendRank = result.result.list || [];
      }
    } catch (e) {
      console.error('获取好友排行失败:', e);
    }
  }

  /**
   * 设置排行榜类型
   */
  setType(typeId) {
    this.currentType = typeId;
    this.rankList = [];
    this.lastUpdateTime = 0;
  }

  /**
   * 设置时间范围
   */
  setTimeRange(timeRangeId) {
    this.currentTimeRange = timeRangeId;
    this.rankList = [];
    this.lastUpdateTime = 0;
  }

  /**
   * 生成本地模拟数据（离线模式）
   */
  generateMockData() {
    const mockPlayers = [
      { nickName: '花园大师', avatarUrl: '' },
      { nickName: '植物猎人', avatarUrl: '' },
      { nickName: '绿化先锋', avatarUrl: '' },
      { nickName: '园艺达人', avatarUrl: '' },
      { nickName: '种花小能手', avatarUrl: '' },
      { nickName: '绿手指', avatarUrl: '' },
      { nickName: '花仙子', avatarUrl: '' },
      { nickName: '植物收藏家', avatarUrl: '' },
      { nickName: '花园守护者', avatarUrl: '' },
      { nickName: '种子专家', avatarUrl: '' },
    ];

    this.rankList = mockPlayers.map((player, index) => ({
      rank: index + 1,
      nickName: player.nickName,
      avatarUrl: player.avatarUrl,
      score: this.generateMockScore(index),
      isSelf: false,
    }));

    // 添加玩家自己
    const myScore = this.getScoreByType(this.currentType);
    const myRankIndex = this.findRankIndex(myScore);
    this.myRank = {
      rank: myRankIndex + 1,
      nickName: this.playerInfo?.nickName || '我',
      avatarUrl: this.playerInfo?.avatarUrl || '',
      score: myScore,
      isSelf: true,
    };
  }

  /**
   * 生成模拟分数
   */
  generateMockScore(index) {
    const baseScore = this.getBaseScoreByType();
    return Math.floor(baseScore * (1 - index * 0.1) * (0.8 + Math.random() * 0.4));
  }

  /**
   * 获取基础分数
   */
  getBaseScoreByType() {
    switch (this.currentType) {
      case LeaderboardTypes.HIGHEST_LEVEL.id:
        return 50;
      case LeaderboardTypes.COLLECTION.id:
        return 100;
      case LeaderboardTypes.TOTAL_HARVESTS.id:
        return 500;
      case LeaderboardTypes.TOTAL_COINS.id:
        return 50000;
      default:
        return 100;
    }
  }

  /**
   * 查找排名位置
   */
  findRankIndex(score) {
    for (let i = 0; i < this.rankList.length; i++) {
      if (score >= this.rankList[i].score) {
        return i;
      }
    }
    return this.rankList.length;
  }

  /**
   * 获取排名样式
   */
  getRankStyle(rank) {
    if (rank === 1) {
      return { color: '#FFD700', bgColor: '#FFF8DC', icon: '🥇' };
    } else if (rank === 2) {
      return { color: '#C0C0C0', bgColor: '#F5F5F5', icon: '🥈' };
    } else if (rank === 3) {
      return { color: '#CD7F32', bgColor: '#FAEBD7', icon: '🥉' };
    }
    return { color: '#666666', bgColor: '#FFFFFF', icon: '' };
  }
}

/**
 * 排行榜渲染器
 */
export class LeaderboardRenderer {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;

    // UI配置
    this.headerHeight = 100;
    this.typeBarHeight = 45;
    this.itemHeight = 70;
    this.padding = 15;

    // 按钮
    this.typeButtons = [];
    this.timeButtons = [];

    this.time = 0;
  }

  /**
   * 绘制排行榜
   */
  draw(manager) {
    const ctx = this.ctx;

    // 背景
    this.drawBackground();

    // 标题
    this.drawHeader(manager);

    // 类型选择栏
    this.drawTypeBar(manager);

    // 排行榜列表
    this.drawRankList(manager);

    // 我的排名
    this.drawMyRank(manager);

    // 加载状态
    if (manager.isLoading) {
      this.drawLoading();
    }
  }

  /**
   * 绘制背景
   */
  drawBackground() {
    const ctx = this.ctx;

    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#1A237E');
    gradient.addColorStop(0.3, '#3949AB');
    gradient.addColorStop(1, '#1A237E');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // 星星装饰
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 30; i++) {
      const x = (i * 47 + this.time * 0.01) % this.width;
      const y = (i * 31) % (this.height * 0.4);
      const size = 1 + (i % 3);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * 绘制标题
   */
  drawHeader(manager) {
    const ctx = this.ctx;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('排行榜', this.width / 2, 45);

    // 返回按钮
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.roundRect(15, 15, 60, 35, 8);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.fillText('返回', 45, 38);

    // 时间范围选择
    const timeRanges = Object.values(TimeRanges);
    const startX = this.width - 120;

    this.timeButtons = [];
    timeRanges.forEach((tr, index) => {
      const x = startX + index * 35;
      const isActive = manager.currentTimeRange === tr.id;

      ctx.fillStyle = isActive ? '#FFD700' : 'rgba(255,255,255,0.5)';
      ctx.font = '12px Arial';
      ctx.fillText(tr.name, x + 15, 70);

      this.timeButtons.push({
        id: tr.id,
        x,
        y: 55,
        width: 35,
        height: 20,
      });
    });

    ctx.textAlign = 'left';
  }

  /**
   * 绘制类型选择栏
   */
  drawTypeBar(manager) {
    const ctx = this.ctx;
    const y = this.headerHeight;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(10, y, this.width - 20, this.typeBarHeight, 10);
    ctx.fill();

    // 类型按钮
    this.typeButtons = [];
    const types = Object.values(LeaderboardTypes);
    const buttonWidth = (this.width - 40) / types.length;

    types.forEach((type, index) => {
      const x = 15 + index * buttonWidth;
      const isActive = manager.currentType === type.id;

      if (isActive) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.roundRect(x, y + 5, buttonWidth - 5, this.typeBarHeight - 10, 8);
        ctx.fill();
      }

      ctx.fillStyle = isActive ? '#FFD700' : '#FFFFFF';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(type.icon, x + buttonWidth / 2 - 12, y + 28);
      ctx.fillText(type.name, x + buttonWidth / 2 + 5, y + 28);

      this.typeButtons.push({
        id: type.id,
        x,
        y: y + 5,
        width: buttonWidth - 5,
        height: this.typeBarHeight - 10,
      });
    });

    ctx.textAlign = 'left';
  }

  /**
   * 绘制排行榜列表
   */
  drawRankList(manager) {
    const ctx = this.ctx;
    const startY = this.headerHeight + this.typeBarHeight + 10;
    const listHeight = this.height - startY - 100;

    // 裁剪区域
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, startY, this.width, listHeight);
    ctx.clip();

    // 列表项
    manager.rankList.forEach((item, index) => {
      const y = startY + index * this.itemHeight;
      if (y > startY - this.itemHeight && y < startY + listHeight) {
        this.drawRankItem(item, y);
      }
    });

    ctx.restore();
  }

  /**
   * 绘制单个排名项
   */
  drawRankItem(item, y) {
    const ctx = this.ctx;
    const x = this.padding;
    const width = this.width - this.padding * 2;
    const rankStyle = this.manager?.getRankStyle?.(item.rank) || { color: '#666', bgColor: 'rgba(255,255,255,0.1)', icon: '' };

    // 背景
    ctx.fillStyle = item.isSelf ? 'rgba(76,175,80,0.3)' : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, this.itemHeight - 5, 10);
    ctx.fill();

    // 排名
    if (item.rank <= 3) {
      ctx.font = '24px Arial';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(rankStyle.icon || item.rank, x + 15, y + 35);
    } else {
      ctx.font = 'bold 18px Arial';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(item.rank.toString(), x + 25, y + 35);
    }

    // 头像
    if (item.avatarUrl) {
      // 实际项目中需要加载图片
      ctx.fillStyle = '#666';
      ctx.beginPath();
      ctx.arc(x + 70, y + 30, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#888';
      ctx.beginPath();
      ctx.arc(x + 70, y + 30, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#AAA';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(item.nickName[0] || '?', x + 70, y + 35);
    }

    // 昵称
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(item.nickName, x + 100, y + 28);

    // 分数
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(item.score.toString(), x + width - 10, y + 35);

    ctx.textAlign = 'left';
  }

  /**
   * 绘制我的排名
   */
  drawMyRank(manager) {
    if (!manager.myRank) return;

    const ctx = this.ctx;
    const y = this.height - 85;
    const x = this.padding;
    const width = this.width - this.padding * 2;

    // 背景
    ctx.fillStyle = 'rgba(76,175,80,0.5)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, 70, 10);
    ctx.fill();

    // 边框
    ctx.strokeStyle = '#4CAF50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, 70, 10);
    ctx.stroke();

    // 标签
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px Arial';
    ctx.fillText('我的排名', x + 15, y + 20);

    // 排名
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`#${manager.myRank.rank}`, x + 15, y + 50);

    // 分数
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(manager.myRank.score.toString(), x + width - 15, y + 45);

    ctx.textAlign = 'left';
  }

  /**
   * 绘制加载状态
   */
  drawLoading() {
    const ctx = this.ctx;
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('加载中...', centerX, centerY);
  }

  /**
   * 处理触摸
   */
  handleTouch(tx, ty, manager) {
    // 返回按钮
    if (tx >= 15 && tx <= 75 && ty >= 15 && ty <= 50) {
      return 'back';
    }

    // 时间范围按钮
    for (const btn of this.timeButtons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return `time_${btn.id}`;
      }
    }

    // 类型按钮
    for (const btn of this.typeButtons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return `type_${btn.id}`;
      }
    }

    return null;
  }

  /**
   * 更新
   */
  update(deltaTime) {
    this.time += deltaTime;
    this.typeButtons = [];
    this.timeButtons = [];
  }
}

export default LeaderboardManager;