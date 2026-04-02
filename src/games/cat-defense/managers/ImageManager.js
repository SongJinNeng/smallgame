/**
 * 图像资源管理器
 * 加载和管理游戏图像资源
 */

export class ImageManager {
  constructor() {
    this.images = {};
    this.loaded = false;
    this.loading = false;

    // 资源路径配置
    this.assetPaths = {
      cats: {
        warrior: 'assets/images/cat_warrior.png',
        archer: 'assets/images/cat_archer.png',
        mage: 'assets/images/cat_mage.png',
        support: 'assets/images/cat_support.png'
      },
      enemies: {
        normal: 'assets/images/enemy_normal.png',
        fast: 'assets/images/enemy_fast.png',
        tank: 'assets/images/enemy_tank.png',
        boss: 'assets/images/enemy_boss.png'
      }
    };
  }

  /**
   * 加载所有资源
   * @returns {Promise<boolean>}
   */
  async loadAll() {
    if (this.loaded) return true;
    if (this.loading) return false;

    this.loading = true;
    const promises = [];

    // 加载猫咪图片
    for (const [type, path] of Object.entries(this.assetPaths.cats)) {
      promises.push(this.loadImage(`cat_${type}`, path));
    }

    // 加载敌人图片
    for (const [type, path] of Object.entries(this.assetPaths.enemies)) {
      promises.push(this.loadImage(`enemy_${type}`, path));
    }

    try {
      await Promise.all(promises);
      this.loaded = true;
      this.loading = false;
      console.log('所有图像资源加载完成');
      return true;
    } catch (e) {
      console.error('图像资源加载失败:', e);
      this.loading = false;
      return false;
    }
  }

  /**
   * 加载单个图片
   * @param {string} key - 资源键名
   * @param {string} path - 资源路径
   * @returns {Promise}
   */
  loadImage(key, path) {
    return new Promise((resolve, reject) => {
      // 微信小游戏环境
      if (typeof wx !== 'undefined') {
        const img = wx.createImage();
        img.onload = () => {
          this.images[key] = img;
          resolve(img);
        };
        img.onerror = (e) => {
          console.warn(`图片加载失败: ${path}`, e);
          resolve(null); // 不阻止其他图片加载
        };
        img.src = path;
      } else {
        // 浏览器环境
        const img = new Image();
        img.onload = () => {
          this.images[key] = img;
          resolve(img);
        };
        img.onerror = (e) => {
          console.warn(`图片加载失败: ${path}`, e);
          resolve(null);
        };
        img.src = path;
      }
    });
  }

  /**
   * 获取图片
   * @param {string} key - 资源键名
   * @returns {Image|null}
   */
  getImage(key) {
    return this.images[key] || null;
  }

  /**
   * 获取猫咪图片
   * @param {string} catClass - 猫咪职业
   * @returns {Image|null}
   */
  getCatImage(catClass) {
    return this.getImage(`cat_${catClass}`);
  }

  /**
   * 获取敌人图片
   * @param {string} type - 敌人类型
   * @returns {Image|null}
   */
  getEnemyImage(type) {
    return this.getImage(`enemy_${type}`);
  }

  /**
   * 检查是否已加载
   * @returns {boolean}
   */
  isLoaded() {
    return this.loaded;
  }
}

// 创建单例
export const imageManager = new ImageManager();