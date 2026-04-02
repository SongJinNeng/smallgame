/**
 * 音效管理器
 * 负责游戏音效和背景音乐管理
 */

import { _decorator, Component, AudioSource, AudioClip, resources, Node } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('SoundManager')
export class SoundManager extends Component {
    /** 音效开关 */
    private soundEnabled: boolean = true;

    /** 音乐开关 */
    private musicEnabled: boolean = true;

    /** 音效音量 */
    private soundVolume: number = 1.0;

    /** 音乐音量 */
    private musicVolume: number = 0.8;

    /** 背景音乐音源 */
    @property(AudioSource)
    bgmSource: AudioSource | null = null;

    /** 音效音源 */
    @property(AudioSource)
    sfxSource: AudioSource | null = null;

    /** 存储键 */
    private readonly SOUND_KEY = 'ink_escape_sound';

    /** 单例实例 */
    private static _instance: SoundManager | null = null;

    public static get instance(): SoundManager {
        return SoundManager._instance!;
    }

    onLoad() {
        if (SoundManager._instance) {
            this.destroy();
            return;
        }
        SoundManager._instance = this;

        // 保持节点不销毁
        // director.addPersistRootNode(this.node);

        // 加载设置
        this.loadSettings();
    }

    onDestroy() {
        if (SoundManager._instance === this) {
            SoundManager._instance = null;
        }
    }

    /**
     * 加载设置
     */
    private loadSettings(): void {
        try {
            let data: string | null = null;

            if (typeof wx !== 'undefined') {
                data = wx.getStorageSync(this.SOUND_KEY);
            } else {
                data = localStorage.getItem(this.SOUND_KEY);
            }

            if (data) {
                const settings = JSON.parse(data);
                this.soundEnabled = settings.sound ?? true;
                this.musicEnabled = settings.music ?? true;
                this.soundVolume = settings.soundVolume ?? 1.0;
                this.musicVolume = settings.musicVolume ?? 0.8;
            }
        } catch (e) {
            console.error('Failed to load sound settings:', e);
        }
    }

    /**
     * 保存设置
     */
    private saveSettings(): void {
        try {
            const data = JSON.stringify({
                sound: this.soundEnabled,
                music: this.musicEnabled,
                soundVolume: this.soundVolume,
                musicVolume: this.musicVolume,
            });

            if (typeof wx !== 'undefined') {
                wx.setStorageSync(this.SOUND_KEY, data);
            } else {
                localStorage.setItem(this.SOUND_KEY, data);
            }
        } catch (e) {
            console.error('Failed to save sound settings:', e);
        }
    }

    // ==================== 背景音乐 ====================

    /**
     * 播放背景音乐
     */
    public playBGM(clip: AudioClip | null = null): void {
        if (!this.musicEnabled || !this.bgmSource) return;

        if (clip) {
            this.bgmSource.clip = clip;
        }

        this.bgmSource.volume = this.musicVolume;
        this.bgmSource.play();
    }

    /**
     * 停止背景音乐
     */
    public stopBGM(): void {
        if (this.bgmSource) {
            this.bgmSource.stop();
        }
    }

    /**
     * 暂停背景音乐
     */
    public pauseBGM(): void {
        if (this.bgmSource) {
            this.bgmSource.pause();
        }
    }

    /**
     * 恢复背景音乐
     */
    public resumeBGM(): void {
        if (this.bgmSource && this.musicEnabled) {
            this.bgmSource.play();
        }
    }

    // ==================== 音效 ====================

    /**
     * 播放音效
     */
    public playSFX(clip: AudioClip | null): void {
        if (!this.soundEnabled || !this.sfxSource || !clip) return;

        this.sfxSource.playOneShot(clip, this.soundVolume);
    }

    /**
     * 播放点击音效
     */
    public playClick(): void {
        // 预留：加载并播放点击音效
        // resources.load('sounds/click', AudioClip, (err, clip) => {
        //     this.playSFX(clip);
        // });
    }

    /**
     * 播放成功音效
     */
    public playSuccess(): void {
        // 预留
    }

    /**
     * 播放失败音效
     */
    public playFail(): void {
        // 预留
    }

    /**
     * 播放收集音效
     */
    public playCollect(): void {
        // 预留
    }

    // ==================== 设置 ====================

    /**
     * 设置音效开关
     */
    public setSoundEnabled(enabled: boolean): void {
        this.soundEnabled = enabled;
        this.saveSettings();
    }

    /**
     * 设置音乐开关
     */
    public setMusicEnabled(enabled: boolean): void {
        this.musicEnabled = enabled;

        if (enabled) {
            this.resumeBGM();
        } else {
            this.pauseBGM();
        }

        this.saveSettings();
    }

    /**
     * 设置音效音量
     */
    public setSoundVolume(volume: number): void {
        this.soundVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }

    /**
     * 设置音乐音量
     */
    public setMusicVolume(volume: number): void {
        this.musicVolume = Math.max(0, Math.min(1, volume));

        if (this.bgmSource) {
            this.bgmSource.volume = this.musicVolume;
        }

        this.saveSettings();
    }

    /**
     * 获取音效开关
     */
    public isSoundEnabled(): boolean {
        return this.soundEnabled;
    }

    /**
     * 获取音乐开关
     */
    public isMusicEnabled(): boolean {
        return this.musicEnabled;
    }

    /**
     * 获取音效音量
     */
    public getSoundVolume(): number {
        return this.soundVolume;
    }

    /**
     * 获取音乐音量
     */
    public getMusicVolume(): number {
        return this.musicVolume;
    }
}