/**
 * 通用广告系统 - 支持激励视频、Banner、插屏广告
 * 所有游戏共用此模块
 */

// 广告单元ID配置（需要在微信后台配置后替换）
const AD_UNIT_IDS = {
  // 激励视频广告
  rewardedVideo: 'adunit-xxxxxxxxxxxxxxxx',

  // Banner广告
  banner: 'adunit-xxxxxxxxxxxxxxxx',

  // 插屏广告
  interstitial: 'adunit-xxxxxxxxxxxxxxxx',
};

// 奖励类型配置
export const RewardTypes = {
  // 双倍奖励
  DOUBLE_REWARD: {
    id: 'double_reward',
    name: '双倍奖励',
    description: '观看广告获得双倍奖励',
    cooldown: 60000, // 1分钟冷却
  },
  // 复活
  REVIVE: {
    id: 'revive',
    name: '复活',
    description: '观看广告复活继续游戏',
    cooldown: 120000, // 2分钟冷却
  },
  // 道具
  ITEM: {
    id: 'item',
    name: '获取道具',
    description: '观看广告获得道具',
    cooldown: 30000, // 30秒冷却
  },
  // 金币
  COINS: {
    id: 'coins',
    name: '金币奖励',
    description: '观看广告获得金币',
    cooldown: 0, // 无冷却
  },
  // 续命/加时
  EXTRA_TIME: {
    id: 'extra_time',
    name: '加时续命',
    description: '观看广告获得额外时间',
    cooldown: 90000, // 1.5分钟冷却
  },
};

/**
 * 通用广告管理器
 */
export class UniversalAdManager {
  constructor() {
    // 激励视频广告
    this.rewardedVideoAd = null;
    this.isRewardedVideoLoaded = false;
    this.isRewardedVideoShowing = false;

    // Banner广告
    this.bannerAd = null;
    this.isBannerShowing = false;

    // 插屏广告
    this.interstitialAd = null;
    this.isInterstitialLoaded = false;
    this.isInterstitialShowing = false;

    // 当前奖励回调
    this.currentReward = null;
    this.currentRewardType = null;

    // 冷却时间记录
    this.cooldowns = {};

    // 每日观看次数
    this.dailyWatchCount = 0;
    this.lastWatchDate = null;

    // 广告开关（开发时可关闭）
    this.adEnabled = true;

    // 初始化
    this.init();
  }

  /**
   * 初始化所有广告
   */
  init() {
    try {
      // 判断是否在微信环境
      if (typeof wx === 'undefined' || !wx.createRewardedVideoAd) {
        console.log('非微信环境，广告系统禁用');
        this.adEnabled = false;
        return;
      }

      this.initRewardedVideo();
      this.initInterstitial();
      this.loadDailyCount();
    } catch (e) {
      console.error('广告系统初始化失败:', e);
    }
  }

  /**
   * 初始化激励视频广告
   */
  initRewardedVideo() {
    try {
      this.rewardedVideoAd = wx.createRewardedVideoAd({
        adUnitId: AD_UNIT_IDS.rewardedVideo,
      });

      this.rewardedVideoAd.onLoad(() => {
        this.isRewardedVideoLoaded = true;
        console.log('激励视频广告加载成功');
      });

      this.rewardedVideoAd.onError((err) => {
        this.isRewardedVideoLoaded = false;
        console.error('激励视频广告加载失败:', err);
      });

      this.rewardedVideoAd.onClose((res) => {
        this.isRewardedVideoShowing = false;

        if (res && res.isEnded) {
          this.onAdRewarded();
        } else {
          this.onAdClosedEarly();
        }
      });

      // 预加载
      this.preloadRewardedVideo();
    } catch (e) {
      console.error('激励视频初始化失败:', e);
    }
  }

  /**
   * 初始化插屏广告
   */
  initInterstitial() {
    try {
      if (!wx.createInterstitialAd) return;

      this.interstitialAd = wx.createInterstitialAd({
        adUnitId: AD_UNIT_IDS.interstitial,
      });

      this.interstitialAd.onLoad(() => {
        this.isInterstitialLoaded = true;
        console.log('插屏广告加载成功');
      });

      this.interstitialAd.onError((err) => {
        this.isInterstitialLoaded = false;
        console.error('插屏广告加载失败:', err);
      });

      this.interstitialAd.onClose(() => {
        this.isInterstitialShowing = false;
        this.preloadInterstitial();
      });

      this.preloadInterstitial();
    } catch (e) {
      console.error('插屏广告初始化失败:', e);
    }
  }

  /**
   * 预加载激励视频
   */
  preloadRewardedVideo() {
    if (this.rewardedVideoAd && !this.isRewardedVideoShowing) {
      this.rewardedVideoAd.load()
        .then(() => {
          this.isRewardedVideoLoaded = true;
        })
        .catch((err) => {
          this.isRewardedVideoLoaded = false;
        });
    }
  }

  /**
   * 预加载插屏广告
   */
  preloadInterstitial() {
    if (this.interstitialAd && !this.isInterstitialShowing) {
      this.interstitialAd.load()
        .then(() => {
          this.isInterstitialLoaded = true;
        })
        .catch(() => {
          this.isInterstitialLoaded = false;
        });
    }
  }

