/**
 * 弹窗UI组件
 */

import { _decorator, Component, Node, Button, Label, tween, Vec3 } from 'cc';
import { PopupType } from '../data/GameData';
import { GameManager } from '../managers/GameManager';
import { AdManager } from '../managers/AdManager';

const { ccclass, property } = _decorator;

@ccclass('PopupUI')
export class PopupUI extends Component {
    @property(Node)
    popupContainer: Node | null = null;

    @property(Node)
    successPopup: Node | null = null;

    @property(Node)
    failedPopup: Node | null = null;

    @property(Node)
    pausePopup: Node | null = null;

    @property(Label)
    titleLabel: Label | null = null;

    @property(Label)
    messageLabel: Label | null = null;

    @property(Label)
    scoreLabel: Label | null = null;

    @property(Button)
    nextLevelButton: Button | null = null;

    @property(Button)
    retryButton: Button | null = null;

    @property(Button)
    reviveButton: Button | null = null;

    @property(Button)
    closeButton: Button | null = null;

    private currentType: PopupType | null = null;

    start() {
        this.registerEvents();
        this.hide();
    }

    private registerEvents(): void {
        this.nextLevelButton?.node.on(Button.EventType.CLICK, this.onNextLevel, this);
        this.retryButton?.node.on(Button.EventType.CLICK, this.onRetry, this);
        this.reviveButton?.node.on(Button.EventType.CLICK, this.onRevive, this);
        this.closeButton?.node.on(Button.EventType.CLICK, this.onClose, this);
    }

    /**
     * 显示弹窗
     */
    public show(type: PopupType, data?: { title?: string; message?: string; score?: number }): void {
        this.currentType = type;
        this.node.active = true;

        // 隐藏所有弹窗
        this.successPopup && (this.successPopup.active = false);
        this.failedPopup && (this.failedPopup.active = false);
        this.pausePopup && (this.pausePopup.active = false);

        // 设置内容
        if (data?.title && this.titleLabel) {
            this.titleLabel.string = data.title;
        }
        if (data?.message && this.messageLabel) {
            this.messageLabel.string = data.message;
        }
        if (data?.score !== undefined && this.scoreLabel) {
            this.scoreLabel.string = `得分: ${data.score}`;
        }

        // 根据类型显示对应弹窗
        switch (type) {
            case PopupType.Success:
                this.successPopup && (this.successPopup.active = true);
                this.nextLevelButton && (this.nextLevelButton.node.active = true);
                this.retryButton && (this.retryButton.node.active = false);
                this.reviveButton && (this.reviveButton.node.active = false);
                break;

            case PopupType.Failed:
                this.failedPopup && (this.failedPopup.active = true);
                this.nextLevelButton && (this.nextLevelButton.node.active = false);
                this.retryButton && (this.retryButton.node.active = true);
                // 检查是否可以复活
                const canRevive = AdManager.instance?.canRevive() || false;
                this.reviveButton && (this.reviveButton.node.active = canRevive);
                break;

            case PopupType.Pause:
                this.pausePopup && (this.pausePopup.active = true);
                this.nextLevelButton && (this.nextLevelButton.node.active = false);
                this.retryButton && (this.retryButton.node.active = false);
                this.reviveButton && (this.reviveButton.node.active = false);
                break;
        }

        // 播放动画
        this.playShowAnimation();
    }

    /**
     * 隐藏弹窗
     */
    public hide(): void {
        this.node.active = false;
        this.currentType = null;
    }

    /**
     * 显示动画
     */
    private playShowAnimation(): void {
        if (!this.popupContainer) return;

        this.popupContainer.setScale(new Vec3(0.5, 0.5, 1));
        tween(this.popupContainer)
            .to(0.15, { scale: new Vec3(1.1, 1.1, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    // ==================== 按钮事件 ====================

    private onNextLevel(): void {
        this.hide();
        GameManager.instance?.nextLevel();
    }

    private onRetry(): void {
        this.hide();
        GameManager.instance?.retryLevel();
    }

    private onRevive(): void {
        // 显示激励视频广告
        AdManager.instance?.showRewardedVideoAd({
            onClose: (isEnded) => {
                if (isEnded) {
                    AdManager.instance?.useRevive();
                    this.hide();
                    GameManager.instance?.revive();
                }
            },
            onError: () => {
                console.error('Failed to show rewarded video');
            },
        });
    }

    private onClose(): void {
        if (this.currentType === PopupType.Pause) {
            GameManager.instance?.resumeGame();
        }
        this.hide();
    }
}