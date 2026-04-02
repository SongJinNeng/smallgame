/**
 * 种子养成游戏 - 广告系统
 * 接入微信激励视频广告，支持多种奖励类型
 */

// 广告单元ID（需要在微信后台配置）
const AD_UNIT_IDS = {
  // 激励视频广告
  rewardedVideo: 'adunit-xxxxxxxxxxxxxxxx', // 替换为实际广告单元ID

  // Banner广告（可选）
  banner: 'adunit-xxxxxxxxxxxxxxxx',
};

// 奖励类型配置
export const RewardTypes = {
  COINS: {
    id: 'coins',
    name: '金币奖励',
    description: '观看广告获得100金币',
    reward: 100,
    cooldown: 0, // 无冷却
  },
  REFRESH_SHOP: {
    id: 'refresh_shop',
    name: '免费刷新',
    description: '观看广告免费刷新商店',
    reward: 0,
    cooldown: 60000, // 1分钟冷却
  },
  PROTECT: {
    id: 'protect',
    name: '保护植物',
    description: '观看广告保护植物免受暴雨伤害',
    reward: 0,
    cooldown: 0,
  },
  DOUBLE_REWARD: {
    id: 'double_reward',
    name: '双倍奖励',
    description: '观看广告使下次收获双倍金币',
    reward: 0,
    cooldown: 120000, // 2分钟冷却
  },
  REVIVE: {
    id: 'revive',
    name: '复活植物',
    description: '观看广告恢复植物健康度',
    reward: 0,
    cooldown: 300000, // 5分钟冷却
  },
};

/**
 * 广告管理器类
 */
export class AdManager {
  constructor() {
    this.rewardedVideoAd = null;
    this.isAdLoaded = false;
    this.isAdShowing = false;

    // 当前奖励回调
    this.currentReward = null;
    this.currentRewardType = null;

    // 冷却时间记录
    this.cooldowns = {};

    // 广告观看次数（用于限制）
    this.dailyWatchCount = 0;
    this.lastWatchDate = null;

    // 初始化
    this.init();
  }

  /**
   * 初始化广告
   */
  init() {
    try {
      // 创建激励视频广告实例
      if (wx.createRewardedVideoAd) {
        this.rewardedVideoAd = wx.createRewardedVideoAd({
          adUnitId: AD_UNIT_IDS.rewardedVideo,
        });

        // 监听广告加载成功
        this.rewardedVideoAd.onLoad(() => {
          this.isAdLoaded = true;
          console.log('激励视频广告加载成功');
        });

        // 监听广告加载失败
        this.rewardedVideoAd.onError((err) => {
          this.isAdLoaded = false;
          console.error('激励视频广告加载失败:', err);
        });

        // 监听广告关闭
        this.rewardedVideoAd.onClose((res) => {
          this.isAdShowing = false;

          if (res && res.isEnded) {
            // 用户完整观看了广告
            this.onAdRewarded();
          } else {
            // 用户提前关闭了广告
            this.onAdClosedEarly();
          }
        });

        // 预加载广告
        this.preloadAd();
      }

      // 加载每日观看次数
      this.loadDailyCount();
    } catch (e) {
      console.error('广告系统初始化失败:', e);
    }
  }

  /**
   * 预加载广告
   */
  preloadAd() {
    if (this.rewardedVideoAd) {
      this.rewardedVideoAd.load()
        .then(() => {
          this.isAdLoaded = true;
        })
        .catch((err) => {
          this.isAdLoaded = false;
          console.error('预加载广告失败:', err);
        });
    }
  }

  /**
   * 加载每日观看次数
   */
  loadDailyCount() {
    try {
      const data = wx.getStorageSync('seed_ad_daily_count');
      if (data) {
        const today = new Date().toDateString();
        if (data.date === today) {
          this.dailyWatchCount = data.count || 0;
        } else {
          // 新的一天，重置计数
          this.dailyWatchCount = 0;
        }
        this.lastWatchDate = data.date;
      }
    } catch (e) {
      console.error('加载广告观看次数失败:', e);
    }
  }

  /**
   * 保存每日观看次数
   */
  saveDailyCount() {
    try {
      const today = new Date().toDateString();
      wx.setStorageSync('seed_ad_daily_count', {
        date: today,
        count: this.dailyWatchCount,
      });
    } catch (e) {
      console.error('保存广告观看次数失败:', e);
    }
  }

  /**
   * 检查是否可以观看广告
   * @param {string} rewardType 奖励类型
   * @returns {{canWatch: boolean, reason: string}}
   */
  canWatchAd(rewardType) {
    // 检查每日限制
    if (this.dailyWatchCount >= 20) {
      return { canWatch: false, reason: '今日观看次数已达上限' };
    }

    // 检查冷却时间
    const lastWatchTime = this.cooldowns[rewardType] || 0;
    const cooldown = RewardTypes[rewardType]?.cooldown || 0;
    const now = Date.now();

    if (now - lastWatchTime < cooldown) {
      const remaining = Math.ceil((cooldown - (now - lastWatchTime)) / 1000);
      return { canWatch: false, reason: `冷却中，还需${remaining}秒` };
    }

    // 检查广告是否加载
    if (!this.isAdLoaded) {
      return { canWatch: false, reason: '广告加载中，请稍后再试' };
    }

    // 检查是否正在播放
    if (this.isAdShowing) {
      return { canWatch: false, reason: '广告播放中' };
    }

    return { canWatch: true, reason: '' };
  }

