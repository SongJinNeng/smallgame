/**
 * UI管理器
 * 负责游戏界面显示和交互
 */

import { _decorator, Component, Node, Label, Button, ProgressBar, tween, Vec3 } from 'cc';
import { GameState, PopupType, InkColors, LevelData, GameProgress } from '../data/GameData';
import { LevelManager } from './LevelManager';
import { AdManager } from './AdManager';

const { ccclass, property } = _decorator;

@ccclass('UIManager')
export class UIManager extends Component {
    // ==================== 首页UI ====================
    @property(Node)
    homePanel: Node | null = null;

    @property(Button)
    startButton: Button | null = null;

    @property(Button)
    settingsButton: Button | null = null;

    // ==================== 游戏UI ====================
    @property(Node)
    gamePanel: Node | null = null;

    @property(Label)
    levelLabel: Label | null = null;

    @property(Label)
    scoreLabel: Label | null = null;

    @property(Label)
    timerLabel: Label | null = null;

    @property(Label)
    dewDropsLabel: Label | null = null;

    @property(ProgressBar)
    timerBar: ProgressBar | null = null;

    @property(Button)
    pauseButton: Button | null = null;

    @property(Button)
    resetButton: Button | null = null;

    @property(Button)
    homeButton: Button | null = null;

    // ==================== 弹窗UI ====================
    @property(Node)
    popupPanel: Node | null = null;

    @property(Node)
    successPopup: Node | null = null;

    @property(Node)
    failedPopup: Node | null = null;

    @property(Node)
    pausePopup: Node | null = null;

    @property(Label)
    popupTitleLabel: Label | null = null;

    @property(Label)
    popupMessageLabel: Label | null = null;

    @property(Label)
    popupScoreLabel: Label | null = null;

    @property(Button)
    nextLevelButton: Button | null = null;

    @property(Button)
    retryButton: Button | null = null;

    @property(Button)
    reviveButton: Button | null = null;

    @property(Button)
    closeButton: Button | null = null;

    // ==================== 设置UI ====================
    @property(Node)
    settingsPanel: Node | null = null;

    // ==================== 状态 ====================
    private currentScore: number = 0;
    private currentDewDrops: number = 0;
    private currentTime: number = 0;
    private maxTime: number = 30;
    private currentPopup: PopupType | null = null;

    /** 回调函数 */
    private callbacks: {
        onStart?: () => void;
        onPause?: () => void;
        onResume?: () => void;
        onReset?: () => void;
        onHome?: () => void;
        onNextLevel?: () => void;
        onRetry?: () => void;
        onRevive?: () => void;
    } = {};

    /** 单例实例 */
    private static _instance: UIManager | null = null;

    public static get instance(): UIManager {
        return UIManager._instance!;
    }

    onLoad() {
        if (UIManager._instance) {
            this.destroy();
            return;
        }
        UIManager._instance = this;
    }

    onDestroy() {
        if (UIManager._instance === this) {
            UIManager._instance = null;
        }
    }

    start() {
        this.registerButtonEvents();
        this.showHomePanel();
    }

    /**
     * 注册按钮事件
     */
    private registerButtonEvents(): void {
        // 首页按钮
        this.startButton?.node.on(Button.EventType.CLICK, this.onStartClick, this);
        this.settingsButton?.node.on(Button.EventType.CLICK, this.onSettingsClick, this);

        // 游戏按钮
        this.pauseButton?.node.on(Button.EventType.CLICK, this.onPauseClick, this);
        this.resetButton?.node.on(Button.EventType.CLICK, this.onResetClick, this);
        this.homeButton?.node.on(Button.EventType.CLICK, this.onHomeClick, this);

        // 弹窗按钮
        this.nextLevelButton?.node.on(Button.EventType.CLICK, this.onNextLevelClick, this);
        this.retryButton?.node.on(Button.EventType.CLICK, this.onRetryClick, this);
        this.reviveButton?.node.on(Button.EventType.CLICK, this.onReviveClick, this);
        this.closeButton?.node.on(Button.EventType.CLICK, this.onClosePopupClick, this);
    }

    /**
     * 设置回调函数
     */
    public setCallbacks(callbacks: {
        onStart?: () => void;
        onPause?: () => void;
        onResume?: () => void;
        onReset?: () => void;
        onHome?: () => void;
        onNextLevel?: () => void;
        onRetry?: () => void;
        onRevive?: () => void;
    }): void {
        this.callbacks = callbacks;
    }

    // ==================== 面板显示控制 ====================

