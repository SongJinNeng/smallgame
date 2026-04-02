/**
 * 游戏启动入口 - 《墨韵飞花》
 * 挂载在 GameScene 的 Canvas 节点上
 */
import { _decorator, Component, Node, Vec2, EventTouch, sys, find } from 'cc';
import { InkBlossomGame, GameState } from '../ink-blossom/index';
import { GameUI } from '../ink-blossom/ui/GameUI';
import { ResultUI } from '../ink-blossom/ui/ResultUI';

const { ccclass, property } = _decorator;

@ccclass('GameSceneController')
export class GameSceneController extends Component {
    @property(Node) touchLayer: Node = null!;
    @property(GameUI) gameUI: GameUI = null!;
    @property(ResultUI) resultUI: ResultUI = null!;

    private game: InkBlossomGame;
    private currentLevelId: number = 1;

    onLoad() {
        this.game = new InkBlossomGame();
        this.setupCallbacks();
        this.setupTouchEvents();
    }

    start() {
        this.game.init().then(() => {
            this.startLevel(1);
        });
    }

    private setupCallbacks(): void {
        this.game.onScoreChange = (score) => {
            if (this.gameUI) this.gameUI.updateScore(score);
        };

        this.game.onComboChange = (combo, multiplier) => {
            if (this.gameUI) this.gameUI.updateCombo(combo);
        };

        this.game.onHpChange = (hp, max) => {
            if (this.gameUI) this.gameUI.updateHp(hp, max);
        };

        this.game.onTimeChange = (time) => {
            // 更新时间显示
        };

        this.game.onSkillChange = (skills) => {
            skills.forEach((s, i) => {
                if (this.gameUI) this.gameUI.updateSkillCooldown(i, s.cooldown, s.ready);
            });
        };

        this.game.onGameEnd = (result) => {
            this.showResult(result);
        };
    }

    private setupTouchEvents(): void {
        if (!this.touchLayer) return;

        this.touchLayer.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            const pos = e.getUILocation();
            this.game.movePetal(pos.x, pos.y);
        });

        this.touchLayer.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            const pos = e.getUILocation();
            this.game.shoot(pos.x, pos.y);
        });
    }

    startLevel(levelId: number): void {
        this.currentLevelId = levelId;
        this.game.startGame(levelId);
        if (this.resultUI) this.resultUI.hide();
    }

    private showResult(result: { win: boolean; score: number; rank: string; stars: number }): void {
        if (this.resultUI) {
            this.resultUI.show(result.score, this.game.getScoreManager().getMaxCombo(), result.win);
        }
    }

    // 技能按钮回调
    onSkill1() { this.game.useSkill('inkBlossom'); }
    onSkill2() { this.game.useSkill('inkShield'); }
    onSkill3() { this.game.useSkill('inkSlow'); }

    // 暂停/继续
    onPause() { this.game.pause(); }
    onResume() { this.game.resume(); }

    // 重试
    onRetry() { this.startLevel(this.currentLevelId); }

    update(dt: number) {
        this.game.update(dt);
    }
}