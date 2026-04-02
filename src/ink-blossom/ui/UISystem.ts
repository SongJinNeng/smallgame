/**
 * 优化的游戏 UI 系统 - 《墨韵飞花》
 * 包含主菜单、关卡选择、游戏内 HUD、结果界面
 */

import { _decorator, Component, Label, Node, ProgressBar, Color, Button } from 'cc';

const { ccclass, property } = _decorator;

// ========== 主菜单 UI ==========
@ccclass('MainMenuUI')
export class MainMenuUI extends Component {
    @property(Node) titleNode: Node = null!;
    @property(Button) startButton: Button = null!;
    @property(Button) settingsButton: Button = null!;
    @property(Button) aboutButton: Button = null!;

    private onStartGame: () => void = () => {};
    private onSettings: () => void = () => {};
    private onAbout: () => void = () => {};

    onLoad(): void {
        this.setupButtons();
        this.playTitleAnimation();
    }

    private setupButtons(): void {
        if (this.startButton) {
            this.startButton.node.on('click', () => this.onStartGame());
        }
        if (this.settingsButton) {
            this.settingsButton.node.on('click', () => this.onSettings());
        }
        if (this.aboutButton) {
            this.aboutButton.node.on('click', () => this.onAbout());
        }
    }

    private playTitleAnimation(): void {
        // 标题淡入动画
        if (this.titleNode) {
            this.titleNode.opacity = 0;
            // 这里应该使用 Cocos 的 tween 动画
        }
    }

    setCallbacks(onStart: () => void, onSettings: () => void, onAbout: () => void): void {
        this.onStartGame = onStart;
        this.onSettings = onSettings;
        this.onAbout = onAbout;
    }
}

// ========== 关卡选择 UI ==========
@ccclass('LevelSelectUI')
export class LevelSelectUI extends Component {
    @property(Node) chapterContainer: Node = null!;
    @property(Node) levelContainer: Node = null!;
    @property(Label) chapterLabel: Label = null!;
    @property(Button) backButton: Button = null!;

    private selectedChapter: number = 1;
    private onLevelSelected: (chapter: number, level: number) => void = () => {};

    onLoad(): void {
        this.setupBackButton();
        this.displayChapters();
    }

    private setupBackButton(): void {
        if (this.backButton) {
            this.backButton.node.on('click', () => this.goBack());
        }
    }

    private displayChapters(): void {
        // 显示 7 个章节
        for (let i = 1; i <= 7; i++) {
            this.createChapterButton(i);
        }
    }

    private createChapterButton(chapter: number): void {
        // 创建章节按钮
        const button = new Node(`Chapter${chapter}`);
        button.on('click', () => this.selectChapter(chapter));
        if (this.chapterContainer) {
            this.chapterContainer.addChild(button);
        }
    }

    private selectChapter(chapter: number): void {
        this.selectedChapter = chapter;
        if (this.chapterLabel) {
            this.chapterLabel.string = `第 ${chapter} 章`;
        }
        this.displayLevels(chapter);
    }

    private displayLevels(chapter: number): void {
        // 清空旧的关卡按钮
        this.levelContainer?.removeAllChildren();

        // 每章 2 个关卡
        const startLevel = (chapter - 1) * 2 + 1;
        for (let i = 0; i < 2; i++) {
            const level = startLevel + i;
            this.createLevelButton(chapter, level);
        }
    }

    private createLevelButton(chapter: number, level: number): void {
        const button = new Node(`Level${level}`);
        button.on('click', () => {
            this.onLevelSelected(chapter, level);
        });
        if (this.levelContainer) {
            this.levelContainer.addChild(button);
        }
    }

    private goBack(): void {
        this.node.active = false;
    }

    setOnLevelSelected(callback: (chapter: number, level: number) => void): void {
        this.onLevelSelected = callback;
    }
}

// ========== 游戏内 HUD ==========
@ccclass('GameHUD')
export class GameHUD extends Component {
    @property(Label) scoreLabel: Label = null!;
    @property(Label) comboLabel: Label = null!;
    @property(Label) hpLabel: Label = null!;
    @property(Label) timeLabel: Label = null!;
    @property(Node) skillIcons: Node[] = [];
    @property(ProgressBar) hpBar: ProgressBar = null!;

    private score: number = 0;
    private combo: number = 0;
    private timeLeft: number = 60;

    // ========== 分数更新 ==========
    updateScore(score: number): void {
        this.score = score;
        if (this.scoreLabel) {
            this.scoreLabel.string = `${score}`;
            this.scoreLabel.color = new Color(255, 215, 0); // 金色
        }
    }

    // ========== 连击更新 ==========
    updateCombo(combo: number): void {
        this.combo = combo;
        if (this.comboLabel) {
            this.comboLabel.string = `${combo}x`;
            
            // 根据连击数改变颜色
            if (combo >= 100) {
                this.comboLabel.color = new Color(255, 0, 255); // 紫色
            } else if (combo >= 50) {
                this.comboLabel.color = new Color(255, 50, 50); // 红色
            } else if (combo >= 30) {
                this.comboLabel.color = new Color(255, 150, 0); // 橙色
            } else if (combo >= 10) {
                this.comboLabel.color = new Color(255, 255, 0); // 黄色
            } else {
                this.comboLabel.color = new Color(255, 255, 255); // 白色
            }
        }
    }

