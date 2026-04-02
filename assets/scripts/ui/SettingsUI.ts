/**
 * 设置UI组件
 */

import { _decorator, Component, Node, Button, Slider, Toggle } from 'cc';
import { SoundManager } from '../managers/SoundManager';

const { ccclass, property } = _decorator;

@ccclass('SettingsUI')
export class SettingsUI extends Component {
    @property(Toggle)
    soundToggle: Toggle | null = null;

    @property(Toggle)
    musicToggle: Toggle | null = null;

    @property(Slider)
    soundSlider: Slider | null = null;

    @property(Slider)
    musicSlider: Slider | null = null;

    @property(Button)
    closeButton: Button | null = null;

    @property(Button)
    removeAdsButton: Button | null = null;

    start() {
        this.registerEvents();
        this.loadSettings();
    }

    private registerEvents(): void {
        this.soundToggle?.node.on('toggle', this.onSoundToggle, this);
        this.musicToggle?.node.on('toggle', this.onMusicToggle, this);
        this.soundSlider?.node.on('slide', this.onSoundSlider, this);
        this.musicSlider?.node.on('slide', this.onMusicSlider, this);
        this.closeButton?.node.on(Button.EventType.CLICK, this.onClose, this);
        this.removeAdsButton?.node.on(Button.EventType.CLICK, this.onRemoveAds, this);
    }

    private loadSettings(): void {
        if (this.soundToggle) {
            this.soundToggle.isChecked = SoundManager.instance?.isSoundEnabled() ?? true;
        }
        if (this.musicToggle) {
            this.musicToggle.isChecked = SoundManager.instance?.isMusicEnabled() ?? true;
        }
        if (this.soundSlider) {
            this.soundSlider.progress = SoundManager.instance?.getSoundVolume() ?? 1;
        }
        if (this.musicSlider) {
            this.musicSlider.progress = SoundManager.instance?.getMusicVolume() ?? 0.8;
        }
    }

    private onSoundToggle(toggle: Toggle): void {
        SoundManager.instance?.setSoundEnabled(toggle.isChecked);
    }

    private onMusicToggle(toggle: Toggle): void {
        SoundManager.instance?.setMusicEnabled(toggle.isChecked);
    }

    private onSoundSlider(slider: Slider): void {
        SoundManager.instance?.setSoundVolume(slider.progress);
    }

    private onMusicSlider(slider: Slider): void {
        SoundManager.instance?.setMusicVolume(slider.progress);
    }

    private onClose(): void {
        this.node.active = false;
    }

    private onRemoveAds(): void {
        // 预留内购功能
        console.log('Remove ads clicked - IAP not implemented yet');

        // 微信小游戏内购提示
        if (typeof wx !== 'undefined') {
            wx.showModal({
                title: '移除广告',
                content: '此功能暂未开放，敬请期待！',
                showCancel: false,
            });
        }
    }

    public show(): void {
        this.node.active = true;
        this.loadSettings();
    }

    public hide(): void {
        this.node.active = false;
    }
}