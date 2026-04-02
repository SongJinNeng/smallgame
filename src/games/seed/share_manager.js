/**
 * 种子养成游戏 - 分享功能
 * 生成植物卡片图片，支持微信分享
 */

import { getRarityInfo } from './seed_names.js';

// 分享卡片配置
const CARD_CONFIG = {
  width: 375,
  height: 600,
  padding: 30,
  bgColor: '#FFFFFF',
  borderRadius: 20,

  // 字体配置
  titleFont: 'bold 24px Arial',
  nameFont: 'bold 32px Arial',
  infoFont: '18px Arial',
  smallFont: '14px Arial',

  // 颜色
  textColor: '#333333',
  subTextColor: '#666666',
};

/**
 * 分享管理器类
 */
export class ShareManager {
  constructor() {
    this.offscreenCanvas = null;
    this.offscreenCtx = null;

    // 分享图片缓存
    this.shareImageCache = null;

    // 初始化离屏画布
    this.initCanvas();
  }

  /**
   * 初始化离屏画布
   */
  initCanvas() {
    try {
      // 创建离屏画布
      this.offscreenCanvas = wx.createOffscreenCanvas({
        type: '2d',
        width: CARD_CONFIG.width,
        height: CARD_CONFIG.height,
      });
      this.offscreenCtx = this.offscreenCanvas.getContext('2d');
    } catch (e) {
      console.error('初始化离屏画布失败:', e);
    }
  }

  /**
   * 生成植物卡片图片
   * @param {Object} plant 植物数据
   * @param {Object} playerInfo 玩家信息
   * @returns {Promise<string>} 图片临时路径
   */
  async generatePlantCard(plant, playerInfo = {}) {
    if (!this.offscreenCtx) {
      this.initCanvas();
    }

    const ctx = this.offscreenCtx;
    const width = CARD_CONFIG.width;
    const height = CARD_CONFIG.height;

    // 清空画布
    ctx.clearRect(0, 0, width, height);

    // 绘制背景
    await this.drawCardBackground(ctx, plant, width, height);

    // 绘制植物
    this.drawPlantImage(ctx, plant, width);

    // 绘制稀有度标签
    this.drawRarityBadge(ctx, plant, width);

    // 绘制植物名称
    this.drawPlantName(ctx, plant, width);

    // 绘制属性信息
    this.drawPlantInfo(ctx, plant, width);

    // 绘制玩家信息
    this.drawPlayerInfo(ctx, playerInfo, width, height);

    // 绘制二维码提示
    this.drawQRCodeHint(ctx, width, height);

    // 导出图片
    return this.exportImage();
  }

  /**
   * 绘制卡片背景
   */
  async drawCardBackground(ctx, plant, width, height) {
    // 主背景渐变
    const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, '#F5F5F5');
    bgGradient.addColorStop(0.3, '#FFFFFF');
    bgGradient.addColorStop(1, '#F0F0F0');

    ctx.fillStyle = bgGradient;
    this.roundRect(ctx, 0, 0, width, height, CARD_CONFIG.borderRadius, true, false);

    // 稀有度边框
    ctx.strokeStyle = plant.rarityColor;
    ctx.lineWidth = 4;
    this.roundRect(ctx, 2, 2, width - 4, height - 4, CARD_CONFIG.borderRadius, false, true);