    // ========== 生命值更新 ==========
    updateHp(current: number, max: number): void {
        if (this.hpLabel) {
            this.hpLabel.string = `${current}/${max}`;
        }
        
        if (this.hpBar) {
            this.hpBar.progress = current / max;
            
            // 根据血量改变颜色
            if (current / max > 0.5) {
                this.hpBar.node.color = new Color(0, 255, 0); // 绿色
            } else if (current / max > 0.25) {
                this.hpBar.node.color = new Color(255, 255, 0); // 黄色
            } else {
                this.hpBar.node.color = new Color(255, 0, 0); // 红色
            }
        }
    }

    // ========== 时间更新 ==========
    updateTime(timeLeft: number): void {
        this.timeLeft = timeLeft;
        if (this.timeLabel) {
            const minutes = Math.floor(timeLeft / 60);
            const seconds = Math.floor(timeLeft % 60);
            this.timeLabel.string = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            
            // 时间不足 10 秒时变红
            if (timeLeft < 10) {
                this.timeLabel.color = new Color(255, 0, 0);
            } else {
                this.timeLabel.color = new Color(255, 255, 255);
            }
        }
    }

    // ========== 技能冷却更新 ==========
    updateSkillCooldown(index: number, cooldown: number, maxCooldown: number): void {
        if (this.skillIcons[index]) {
            const icon = this.skillIcons[index];
            const ready = cooldown <= 0;
            
            // 改变透明度表示冷却状态
            icon.opacity = ready ? 255 : 128;
            
            // 改变缩放表示就绪状态
            icon.setScale(ready ? 1 : 0.8, ready ? 1 : 0.8, 1);
        }
    }

    // ========== 显示伤害数字 ==========
    showDamageNumber(x: number, y: number, damage: number): void {
        // 创建伤害数字浮动效果
        const damageLabel = new Node('DamageNumber');
        const label = damageLabel.addComponent(Label);
        label.string = `-${damage}`;
        label.color = new Color(255, 0, 0);
        
        damageLabel.setPosition(x, y, 0);
        this.node.addChild(damageLabel);
        
        // 2 秒后移除
        setTimeout(() => damageLabel.destroy(), 2000);
    }

    // ========== 显示获得物品 ==========
    showItemPickup(itemName: string): void {
        const itemLabel = new Node('ItemPickup');
        const label = itemLabel.addComponent(Label);
        label.string = `获得: ${itemName}`;
        label.color = new Color(0, 255, 0);
        
        itemLabel.setPosition(0, 100, 0);
        this.node.addChild(itemLabel);
        
        // 2 秒后移除
        setTimeout(() => itemLabel.destroy(), 2000);
    }
}

// ========== 结果界面 UI ==========
@ccclass('ResultUI')
export class ResultUI extends Component {
    @property(Label) resultLabel: Label = null!;
    @property(Label) scoreLabel: Label = null!;
    @property(Label) comboLabel: Label = null!;
    @property(Button) retryButton: Button = null!;
    @property(Button) menuButton: Button = null!;

    private onRetry: () => void = () => {};
    private onMenu: () => void = () => {};

    onLoad(): void {
        this.setupButtons();
    }

    private setupButtons(): void {
        if (this.retryButton) {
            this.retryButton.node.on('click', () => this.onRetry());
        }
        if (this.menuButton) {
            this.menuButton.node.on('click', () => this.onMenu());
        }
    }

    showResult(isWin: boolean, score: number, combo: number): void {
        if (this.resultLabel) {
            this.resultLabel.string = isWin ? '胜利!' : '失败!';
            this.resultLabel.color = isWin ? new Color(0, 255, 0) : new Color(255, 0, 0);
        }

        if (this.scoreLabel) {
            this.scoreLabel.string = `分数: ${score}`;
        }

        if (this.comboLabel) {
            this.comboLabel.string = `最高连击: ${combo}x`;
        }
    }

    setCallbacks(onRetry: () => void, onMenu: () => void): void {
        this.onRetry = onRetry;
        this.onMenu = onMenu;
    }
}

// ========== 设置菜单 UI ==========
@ccclass('SettingsUI')
export class SettingsUI extends Component {
    @property(Label) volumeLabel: Label = null!;
    @property(Label) difficultyLabel: Label = null!;
    @property(Button) backButton: Button = null!;

    private volume: number = 100;
    private difficulty: number = 1; // 1-5

    onLoad(): void {
        this.setupButtons();
        this.updateDisplay();
    }

    private setupButtons(): void {
        if (this.backButton) {
            this.backButton.node.on('click', () => this.goBack());
        }
    }

    private updateDisplay(): void {
        if (this.volumeLabel) {
            this.volumeLabel.string = `音量: ${this.volume}%`;
        }
        if (this.difficultyLabel) {
            this.difficultyLabel.string = `难度: ${'⭐'.repeat(this.difficulty)}`;
        }
    }

    setVolume(volume: number): void {
        this.volume = Math.max(0, Math.min(100, volume));
        this.updateDisplay();
    }

    setDifficulty(difficulty: number): void {
        this.difficulty = Math.max(1, Math.min(5, difficulty));
        this.updateDisplay();
    }

    private goBack(): void {
        this.node.active = false;
    }
}