    /**
     * 显示首页面板
     */
    public showHomePanel(): void {
        this.homePanel && (this.homePanel.active = true);
        this.gamePanel && (this.gamePanel.active = false);
        this.popupPanel && (this.popupPanel.active = false);
        this.settingsPanel && (this.settingsPanel.active = false);
    }

    /**
     * 显示游戏面板
     */
    public showGamePanel(): void {
        this.homePanel && (this.homePanel.active = false);
        this.gamePanel && (this.gamePanel.active = true);
        this.popupPanel && (this.popupPanel.active = false);
        this.settingsPanel && (this.settingsPanel.active = false);
    }

    /**
     * 显示设置面板
     */
    public showSettingsPanel(): void {
        this.settingsPanel && (this.settingsPanel.active = true);
    }

    /**
     * 隐藏设置面板
     */
    public hideSettingsPanel(): void {
        this.settingsPanel && (this.settingsPanel.active = false);
    }

    // ==================== 游戏UI更新 ====================

    /**
     * 初始化游戏UI
     */
    public initGameUI(levelData: LevelData): void {
        this.currentScore = 0;
        this.currentDewDrops = 0;
        this.currentTime = levelData.timeLimit;
        this.maxTime = levelData.timeLimit;

        this.updateLevelDisplay(levelData.id, levelData.name);
        this.updateScoreDisplay(0);
        this.updateDewDropsDisplay(0);
        this.updateTimerDisplay(this.currentTime, this.maxTime);
    }

    /**
     * 更新关卡显示
     */
    public updateLevelDisplay(levelId: number, levelName: string): void {
        if (this.levelLabel) {
            this.levelLabel.string = `第${levelId}关 ${levelName}`;
        }
    }

    /**
     * 更新分数显示
     */
    public updateScoreDisplay(score: number): void {
        this.currentScore = score;
        if (this.scoreLabel) {
            this.scoreLabel.string = `分数: ${score}`;
        }
    }

    /**
     * 更新露珠收集显示
     */
    public updateDewDropsDisplay(count: number): void {
        this.currentDewDrops = count;
        if (this.dewDropsLabel) {
            this.dewDropsLabel.string = `露珠: ${count}`;
        }
    }

    /**
     * 更新计时器显示
     */
    public updateTimerDisplay(current: number, max: number): void {
        this.currentTime = current;
        this.maxTime = max;

        if (this.timerLabel) {
            this.timerLabel.string = `${Math.ceil(current)}秒`;
        }

        if (this.timerBar) {
            this.timerBar.progress = current / max;

            // 时间紧迫时变红
            if (current / max < 0.3) {
                // 可以添加颜色变化效果
            }
        }
    }

    /**
     * 添加分数
     */
    public addScore(points: number): void {
        this.updateScoreDisplay(this.currentScore + points);
    }

    /**
     * 添加露珠
     */
    public addDewDrop(): void {
        this.updateDewDropsDisplay(this.currentDewDrops + 1);
    }

    /**
     * 获取当前分数
     */
    public getScore(): number {
        return this.currentScore;
    }

    /**
     * 获取当前露珠数
     */
    public getDewDrops(): number {
        return this.currentDewDrops;
    }

    // ==================== 弹窗控制 ====================

    /**
     * 显示弹窗
     */
    public showPopup(type: PopupType, data?: { score?: number; message?: string }): void {
        this.currentPopup = type;
        this.popupPanel && (this.popupPanel.active = true);

        // 隐藏所有弹窗
        this.successPopup && (this.successPopup.active = false);
        this.failedPopup && (this.failedPopup.active = false);
        this.pausePopup && (this.pausePopup.active = false);

        // 根据类型显示对应弹窗
        switch (type) {
            case PopupType.Success:
                this.successPopup && (this.successPopup.active = true);
                this.popupTitleLabel && (this.popupTitleLabel.string = '恭喜通关!');
                this.popupScoreLabel && (this.popupScoreLabel.string = `得分: ${data?.score || 0}`);
                this.nextLevelButton && (this.nextLevelButton.node.active = true);
                this.retryButton && (this.retryButton.node.active = false);
                this.reviveButton && (this.reviveButton.node.active = false);
                break;

            case PopupType.Failed:
                this.failedPopup && (this.failedPopup.active = true);
                this.popupTitleLabel && (this.popupTitleLabel.string = '墨已干涸');
                this.popupMessageLabel && (this.popupMessageLabel.string = data?.message || '请再试一次');
                this.nextLevelButton && (this.nextLevelButton.node.active = false);
                this.retryButton && (this.retryButton.node.active = true);

                // 检查是否可以复活
                const canRevive = AdManager.instance?.canRevive() || false;
                this.reviveButton && (this.reviveButton.node.active = canRevive);
                break;

            case PopupType.Pause:
                this.pausePopup && (this.pausePopup.active = true);
                this.popupTitleLabel && (this.popupTitleLabel.string = '游戏暂停');
                this.nextLevelButton && (this.nextLevelButton.node.active = false);
                this.retryButton && (this.retryButton.node.active = false);
                this.reviveButton && (this.reviveButton.node.active = false);
                break;

            case PopupType.Revive:
                this.failedPopup && (this.failedPopup.active = true);
                this.popupTitleLabel && (this.popupTitleLabel.string = '观看视频复活');
                this.popupMessageLabel && (this.popupMessageLabel.string = '观看视频可继续游戏');
                break;
        }

        // 弹窗动画
        this.playPopupAnimation();
    }

