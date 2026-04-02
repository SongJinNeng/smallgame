/**
 * 结算界面 - 《墨韵飞花》
 */
import { _decorator, Component, Label, Node, Button } from 'cc';

@ccclass('ResultUI')
export class ResultUI extends Component {
    @property(Label) scoreLabel: Label = null!;
    @property(Label) comboLabel: Label = null!;
    @property(Label) rankLabel: Label = null!;
    @property(Node) starNodes: Node[] = [];
    @property(Button) retryButton: Button = null!;
    @property(Button) shareButton: Button = null!;

    show(score: number, maxCombo: number, isWin: boolean): void {
        this.node.active = true;
        
        if (this.scoreLabel) {
            this.scoreLabel.string = `得分: ${score}`;
        }
        if (this.comboLabel) {
            this.comboLabel.string = `最高连击: ${maxCombo}`;
        }

        // 评级
        let rank = 'C';
        let stars = 1;
        if (score >= 10000) { rank = 'S'; stars = 3; }
        else if (score >= 5000) { rank = 'A'; stars = 2; }
        else if (score >= 2000) { rank = 'B'; stars = 1; }

        if (this.rankLabel) {
            this.rankLabel.string = isWin ? `评级: ${rank}` : '挑战失败';
        }

        // 星星显示
        for (let i = 0; i < this.starNodes.length; i++) {
            if (this.starNodes[i]) {
                this.starNodes[i].active = i < stars && isWin;
            }
        }
    }

    hide(): void {
        this.node.active = false;
    }
}