  /**
   * 加载每日观看次数
   */
  loadDailyCount() {
    try {
      const data = wx.getStorageSync('universal_ad_daily_count');
      if (data) {
        const today = new Date().toDateString();
        if (data.date === today) {
          this.dailyWatchCount = data.count || 0;
        } else {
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
      wx.setStorageSync('universal_ad_daily_count', {
        date: today,
        count: this.dailyWatchCount,
      });
    } catch (e) {
      console.error('保存广告观看次数失败:', e);
    }
  }

  /**
   * 检查是否可以观看广告
   */
  canWatchAd(rewardType) {
    if (!this.adEnabled) {
      return { canWatch: false, reason: '广告系统未启用' };
    }

    // 每日限制
    if (this.dailyWatchCount >= 30) {
      return { canWatch: false, reason: '今日观看次数已达上限' };
    }

    // 冷却时间
    const lastWatchTime = this.cooldowns[rewardType] || 0;
    const cooldown = RewardTypes[rewardType]?.cooldown || 0;
    const now = Date.now();

    if (now - lastWatchTime < cooldown) {
      const remaining = Math.ceil((cooldown - (now - lastWatchTime)) / 1000);
      return { canWatch: false, reason: `冷却中，还需${remaining}秒` };
    }

    // 广告是否加载
    if (!this.isRewardedVideoLoaded) {
      return { canWatch: false, reason: '广告加载中' };
    }

    // 是否正在播放
    if (this.isRewardedVideoShowing) {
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

    this.currentReward = onReward;
    this.currentRewardType = rewardType;

    this.rewardedVideoAd.show()
      .then(() => {
        this.isRewardedVideoShowing = true;
      })
      .catch((err) => {
        console.error('显示广告失败:', err);
        this.preloadRewardedVideo();
        wx.showToast({
          title: '广告加载失败',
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

    this.dailyWatchCount++;
    this.saveDailyCount();

    if (this.currentRewardType) {
      this.cooldowns[this.currentRewardType] = Date.now();
    }

    if (this.currentReward) {
      const rewardConfig = RewardTypes[this.currentRewardType];
      this.currentReward({
        type: this.currentRewardType,
        reward: rewardConfig?.reward || 0,
        watchCount: this.dailyWatchCount,
      });
    }

    this.currentReward = null;
    this.currentRewardType = null;

    wx.showToast({
      title: '奖励已发放！',
      icon: 'success',
    });

    setTimeout(() => this.preloadRewardedVideo(), 1000);
  }

  /**
   * 广告提前关闭回调
   */
  onAdClosedEarly() {
    console.log('广告未完整观看');

    wx.showToast({
      title: '请完整观看广告',
      icon: 'none',
    });

    this.currentReward = null;
    this.currentRewardType = null;

    this.preloadRewardedVideo();
  }

  /**
   * 显示Banner广告
   */
  showBanner() {
    if (!this.adEnabled || !wx.createBannerAd) return;

    try {
      if (!this.bannerAd) {
        const { windowWidth, windowHeight } = wx.getSystemInfoSync();
        this.bannerAd = wx.createBannerAd({
          adUnitId: AD_UNIT_IDS.banner,
          style: {
            left: 0,
            top: windowHeight - 80,
            width: windowWidth,
          },
        });

        this.bannerAd.onResize((size) => {
          this.bannerAd.style.top = windowHeight - size.height;
          this.bannerAd.style.left = (windowWidth - size.width) / 2;
        });

        this.bannerAd.onError((err) => {
          console.error('Banner广告错误:', err);
        });
      }

      this.bannerAd.show()
        .then(() => {
          this.isBannerShowing = true;
        })
        .catch((err) => {
          console.error('Banner广告显示失败:', err);
        });
    } catch (e) {
      console.error('Banner广告初始化失败:', e);
    }
  }

  /**
   * 隐藏Banner广告
   */
  hideBanner() {
    if (this.bannerAd && this.isBannerShowing) {
      this.bannerAd.hide();
      this.isBannerShowing = false;
    }
  }

  /**
   * 显示插屏广告
   */
  showInterstitial(onClose) {
    if (!this.adEnabled || !this.isInterstitialLoaded) {
      if (onClose) onClose();
      return;
    }

    this.interstitialAd.show()
      .then(() => {
        this.isInterstitialShowing = true;
      })
      .catch((err) => {
        console.error('插屏广告显示失败:', err);
        this.preloadInterstitial();
        if (onClose) onClose();
      });
  }

  /**
   * 便捷方法：双倍奖励广告
   */
  showDoubleRewardAd(onSuccess) {
    this.showRewardedAd(RewardTypes.DOUBLE_REWARD.id, onSuccess);
  }

  /**
   * 便捷方法：复活广告
   */
  showReviveAd(onSuccess) {
    this.showRewardedAd(RewardTypes.REVIVE.id, onSuccess);
  }

  /**
   * 便捷方法：道具广告
   */
  showItemAd(onSuccess) {
    this.showRewardedAd(RewardTypes.ITEM.id, onSuccess);
  }

  /**
   * 便捷方法：金币广告
   */
  showCoinsAd(onSuccess) {
    this.showRewardedAd(RewardTypes.COINS.id, onSuccess);
  }

  /**
   * 便捷方法：加时广告
   */
  showExtraTimeAd(onSuccess) {
    this.showRewardedAd(RewardTypes.EXTRA_TIME.id, onSuccess);
  }

  /**
   * 获取剩余冷却时间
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
   */
  getRemainingDailyCount() {
    return Math.max(0, 30 - this.dailyWatchCount);
  }

  /**
   * 销毁所有广告实例
   */
  destroy() {
    if (this.rewardedVideoAd) {
      this.rewardedVideoAd.destroy();
      this.rewardedVideoAd = null;
    }
    if (this.bannerAd) {
      this.bannerAd.destroy();
      this.bannerAd = null;
    }
    if (this.interstitialAd) {
      this.interstitialAd.destroy();
      this.interstitialAd = null;
    }
  }
}

// 全局单例
let adManagerInstance = null;

export function getUniversalAdManager() {
  if (!adManagerInstance) {
    adManagerInstance = new UniversalAdManager();
  }
  return adManagerInstance;
}

export default UniversalAdManager;