    /**
     * 隐藏弹窗
     */
    public hidePopup(): void {
        this.popupPanel && (this.popupPanel.active = false);
        this.currentPopup = null;
    }

    /**
     * 弹窗动画
     */
    private playPopupAnimation(): void {
        if (!this.popupPanel) return;

        const popup = this.popupPanel.children[0];
        if (!popup) return;

        popup.setScale(new Vec3(0.5, 0.5, 1));
        tween(popup)
            .to(0.2, { scale: new Vec3(1.1, 1.1, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    // ==================== 按钮点击事件 ====================

    private onStartClick(): void {
        console.log('Start button clicked');
        if (this.callbacks.onStart) {
            this.callbacks.onStart();
        }
    }

    private onSettingsClick(): void {
        console.log('Settings button clicked');
        this.showSettingsPanel();
    }

    private onPauseClick(): void {
        console.log('Pause button clicked');
        if (this.callbacks.onPause) {
            this.callbacks.onPause();
        }
    }

    private onResetClick(): void {
        console.log('Reset button clicked');
        if (this.callbacks.onReset) {
            this.callbacks.onReset();
        }
    }

    private onHomeClick(): void {
        console.log('Home button clicked');
        if (this.callbacks.onHome) {
            this.callbacks.onHome();
        }
    }

    private onNextLevelClick(): void {
        console.log('Next level button clicked');
        this.hidePopup();
        if (this.callbacks.onNextLevel) {
            this.callbacks.onNextLevel();
        }
    }

    private onRetryClick(): void {
        console.log('Retry button clicked');
        this.hidePopup();
        if (this.callbacks.onRetry) {
            this.callbacks.onRetry();
        }
    }

    private onReviveClick(): void {
        console.log('Revive button clicked');
        this.hidePopup();

        // 展示激励视频广告
        AdManager.instance?.showRewardedVideoAd({
            onClose: (isEnded) => {
                if (isEnded) {
                    AdManager.instance?.useRevive();
                    if (this.callbacks.onRevive) {
                        this.callbacks.onRevive();
                    }
                }
            },
            onError: (err) => {
                console.error('Failed to show rewarded video:', err);
                // 显示错误提示
                this.showToast('广告加载失败，请稍后重试');
            },
        });
    }

    private onClosePopupClick(): void {
        console.log('Close popup button clicked');
        if (this.currentPopup === PopupType.Pause) {
            if (this.callbacks.onResume) {
                this.callbacks.onResume();
            }
        }
        this.hidePopup();
    }

    // ==================== 工具方法 ====================

    /**
     * 显示Toast提示
     */
    public showToast(message: string, duration: number = 2000): void {
        // 微信小游戏Toast
        if (typeof wx !== 'undefined') {
            wx.showToast({
                title: message,
                icon: 'none',
                duration: duration,
            });
        } else {
            // 浏览器环境模拟
            console.log(`Toast: ${message}`);
        }
    }

    /**
     * 显示加载中
     */
    public showLoading(message: string = '加载中...'): void {
        if (typeof wx !== 'undefined') {
            wx.showLoading({ title: message });
        } else {
            console.log(`Loading: ${message}`);
        }
    }

    /**
     * 隐藏加载中
     */
    public hideLoading(): void {
        if (typeof wx !== 'undefined') {
            wx.hideLoading();
        }
    }

    /**
     * 振动反馈
     */
    public vibrateShort(): void {
        if (typeof wx !== 'undefined') {
            wx.vibrateShort({ type: 'light' });
        }
    }

    public vibrateLong(): void {
        if (typeof wx !== 'undefined') {
            wx.vibrateLong();
        }
    }
}