  /**
   * 显示激励视频广告
   * @param {string} rewardType 奖励类型
   * @param {Function} onReward 奖励回调
   * @param {Function} onFail 失败回调
   */
  showRewardedAd(rewardType, onReward, onFail) {
    const checkResult = this.canWatchAd(rewardType);

    if (!checkResult.canWatch) {
      wx.showToast({
        title: checkResult.reason,
        icon: 'none',
      });
      if (onFail) onFail(checkResult.reason);
      return;
    }

    // 保存回调
    this.currentReward = onReward;
    this.currentRewardType = rewardType;

    // 显示广告
    this.rewardedVideoAd.show()
      .then(() => {
        this.isAdShowing = true;
      })
      .catch((err) => {
        console.error('显示广告失败:', err);
        // 重新加载广告
        this.preloadAd();
        wx.showToast({
          title: '广告加载失败，请稍后再试',
          icon: 'none',
        });
        if (onFail) onFail('广告加载失败');
      });
  }

  /**
   * 广告奖励回调
   */
  onAdRewarded() {
    console.log('广告观看完成，发放奖励');

    // 更新观看次数
    this.dailyWatchCount++;
    this.saveDailyCount();

    // 更新冷却时间
    if (this.currentRewardType) {
      this.cooldowns[this.currentRewardType] = Date.now();
    }

    // 执行奖励回调
    if (this.currentReward) {
      const rewardConfig = RewardTypes[this.currentRewardType];
      this.currentReward({
        type: this.currentRewardType,
        reward: rewardConfig?.reward || 0,
        watchCount: this.dailyWatchCount,
      });
    }

    // 重置状态
    this.currentReward = null;
    this.currentRewardType = null;

    // 显示成功提示
    wx.showToast({
      title: '奖励已发放！',
      icon: 'success',
    });

    // 预加载下一个广告
    setTimeout(() => this.preloadAd(), 1000);
  }

  /**
   * 广告提前关闭回调
   */
  onAdClosedEarly() {
    console.log('广告未完整观看');

    wx.showToast({
      title: '请完整观看广告才能获得奖励',
      icon: 'none',
    });

    // 重置状态
    this.currentReward = null;
    this.currentRewardType = null;

    // 预加载下一个广告
    this.preloadAd();
  }

  /**
   * 获取金币奖励广告
   * @param {Function} onSuccess 成功回调
   */
  watchAdForCoins(onSuccess) {
    this.showRewardedAd(RewardTypes.COINS.id, (result) => {
      if (onSuccess) {
        onSuccess(result.reward);
      }
    });
  }

  /**
   * 刷新商店广告
   * @param {Function} onSuccess 成功回调
   */
  watchAdForRefresh(onSuccess) {
    this.showRewardedAd(RewardTypes.REFRESH_SHOP.id, () => {
      if (onSuccess) {
        onSuccess();
      }
    });
  }

  /**
   * 保护植物广告
   * @param {Function} onSuccess 成功回调
   */
  watchAdForProtect(onSuccess) {
    this.showRewardedAd(RewardTypes.PROTECT.id, () => {
      if (onSuccess) {
        onSuccess();
      }
    });
  }

  /**
   * 双倍奖励广告
   * @param {Function} onSuccess 成功回调
   */
  watchAdForDoubleReward(onSuccess) {
    this.showRewardedAd(RewardTypes.DOUBLE_REWARD.id, () => {
      if (onSuccess) {
        onSuccess();
      }
    });
  }

  /**
   * 复活植物广告
   * @param {Function} onSuccess 成功回调
   */
  watchAdForRevive(onSuccess) {
    this.showRewardedAd(RewardTypes.REVIVE.id, () => {
      if (onSuccess) {
        onSuccess();
      }
    });
  }

  /**
   * 获取剩余冷却时间
   * @param {string} rewardType 奖励类型
   * @returns {number} 剩余秒数
   */
  getRemainingCooldown(rewardType) {
    const lastWatchTime = this.cooldowns[rewardType] || 0;
    const cooldown = RewardTypes[rewardType]?.cooldown || 0;
    const elapsed = Date.now() - lastWatchTime;

    if (elapsed >= cooldown) return 0;
    return Math.ceil((cooldown - elapsed) / 1000);
  }

  /**
   * 获取今日剩余观看次数
   * @returns {number}
   */
  getRemainingDailyCount() {
    return Math.max(0, 20 - this.dailyWatchCount);
  }

  /**
   * 销毁广告实例
   */
  destroy() {
    if (this.rewardedVideoAd) {
      this.rewardedVideoAd.destroy();
      this.rewardedVideoAd = null;
    }
  }
}

// 创建全局单例
let adManagerInstance = null;

export function getAdManager() {
  if (!adManagerInstance) {
    adManagerInstance = new AdManager();
  }
  return adManagerInstance;
}

export default AdManager;