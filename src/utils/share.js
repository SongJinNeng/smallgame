/**
 * 分享工具模块
 * 负责微信小游戏分享功能
 */

class ShareManager {
  constructor() {
    this.shareTemplates = {
      jump: {
        title: '我在跳一跳获得了{score}分，来挑战我吧！',
        imageUrl: 'images/share_jump.png',
      },
      mole: {
        title: '我在打地鼠获得了{score}分，快来比比谁更快！',
        imageUrl: 'images/share_mole.png',
      },
      water_sort: {
        title: '我通关了倒水排序第{level}关，一起来玩吧！',
        imageUrl: 'images/share_water.png',
      },
    };

    this.defaultShare = {
      title: '游戏乐园 - 超多好玩的小游戏等你来挑战！',
      imageUrl: 'images/share_default.png',
    };

    // 初始化分享
    this.init();
  }

  init() {
    // 设置默认分享
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
    });

    // 监听分享到好友
    wx.onShareAppMessage(() => {
      return this.defaultShare;
    });

    // 监听分享到朋友圈
    wx.onShareTimeline(() => {
      return {
        title: this.defaultShare.title,
        imageUrl: this.defaultShare.imageUrl,
      };
    });
  }

  // 分享到好友
  shareToFriend(gameId, params = {}) {
    const template = this.shareTemplates[gameId] || this.defaultShare;

    let title = template.title;
    // 替换参数
    Object.keys(params).forEach(key => {
      title = title.replace(`{${key}}`, params[key]);
    });

    return new Promise((resolve, reject) => {
      wx.shareAppMessage({
        title: title,
        imageUrl: template.imageUrl,
        query: this.buildQuery(params),
        success: () => {
          console.log('分享成功');
          resolve(true);
        },
        fail: (err) => {
          console.log('分享失败:', err);
          reject(err);
        },
      });
    });
  }

  // 分享到朋友圈
  shareToTimeline(gameId, params = {}) {
    const template = this.shareTemplates[gameId] || this.defaultShare;

    let title = template.title;
    Object.keys(params).forEach(key => {
      title = title.replace(`{${key}}`, params[key]);
    });

    return new Promise((resolve, reject) => {
      wx.shareTimeline({
        title: title,
        imageUrl: template.imageUrl,
        query: this.buildQuery(params),
        success: () => {
          console.log('分享到朋友圈成功');
          resolve(true);
        },
        fail: (err) => {
          console.log('分享到朋友圈失败:', err);
          reject(err);
        },
      });
    });
  }

  // 构建查询参数
  buildQuery(params) {
    const queryParts = [];
    Object.keys(params).forEach(key => {
      queryParts.push(`${key}=${encodeURIComponent(params[key])}`);
    });
    return queryParts.join('&');
  }

  // 显示分享按钮菜单
  showShareButton(gameId, params = {}) {
    const template = this.shareTemplates[gameId] || this.defaultShare;
    let title = template.title;
    Object.keys(params).forEach(key => {
      title = title.replace(`{${key}}`, params[key]);
    });

    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
    });

    // 更新分享信息
    wx.onShareAppMessage(() => ({
      title: title,
      imageUrl: template.imageUrl,
      query: this.buildQuery(params),
    }));
  }
}

// 单例导出
export const shareManager = new ShareManager();
export default shareManager;