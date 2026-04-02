/**
 * 音效管理器
 * 负责游戏中所有音效和背景音乐的播放控制
 */

class SoundManager {
  constructor() {
    this.enabled = true;
    this.bgmEnabled = true;
    this.bgmPlayer = null;
    this.soundPlayers = new Map();
    this.volume = 1.0;
    this.bgmVolume = 0.5;

    // 音效配置
    this.sounds = {
      jump: { src: 'audio/jump.mp3' },
      land: { src: 'audio/land.mp3' },
      hit: { src: 'audio/hit.mp3' },
      pop: { src: 'audio/pop.mp3' },
      pour: { src: 'audio/pour.mp3' },
      win: { src: 'audio/win.mp3' },
      lose: { src: 'audio/lose.mp3' },
      click: { src: 'audio/click.mp3' },
      charge: { src: 'audio/charge.mp3' },
    };

    // 背景音乐
    this.bgm = {
      menu: 'audio/bgm_menu.mp3',
      game: 'audio/bgm_game.mp3',
    };
  }

  // 初始化（预加载常用音效）
  init() {
    // 尝试加载设置
    try {
      const savedSettings = wx.getStorageSync('sound_settings');
      if (savedSettings) {
        this.enabled = savedSettings.enabled !== false;
        this.bgmEnabled = savedSettings.bgmEnabled !== false;
        this.volume = savedSettings.volume || 1.0;
        this.bgmVolume = savedSettings.bgmVolume || 0.5;
      }
    } catch (e) {
      console.log('Failed to load sound settings:', e);
    }
  }

  // 播放音效
  play(soundName) {
    if (!this.enabled) return;

    const soundConfig = this.sounds[soundName];
    if (!soundConfig) {
      console.warn(`Sound "${soundName}" not found`);
      return;
    }

    try {
      let player = this.soundPlayers.get(soundName);

      if (!player) {
        player = wx.createInnerAudioContext();
        player.src = soundConfig.src;
        player.volume = this.volume;
        this.soundPlayers.set(soundName, player);
      }

      player.stop();
      player.seek(0);
      player.play();
    } catch (e) {
      console.log(`Failed to play sound "${soundName}":`, e);
    }
  }

  // 播放背景音乐
  playBGM(bgmName = 'menu') {
    if (!this.bgmEnabled) return;

    const src = this.bgm[bgmName];
    if (!src) return;

    try {
      if (this.bgmPlayer) {
        this.bgmPlayer.stop();
        this.bgmPlayer.destroy();
      }

      this.bgmPlayer = wx.createInnerAudioContext();
      this.bgmPlayer.src = src;
      this.bgmPlayer.loop = true;
      this.bgmPlayer.volume = this.bgmVolume;
      this.bgmPlayer.play();
    } catch (e) {
      console.log('Failed to play BGM:', e);
    }
  }

  // 停止背景音乐
  stopBGM() {
    if (this.bgmPlayer) {
      this.bgmPlayer.stop();
    }
  }

  // 暂停背景音乐
  pauseBGM() {
    if (this.bgmPlayer) {
      this.bgmPlayer.pause();
    }
  }

  // 恢复背景音乐
  resumeBGM() {
    if (this.bgmPlayer && this.bgmEnabled) {
      this.bgmPlayer.play();
    }
  }

  // 切换音效开关
  toggleSound() {
    this.enabled = !this.enabled;
    this.saveSettings();
    return this.enabled;
  }

  // 切换背景音乐开关
  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.resumeBGM();
    } else {
      this.pauseBGM();
    }
    this.saveSettings();
    return this.bgmEnabled;
  }

  // 设置音量
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.soundPlayers.forEach(player => {
      player.volume = this.volume;
    });
    this.saveSettings();
  }

  // 设置背景音乐音量
  setBGMVolume(volume) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this.bgmPlayer) {
      this.bgmPlayer.volume = this.bgmVolume;
    }
    this.saveSettings();
  }

  // 保存设置
  saveSettings() {
    try {
      wx.setStorageSync('sound_settings', {
        enabled: this.enabled,
        bgmEnabled: this.bgmEnabled,
        volume: this.volume,
        bgmVolume: this.bgmVolume,
      });
    } catch (e) {
      console.log('Failed to save sound settings:', e);
    }
  }

  // 销毁所有音频实例
  destroy() {
    this.stopBGM();
    if (this.bgmPlayer) {
      this.bgmPlayer.destroy();
      this.bgmPlayer = null;
    }
    this.soundPlayers.forEach(player => player.destroy());
    this.soundPlayers.clear();
  }
}

// 单例导出
export const soundManager = new SoundManager();
export default soundManager;