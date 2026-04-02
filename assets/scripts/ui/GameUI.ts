/**
 * 游戏界面UI组件
 */

import { _decorator, Component, Node, Button, Label, ProgressBar } from 'cc';
import { GameManager } from '../managers/GameManager';

const { ccclass, property } = _decorator;

@ccclass('GameUI')
export class GameUI extends Component {
    @property(Label)
    levelLabel: Label | null = null;

    @property(Label)
    timerLabel: Label | null = null;

    @property(Label)
    scoreLabel: Label | null = null;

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

    start() {
        this.registerEvents();
    }

    private registerEvents(): void {
        this.pauseButton?.node.on(Button.EventType.CLICK, this.onPauseClick, this);
        this.resetButton?.node.on(Button.EventType.CLICK, this.onResetClick, this);
        this.homeButton?.node.on(Button.EventType.CLICK, this.onHomeClick, this);
    }

    private onPauseClick(): void {
        GameManager.instance?.pauseGame();
    }

    private onResetClick(): void {
        GameManager.instance?.resetLevel();
    }

    private onHomeClick(): void {
        GameManager.instance?.showHome();
    }

    /**
     * 更新关卡显示
     */
    public updateLevel(id: number, name: string): void {
        if (this.levelLabel) {
            this.levelLabel.string = `第${id}关 ${name}`;
        }
    }

    /**
     * 更新计时器
     */
    public updateTimer(current: number, max: number): void {
        if (this.timerLabel) {
            this.timerLabel.string = `${Math.ceil(current)}秒`;
        }
        if (this.timerBar) {
            this.timerBar.progress = current / max;
        }
    }

    /**
     * 更新分数
     */
    public updateScore(score: number): void {
        if (this.scoreLabel) {
            this.scoreLabel.string = `分数: ${score}`;
        }
    }

    /**
     * 更新露珠数
     */
    public updateDewDrops(count: number): void {
        if (this.dewDropsLabel) {
            this.dewDropsLabel.string = `露珠: ${count}`;
        }
    }
}