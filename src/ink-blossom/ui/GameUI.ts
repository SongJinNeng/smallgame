/**
 * 游戏主UI - 《墨韵飞花》
 */
import { _decorator, Component, Label, Node, ProgressBar, Color } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('GameUI')
export class GameUI extends Component {
    @property(Label) scoreLabel: Label = null!;
    @property(Label) comboLabel: Label = null!;
    @property(Label) hpLabel: Label = null!;
    @property(Node) skillIcons: Node[] = [];
    
    private score: number = 0;
    private combo: number = 0;

    updateScore(score: number): void {
        this.score = score;
        if (this.scoreLabel) {
            this.scoreLabel.string = `分数: ${score}`;
        }
    }

    updateCombo(combo: number): void {
        this.combo = combo;
        if (this.comboLabel) {
            this.comboLabel.string = `连击: ${combo}`;
            // 高连击时变红
            if (combo >= 50) {
                this.comboLabel.color = new Color(255, 50, 50);
            } else if (combo >= 30) {
                this.comboLabel.color = new Color(255, 150, 0);
            } else {
                this.comboLabel.color = new Color(255, 255, 255);
            }
        }
    }

    updateHp(current: number, max: number): void {
        if (this.hpLabel) {
            this.hpLabel.string = `生命: ${'❤️'.repeat(current)}${'🖤'.repeat(max - current)}`;
        }
    }

    updateSkillCooldown(index: number, cooldown: number, ready: boolean): void {
        if (this.skillIcons[index]) {
            const icon = this.skillIcons[index];
            icon.setScale(ready ? 1 : 0.7, ready ? 1 : 0.7, 1);
        }
    }
}