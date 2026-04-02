/**
 * 关卡选择界面 - 《墨韵飞花》
 */
import { _decorator, Component, Node, Label, Button } from 'cc';

interface LevelData {
    id: number;
    name: string;
    unlocked: boolean;
    stars: number;
    highScore: number;
}

@ccclass('LevelSelectUI')
export class LevelSelectUI extends Component {
    @property(Node) levelButtons: Node[] = [];
    @property(Label) chapterTitle: Label = null!;
    @property(Button) prevChapter: Button = null!;
    @property(Button) nextChapter: Button = null!;

    private currentChapter: number = 1;
    private levels: LevelData[] = [];

    init(levels: LevelData[]): void {
        this.levels = levels;
        this.updateDisplay();
    }

    private updateDisplay(): void {
        if (this.chapterTitle) {
            const chapterNames = ['初入墨境', '落花流水', '笔走龙蛇'];
            this.chapterTitle.string = `第${this.currentChapter}章: ${chapterNames[this.currentChapter - 1] || ''}`;
        }

        // 更新关卡按钮
        const startIndex = (this.currentChapter - 1) * 5;
        for (let i = 0; i < this.levelButtons.length; i++) {
            const btn = this.levelButtons[i];
            if (!btn) continue;
            
            const level = this.levels[startIndex + i];
            if (level) {
                btn.active = true;
                // 更新按钮状态（解锁/星星）
            } else {
                btn.active = false;
            }
        }
    }

    onPrevChapter(): void {
        if (this.currentChapter > 1) {
            this.currentChapter--;
            this.updateDisplay();
        }
    }

    onNextChapter(): void {
        if (this.currentChapter < 3) {
            this.currentChapter++;
            this.updateDisplay();
        }
    }
}