    // 顶部装饰区域
    const topGradient = ctx.createLinearGradient(0, 0, 0, 200);
    topGradient.addColorStop(0, plant.colors.primary);
    topGradient.addColorStop(1, plant.colors.secondary);
    ctx.fillStyle = topGradient;
    ctx.globalAlpha = 0.2;
    this.roundRect(ctx, 10, 10, width - 20, 180, 15, true, false);
    ctx.globalAlpha = 1;
  }

  /**
   * 绘制植物图像
   */
  drawPlantImage(ctx, plant, width) {
    const centerX = width / 2;
    const centerY = 150;

    // 绘制花朵/植物图形
    ctx.save();
    ctx.translate(centerX, centerY);

    // 根据植物特征绘制
    this.drawPlantVisual(ctx, plant);

    ctx.restore();
  }

  /**
   * 绘制植物视觉效果
   */
  drawPlantVisual(ctx, plant) {
    const features = plant.features;
    const petalCount = Math.min(features.petalCount || 5, 12);

    // 绘制花瓣
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);

      ctx.fillStyle = plant.colors.primary;
      ctx.beginPath();
      ctx.ellipse(0, -40, 12, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 绘制花心
    const centerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
    centerGradient.addColorStop(0, plant.colors.secondary);
    centerGradient.addColorStop(1, plant.colors.primary);
    ctx.fillStyle = centerGradient;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    // 如果有眼睛
    if (features.hasEyes) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-10, -5, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(10, -5, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(-10, -5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * 绘制稀有度标签
   */
  drawRarityBadge(ctx, plant, width) {
    const badgeWidth = 80;
    const badgeHeight = 28;
    const badgeX = width - CARD_CONFIG.padding - badgeWidth;
    const badgeY = CARD_CONFIG.padding + 10;

    // 背景
    ctx.fillStyle = plant.rarityColor;
    this.roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 14, true, false);

    // 文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plant.rarityName, badgeX + badgeWidth / 2, badgeY + badgeHeight / 2);
  }

  /**
   * 绘制植物名称
   */
  drawPlantName(ctx, plant, width) {
    const nameY = 290;

    // 等级标签
    ctx.fillStyle = '#999999';
    ctx.font = CARD_CONFIG.smallFont;
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${plant.level}`, width / 2, nameY - 25);

    // 名称
    ctx.fillStyle = CARD_CONFIG.textColor;
    ctx.font = CARD_CONFIG.nameFont;
    ctx.fillText(plant.name, width / 2, nameY + 10);
  }

  /**
   * 绘制植物信息
   */
  drawPlantInfo(ctx, plant, width) {
    const startY = 340;
    const lineHeight = 30;

    ctx.font = CARD_CONFIG.infoFont;
    ctx.textAlign = 'center';

    // 基础奖励
    ctx.fillStyle = CARD_CONFIG.subTextColor;
    ctx.fillText(`基础奖励: ${plant.baseReward} 金币`, width / 2, startY);

    // 成长时间
    const growTimeSeconds = Math.floor(plant.growTime / 1000);
    ctx.fillText(`成长时间: ${growTimeSeconds} 秒`, width / 2, startY + lineHeight);

    // 特性
    if (plant.traits && plant.traits.length > 0) {
      const traitNames = plant.traits.map(t => t.name).join('、');
      ctx.font = CARD_CONFIG.smallFont;
      ctx.fillText(`特性: ${traitNames}`, width / 2, startY + lineHeight * 2);
    }
  }

  /**
   * 绘制玩家信息
   */
  drawPlayerInfo(ctx, playerInfo, width, height) {
    if (!playerInfo.name) return;

    const infoY = height - 100;

    ctx.font = CARD_CONFIG.smallFont;
    ctx.fillStyle = CARD_CONFIG.subTextColor;
    ctx.textAlign = 'center';

    ctx.fillText(`培育者: ${playerInfo.name}`, width / 2, infoY);

    if (playerInfo.totalHarvests) {
      ctx.fillText(`总收获: ${playerInfo.totalHarvests} 次`, width / 2, infoY + 20);
    }
  }

  /**
   * 绘制二维码提示
   */
  drawQRCodeHint(ctx, width, height) {
    const hintY = height - 40;

    ctx.font = CARD_CONFIG.smallFont;
    ctx.fillStyle = '#AAAAAA';
    ctx.textAlign = 'center';
    ctx.fillText('扫码体验种子养成游戏', width / 2, hintY);
  }

  /**
   * 绘制圆角矩形
   */
  roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();

    if (fill) {
      ctx.fill();
    }
    if (stroke) {
      ctx.stroke();
    }
  }

  /**
   * 导出图片
   * @returns {Promise<string>} 图片临时路径
   */
  async exportImage() {
    return new Promise((resolve, reject) => {
      try {
        const tempPath = wx.env.USER_DATA_PATH + `/share_${Date.now()}.png`;
        const dataUrl = this.offscreenCanvas.toDataURL('image/png');

        const fs = wx.getFileSystemManager();
        const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

        fs.writeFile({
          filePath: tempPath,
          data: base64,
          encoding: 'base64',
          success: () => {
            resolve(tempPath);
          },
          fail: (err) => {
            console.error('保存分享图片失败:', err);
            reject(err);
          }
        });
      } catch (e) {
        console.error('导出图片失败:', e);
        reject(e);
      }
    });
  }

  /**
   * 分享到微信好友
   * @param {Object} plant 植物数据
   * @param {Object} playerInfo 玩家信息
   */
  async shareToFriend(plant, playerInfo = {}) {
    try {
      const imagePath = await this.generatePlantCard(plant, playerInfo);

      wx.shareAppMessage({
        title: `我种出了${plant.rarityName}级植物【${plant.name}】！`,
        imageUrl: imagePath,
        query: `plantId=${plant.id}&level=${plant.level}`,
      });
    } catch (e) {
      console.error('分享失败:', e);
      wx.showToast({
        title: '分享失败',
        icon: 'none',
      });
    }
  }

  /**
   * 分享到朋友圈
   * @param {Object} plant 植物数据
   * @param {Object} playerInfo 玩家信息
   */
  async shareToTimeline(plant, playerInfo = {}) {
    try {
      const imagePath = await this.generatePlantCard(plant, playerInfo);

      wx.shareToTimeline({
        title: `我在种子养成游戏中种出了【${plant.name}】Lv.${plant.level}`,
        query: `plantId=${plant.id}`,
        imageUrl: imagePath,
      });
    } catch (e) {
      console.error('分享到朋友圈失败:', e);
      wx.showToast({
        title: '分享失败',
        icon: 'none',
      });
    }
  }

  /**
   * 保存图片到相册
   * @param {Object} plant 植物数据
   * @param {Object} playerInfo 玩家信息
   */
  async saveToAlbum(plant, playerInfo = {}) {
    try {
      const imagePath = await this.generatePlantCard(plant, playerInfo);

      // 请求保存权限
      const { authSetting } = await wx.getSetting();

      if (!authSetting['scope.writePhotosAlbum']) {
        await wx.authorize({ scope: 'scope.writePhotosAlbum' });
      }

      await wx.saveImageToPhotosAlbum({
        filePath: imagePath,
      });

      wx.showToast({
        title: '已保存到相册',
        icon: 'success',
      });
    } catch (e) {
      console.error('保存图片失败:', e);

      if (e.errMsg && e.errMsg.includes('auth deny')) {
        wx.showModal({
          title: '提示',
          content: '需要授权保存图片到相册',
          confirmText: '去授权',
          success: (res) => {
            if (res.confirm) {
              wx.openSetting();
            }
          }
        });
      } else {
        wx.showToast({
          title: '保存失败',
          icon: 'none',
        });
      }
    }
  }

  /**
   * 显示分享菜单
   * @param {Object} plant 植物数据
   * @param {Object} playerInfo 玩家信息
   */
  async showShareMenu(plant, playerInfo = {}) {
    const that = this;

    wx.showActionSheet({
      itemList: ['分享给好友', '分享到朋友圈', '保存图片'],
      success: async (res) => {
        switch (res.tapIndex) {
          case 0:
            await that.shareToFriend(plant, playerInfo);
            break;
          case 1:
            await that.shareToTimeline(plant, playerInfo);
            break;
          case 2:
            await that.saveToAlbum(plant, playerInfo);
            break;
        }
      }
    });
  }
}

// 创建全局单例
let shareManagerInstance = null;

export function getShareManager() {
  if (!shareManagerInstance) {
    shareManagerInstance = new ShareManager();
  }
  return shareManagerInstance;
}

export default ShareManager;