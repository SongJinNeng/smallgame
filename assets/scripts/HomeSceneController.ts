/**
 * 主菜单控制器 - 《墨韵飞花》
 */
import { _decorator, Component, Node, Button, director } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('HomeSceneController')
export class HomeSceneController extends Component {
    @property(Button) startButton: Button = null!;
    @property(Button) levelSelectButton: Button = null!;
    @property(Node) levelSelectPanel: Node = null!;

    onLoad() {
        this.setupButtons();
    }

    private setupButtons(): void {
        if (this.startButton) {
            this.startButton.node.on(Button.EventType.CLICK, this.onStartGame, this);
        }

        if (this.levelSelectButton) {
            this.levelSelectButton.node.on(Button.EventType.CLICK, this.showLevelSelect, this);
        }
    }

    private onStartGame(): void {
        director.loadScene('GameScene');
    }

    private showLevelSelect(): void {
        if (this.levelSelectPanel) {
            this.levelSelectPanel.active = true;
        }
    }

    hideLevelSelect(): void {
        if (this.levelSelectPanel) {
            this.levelSelectPanel.active = false;
        }
    }

    selectLevel(levelId: number): void {
        // 存储选中的关卡
        // 加载游戏场景
        director.loadScene('GameScene');
    }
}