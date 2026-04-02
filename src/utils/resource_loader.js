/**
 * 资源加载器 (Resource Loader)
 * 负责游戏图片和音效的异步加载
 */

export class ResourceLoader {
  constructor() {
    this.images = {};
    this.audios = {};
  }

  /**
   * 加载多张图片
   * @param {Object} imgConfig - { key: 'path/to/img' }
   */
  loadImages(imgConfig) {
    const promises = Object.keys(imgConfig).map(key => {
      return new Promise((resolve, reject) => {
        const img = wx.createImage();
        img.onload = () => {
          this.images[key] = img;
          resolve(img);
        };
        img.onerror = (err) => {
          console.error(`Failed to load image: ${key}`, err);
          // 容错处理：创建一个空白 canvas 替代
          const placeholder = wx.createCanvas();
          placeholder.width = 10;
          placeholder.height = 10;
          this.images[key] = placeholder;
          resolve(placeholder);
        };
        img.src = imgConfig[key];
      });
    });
    return Promise.all(promises);
  }

  /**
   * 加载音效
   * @param {string} key - 标识符
   * @param {string} path - 资源路径
   */
  loadAudio(key, path) {
    const audio = wx.createInnerAudioContext();
    audio.src = path;
    this.audios[key] = audio;
    return audio;
  }

  /**
   * 播放音效
   * @param {string} key 
   */
  playAudio(key) {
    if (this.audios[key]) {
      this.audios[key].seek(0);
      this.audios[key].play();
    }
  }

  getImage(key) {
    return this.images[key];
  }
}

export const resourceLoader = new ResourceLoader();
