/**
 * 种子养成游戏 - 音效管理器
 * 管理所有游戏音效的播放和控制
 */

// 音效资源路径
const SOUND_PATHS = {
  // 基础操作音效
  water: '/sounds/seed/water.mp3',
  fertilize: '/sounds/seed/fertilize.mp3',
  harvest: '/sounds/seed/harvest.mp3',
  purchase: '/sounds/seed/purchase.mp3',
  coin: '/sounds/seed/coin.mp3',

  // 成长阶段音效
  grow_stage: '/sounds/seed/grow_stage.mp3',
  sprout: '/sounds/seed/sprout.mp3',
  bloom: '/sounds/seed/bloom.mp3',

  // 稀有度音效
  rare: '/sounds/seed/rare.mp3',
  epic: '/sounds/seed/epic.mp3',
  legendary: '/sounds/seed/legendary.mp3',
  mythic: '/sounds/seed/mythic.mp3',

  // 天气音效
  rain: '/sounds/seed/rain.mp3',
  thunder: '/sounds/seed/thunder.mp3',
  wind: '/sounds/seed/wind.mp3',
  sunny: '/sounds/seed/sunny.mp3',

  // UI音效
  button_click: '/sounds/seed/button_click.mp3',
  popup_open: '/sounds/seed/popup_open.mp3',
  popup_close: '/sounds/seed/popup_close.mp3',
  refresh: '/sounds/seed/refresh.mp3',
  error: '/sounds/seed/error.mp3',

  // 成就音效
  achievement_unlock: '/sounds/seed/achievement_unlock.mp3',
  level_up: '/sounds/seed/level_up.mp3',

  // 特殊音效
  mutation: '/sounds/seed/mutation.mp3',
  protection: '/sounds/seed/protection.mp3',
  double_reward: '/sounds/seed/double_reward.mp3',
};

// 稀有度对应的音效
const RARITY_SOUNDS = {
  '平凡': null,
  '普通': null,
  '精良': 'rare',
  '稀有': 'rare',
  '史诗': 'epic',
  '传说': 'legendary',
  '神话': 'mythic',
};

/**
 * 音效管理器类
 */
export class SoundManager {
  constructor() {
    this.enabled = true;
    this.musicEnabled = true;
    this.volume = 1.0;
    this.musicVolume = 0.5;

    // 音频上下文
    this.audioContext = null;
    this.backgroundMusic = null;

    // 当前播放的循环音效（如雨声）
    this.loopingSounds = {};

    // 音效缓存
    this.soundCache = {};

    // 初始化
    this.init();
  }

  /**
   * 初始化音效系统
   */
  init() {
    try {
      // 创建音频上下文
      this.audioContext = wx.createInnerAudioContext();
      this.audioContext.volume = this.volume;

      // 从本地存储加载设置
      this.loadSettings();
    } catch (e) {
      console.error('音效系统初始化失败:', e);
    }
  }

  /**
   * 加载设置
   */
  loadSettings() {
    try {
      const settings = wx.getStorageSync('seed_sound_settings');
      if (settings) {
        this.enabled = settings.enabled !== false;
        this.musicEnabled = settings.musicEnabled !== false;
        this.volume = settings.volume || 1.0;
        this.musicVolume = settings.musicVolume || 0.5;
      }
    } catch (e) {
      console.error('加载音效设置失败:', e);
    }
  }

  /**
   * 保存设置
   */
  saveSettings() {
    try {
      wx.setStorageSync('seed_sound_settings', {
        enabled: this.enabled,
        musicEnabled: this.musicEnabled,
        volume: this.volume,
        musicVolume: this.musicVolume,
      });
    } catch (e) {
      console.error('保存音效设置失败:', e);
    }
  }

  /**
   * 播放音效
   * @param {string} soundId 音效ID
   * @param {Object} options 选项
   */
  play(soundId, options = {}) {
    if (!this.enabled) return;

    const path = SOUND_PATHS[soundId];
    if (!path) {
      console.warn(`音效不存在: ${soundId}`);
      return;
    }

    try {
      // 创建新的音频实例
      const audio = wx.createInnerAudioContext();
      audio.src = path;
      audio.volume = (options.volume || 1.0) * this.volume;
      audio.play();

      // 播放完成后销毁
      audio.onEnded(() => {
        audio.destroy();
      });

      audio.onError((err) => {
        console.warn(`音效播放失败: ${soundId}`, err);
        audio.destroy();
      });

      return audio;
    } catch (e) {
      console.error(`播放音效失败: ${soundId}`, e);
    }
  }

  /**
   * 播放稀有度音效
   * @param {string} rarityName 稀有度名称
   */
  playRaritySound(rarityName) {
    const soundId = RARITY_SOUNDS[rarityName];
    if (soundId) {
      this.play(soundId);
    }
  }

  /**
   * 播放收获音效（根据稀有度）
   * @param {string} rarityName 稀有度名称
   */
  playHarvestSound(rarityName) {
    // 先播放基础收获音效
    this.play('harvest');

    // 延迟播放稀有度音效
    const soundId = RARITY_SOUNDS[rarityName];
    if (soundId) {
      setTimeout(() => this.play(soundId), 300);
    }
  }

  /**
   * 播放成长阶段音效
   * @param {number} stageId 阶段ID
   */
  playGrowStageSound(stageId) {
    if (stageId === 1) {
      this.play('sprout');
    } else if (stageId === 5) {
      this.play('bloom');
    } else {
      this.play('grow_stage');
    }
  }

  /**
   * 播放天气音效
   * @param {string} weatherId 天气ID
   */
  playWeatherSound(weatherId) {
    switch (weatherId) {
      case 'rainy':
        this.startLoopingSound('rain', 'rain');
        break;
      case 'storm':
        this.startLoopingSound('rain', 'rain');
        this.playThunder();
        break;
      case 'moonlight':
        this.startLoopingSound('wind', 'wind', { volume: 0.3 });
        break;
      case 'chaos':
        this.startLoopingSound('wind', 'wind', { volume: 0.5 });
        break;
      default:
        this.stopAllLoopingSounds();
    }
  }

  /**
   * 播放雷声
   */
  playThunder() {
    // 随机延迟播放雷声
    setTimeout(() => {
      if (this.enabled) {
        this.play('thunder');
      }
      // 继续随机播放
      if (this.loopingSounds['rain']) {
        setTimeout(() => this.playThunder(), 5000 + Math.random() * 10000);
      }
    }, 2000 + Math.random() * 5000);
  }

  /**
   * 开始循环音效
   * @param {string} key 键名
   * @param {string} soundId 音效ID
   * @param {Object} options 选项
   */
  startLoopingSound(key, soundId, options = {}) {
    // 如果已经在播放，先停止
    this.stopLoopingSound(key);

    const path = SOUND_PATHS[soundId];
    if (!path) return;

    try {
      const audio = wx.createInnerAudioContext();
      audio.src = path;
      audio.loop = true;
      audio.volume = (options.volume || 0.5) * this.volume;
      audio.play();

      this.loopingSounds[key] = audio;
    } catch (e) {
      console.error(`启动循环音效失败: ${key}`, e);
    }
  }

  /**
   * 停止循环音效
   * @param {string} key 键名
   */
  stopLoopingSound(key) {
    const audio = this.loopingSounds[key];
    if (audio) {
      audio.stop();
      audio.destroy();
      delete this.loopingSounds[key];
    }
  }

  /**
   * 停止所有循环音效
   */
  stopAllLoopingSounds() {
    Object.keys(this.loopingSounds).forEach(key => {
      this.stopLoopingSound(key);
    });
  }

  /**
   * 播放成就解锁音效
   */
  playAchievementSound() {
    this.play('achievement_unlock');
  }

  /**
   * 播放变异音效
   */
  playMutationSound() {
    this.play('mutation');
  }

  /**
   * 播放UI点击音效
   */
  playClickSound() {
    this.play('button_click', { volume: 0.5 });
  }

  /**
   * 播放错误音效
   */
  playErrorSound() {
    this.play('error');
  }

  /**
   * 设置音效开关
   * @param {boolean} enabled 是否启用
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    this.saveSettings();

    if (!enabled) {
      this.stopAllLoopingSounds();
    }
  }

  /**
   * 设置音乐开关
   * @param {boolean} enabled 是否启用
   */
  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    this.saveSettings();

    if (enabled) {
      this.playBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
  }

  /**
   * 设置音效音量
   * @param {number} volume 音量 0-1
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
  }

  /**
   * 播放背景音乐
   */
  playBackgroundMusic() {
    if (!this.musicEnabled) return;

    // 如果已经在播放，不重复播放
    if (this.backgroundMusic) return;

    try {
      const audio = wx.createInnerAudioContext();
      audio.src = '/sounds/seed/background.mp3';
      audio.loop = true;
      audio.volume = this.musicVolume;
      audio.play();

      this.backgroundMusic = audio;
    } catch (e) {
      console.error('播放背景音乐失败:', e);
    }
  }

  /**
   * 停止背景音乐
   */
  stopBackgroundMusic() {
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
      this.backgroundMusic.destroy();
      this.backgroundMusic = null;
    }
  }

  /**
   * 暂停所有音效
   */
  pauseAll() {
    this.stopAllLoopingSounds();
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
    }
  }

  /**
   * 恢复所有音效
   */
  resumeAll() {
    if (this.backgroundMusic && this.musicEnabled) {
      this.backgroundMusic.play();
    }
  }

  /**
   * 销毁音效系统
   */
  destroy() {
    this.stopAllLoopingSounds();
    this.stopBackgroundMusic();

    if (this.audioContext) {
      this.audioContext.destroy();
      this.audioContext = null;
    }
  }
}

// 创建全局单例
let soundManagerInstance = null;

export function getSoundManager() {
  if (!soundManagerInstance) {
    soundManagerInstance = new SoundManager();
  }
  return soundManagerInstance;
}

export default SoundManager;