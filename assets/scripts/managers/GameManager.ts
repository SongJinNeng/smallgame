/**
 * 游戏管理器
 * 负责游戏主逻辑和流程控制
 */

import { _decorator, Component, Node, director, Scheduler, sys } from 'cc';
import {
    GameState,
    LevelData,
    GameConfig,
    NodeType,
    PathPoint,
    PopupType,
    CollectibleData,
} from '../data/GameData';
import { GridManager } from './GridManager';
import { LevelManager } from './LevelManager';
import { AdManager } from './AdManager';
import { UIManager } from './UIManager';
import { TouchHandler } from '../gameplay/TouchHandler';
import { PathRenderer } from '../gameplay/PathRenderer';
import { ObstacleController } from '../gameplay/ObstacleController';

const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {
    // ==================== 组件引用 ====================
    @property(GridManager)
    gridManager: GridManager | null = null;

    @property(LevelManager)
    levelManager: LevelManager | null = null;

    @property(AdManager)
    adManager: AdManager | null = null;

    @property(UIManager)
    uiManager: UIManager | null = null;

    @property(TouchHandler)
    touchHandler: TouchHandler | null = null;

    @property(PathRenderer)
    pathRenderer: PathRenderer | null = null;

    @property(ObstacleController)
    obstacleController: ObstacleController | null = null;

    // ==================== 游戏状态 ====================
    private gameState: GameState = GameState.Idle;
    private currentLevelData: LevelData | null = null;
    private score: number = 0;
    private dewDropsCollected: number = 0;
    private timeRemaining: number = 0;
    private collectibles: Map<number, { data: CollectibleData; collected: boolean }> = new Map();

    // ==================== 计时器 ====================
    private gameTimer: number = 0;
    private readonly TICK_INTERVAL: number = 1.0;

    /** 单例实例 */
    private static _instance: GameManager | null = null;

    public static get instance(): GameManager {
        return GameManager._instance!;
    }

    onLoad() {
        if (GameManager._instance) {
            this.destroy();
            return;
        }
        GameManager._instance = this;

        // 保持场景切换时不销毁
        director.addPersistRootNode(this.node);
    }

    onDestroy() {
        if (GameManager._instance === this) {
            GameManager._instance = null;
        }
    }

    async start() {
        console.log('GameManager started');

        // 初始化管理器
        await this.initManagers();

        // 设置UI回调
        this.setupUICallbacks();

        // 设置触摸回调
        this.setupTouchCallbacks();

        // 设置障碍物回调
        this.setupObstacleCallbacks();

        // 显示首页
        this.showHome();
    }

    /**
     * 初始化管理器
     */
    private async initManagers(): Promise<void> {
        await this.levelManager?.init();
        this.adManager?.preloadRewardedVideoAd();
        console.log('All managers initialized');
    }

    /**
     * 设置UI回调
     */
    private setupUICallbacks(): void {
        this.uiManager?.setCallbacks({
            onStart: () => this.startGame(),
            onPause: () => this.pauseGame(),
            onResume: () => this.resumeGame(),
            onReset: () => this.resetLevel(),
            onHome: () => this.showHome(),
            onNextLevel: () => this.nextLevel(),
            onRetry: () => this.retryLevel(),
            onRevive: () => this.revive(),
        });
    }

    /**
     * 设置触摸回调
     */
    private setupTouchCallbacks(): void {
        this.touchHandler?.setCallbacks({
            onStart: (gridPos) => this.onTouchStart(gridPos),
            onMove: (gridPos, isValid) => this.onTouchMove(gridPos, isValid),
            onEnd: (path) => this.onTouchEnd(path),
            onBacktrack: (removedPath) => this.onBacktrack(removedPath),
        });
    }

    /**
     * 设置障碍物回调
     */
    private setupObstacleCallbacks(): void {
        this.obstacleController?.setCollisionCallback(() => this.onObstacleCollision());
    }

    // ==================== 游戏流程控制 ====================

    /**
     * 显示首页
     */
    public showHome(): void {
        this.gameState = GameState.Idle;
        this.uiManager?.showHomePanel();
        this.clearGame();
    }

    /**
     * 开始游戏
     */
    public async startGame(): Promise<void> {
        console.log('Starting game...');

        // 加载当前关卡
        const progress = this.levelManager?.getProgress();
        const levelId = progress?.currentLevel || 1;

        await this.loadLevel(levelId);
    }

    /**
     * 加载关卡
     */
    public async loadLevel(levelId: number): Promise<boolean> {
        console.log(`Loading level ${levelId}...`);

        const levelData = await this.levelManager?.loadLevel(levelId);
        if (!levelData) {
            console.error(`Failed to load level ${levelId}`);
            return false;
        }

        this.currentLevelData = levelData;
        this.initLevel(levelData);

        return true;
    }

    /**
     * 初始化关卡
     */
    private initLevel(levelData: LevelData): void {
        // 重置状态
        this.score = 0;
        this.dewDropsCollected = 0;
        this.timeRemaining = levelData.timeLimit;
        this.gameState = GameState.Playing;

        // 初始化网格
        this.gridManager?.initGrid(levelData);

        // 初始化障碍物
        const gridOffset = this.gridManager?.getGridOffset() || new Node();
        this.obstacleController?.init(levelData, (gridOffset as any));

        // 初始化收集物
        this.initCollectibles(levelData.collectibles);

        // 初始化UI
        this.uiManager?.initGameUI(levelData);
        this.uiManager?.showGamePanel();

        // 设置触摸处理器状态
        this.touchHandler?.setGameState(GameState.Playing);
        this.touchHandler?.setEnabled(true);

        // 重置广告管理器的复活次数
        this.adManager?.resetReviveCount();

        // 渲染初始状态
        this.renderGame();

        // 启动计时器
        this.startTimer();

        console.log(`Level ${levelData.id} initialized`);
    }

    /**
     * 初始化收集物
     */
    private initCollectibles(collectibles: CollectibleData[]): void {
        this.collectibles.clear();

        for (const c of collectibles) {
            this.collectibles.set(c.id, { data: c, collected: false });
        }
    }

    /**
     * 渲染游戏
     */
    private renderGame(): void {
        if (!this.gridManager || !this.pathRenderer || !this.currentLevelData) return;

        const offset = this.gridManager.getGridOffset();

        // 绘制网格
        this.pathRenderer.clearAll();
        this.pathRenderer.drawGrid(
            this.gridManager.getGridSize(),
            this.gridManager.getCellSize(),
            offset
        );

        // 绘制节点
        const nodes = this.gridManager.getAllTargetNodes();
        this.pathRenderer.drawAllNodes(nodes, offset);

        // 绘制收集物
        const collectibleData = Array.from(this.collectibles.values()).map(c => ({
            x: c.data.x,
            y: c.data.y,
            collected: c.collected,
        }));
        this.pathRenderer.drawCollectibles(collectibleData, offset);
    }

    // ==================== 计时器 ====================

    /**
     * 启动计时器
     */
    private startTimer(): void {
        this.gameTimer = 0;
        this.schedule(this.tick, this.TICK_INTERVAL);
    }

    /**
     * 停止计时器
     */
    private stopTimer(): void {
        this.unschedule(this.tick);
    }

    /**
     * 计时器tick
     */
    private tick(): void {
        if (this.gameState !== GameState.Playing) return;

        this.timeRemaining -= this.TICK_INTERVAL;
        this.uiManager?.updateTimerDisplay(this.timeRemaining, this.currentLevelData?.timeLimit || 30);

        // 检查时间是否耗尽
        if (this.timeRemaining <= 0) {
            this.timeRemaining = 0;
            this.onTimeUp();
        }
    }

    // ==================== 触摸处理 ====================

    /**
     * 触摸开始
     */
    private onTouchStart(gridPos: { x: number; y: number }): void {
        if (this.gameState !== GameState.Playing) return;

        console.log(`Touch start at (${gridPos.x}, ${gridPos.y})`);

        // 检查收集物
        this.checkCollectible(gridPos.x, gridPos.y);

        // 更新路径渲染
        this.updatePathRender();

        // 振动反馈
        this.uiManager?.vibrateShort();
    }

    /**
     * 触摸移动
     */
    private onTouchMove(gridPos: { x: number; y: number }, isValid: boolean): void {
        if (this.gameState !== GameState.Playing) return;

        if (isValid) {
            // 检查收集物
            this.checkCollectible(gridPos.x, gridPos.y);

            // 更新障碍物的玩家位置
            this.obstacleController?.updatePlayerPos(gridPos);

            // 更新分数
            this.score += GameConfig.ScorePerNode;
            this.uiManager?.updateScoreDisplay(this.score);

            // 更新路径渲染
            this.updatePathRender();

            // 振动反馈
            this.uiManager?.vibrateShort();

            // 检查是否完成
            this.checkCompletion();
        } else {
            // 无效移动提示
            console.log('Invalid move');
        }
    }

    /**
     * 触摸结束
     */
    private onTouchEnd(path: PathPoint[]): void {
        if (this.gameState !== GameState.Playing) return;

        console.log(`Touch end, path length: ${path.length}`);

        // 更新障碍物的玩家路径
        this.obstacleController?.updatePlayerPath(path);
    }

    /**
     * 回退处理
     */
    private onBacktrack(removedPath: PathPoint[]): void {
        console.log(`Backtracked ${removedPath.length} steps`);

        // 扣除回退的分数
        const refundScore = removedPath.length * GameConfig.ScorePerNode;
        this.score = Math.max(0, this.score - refundScore);
        this.uiManager?.updateScoreDisplay(this.score);

        // 更新路径渲染
        this.updatePathRender();
    }

    /**
     * 更新路径渲染
     */
    private updatePathRender(): void {
        if (!this.gridManager || !this.pathRenderer) return;

        const path = this.gridManager.getCurrentPath();
        const offset = this.gridManager.getGridOffset();

        this.pathRenderer.updatePath(path, offset);
    }

    /**
     * 检查收集物
     */
    private checkCollectible(x: number, y: number): void {
        const collectibleId = this.gridManager?.checkCollectible(x, y);
        if (collectibleId !== null && collectibleId !== undefined) {
            const collectible = this.collectibles.get(collectibleId);
            if (collectible && !collectible.collected) {
                collectible.collected = true;
                this.dewDropsCollected++;
                this.score += GameConfig.ScorePerCollectible;

                this.uiManager?.updateDewDropsDisplay(this.dewDropsCollected);
                this.uiManager?.updateScoreDisplay(this.score);

                // 时间奖励
                this.timeRemaining += GameConfig.TimeBonusPerCollectible;
                this.uiManager?.updateTimerDisplay(
                    this.timeRemaining,
                    this.currentLevelData?.timeLimit || 30
                );

                console.log(`Collected dew drop! Score: ${this.score}`);

                // 更新收集物渲染
                this.renderCollectibles();
            }
        }
    }

    /**
     * 渲染收集物
     */
    private renderCollectibles(): void {
        if (!this.gridManager || !this.pathRenderer) return;

        const offset = this.gridManager.getGridOffset();
        const collectibleData = Array.from(this.collectibles.values()).map(c => ({
            x: c.data.x,
            y: c.data.y,
            collected: c.collected,
        }));

        this.pathRenderer.drawCollectibles(collectibleData, offset);
    }

    // ==================== 游戏事件 ====================

    /**
     * 障碍物碰撞
     */
    private onObstacleCollision(): void {
        console.log('Obstacle collision!');

        // 振动反馈
        this.uiManager?.vibrateLong();

        // 失败
        this.gameFailed('撞到云雾了!');
    }

    /**
     * 时间耗尽
     */
    private onTimeUp(): void {
        console.log('Time up!');

        // 振动反馈
        this.uiManager?.vibrateLong();

        // 失败
        this.gameFailed('墨已干涸...');
    }

    /**
     * 检查完成
     */
    private checkCompletion(): void {
        if (!this.gridManager) return;

        if (this.gridManager.isAllNodesVisited()) {
            this.gameSuccess();
        }
    }

    /**
     * 游戏成功
     */
    private gameSuccess(): void {
        console.log('Game success!');

        this.gameState = GameState.Success;
        this.stopTimer();
        this.touchHandler?.setEnabled(false);

        // 计算最终分数
        const timeBonus = Math.floor(this.timeRemaining * GameConfig.ScorePerSecondLeft);
        const finalScore = this.score + timeBonus;

        // 更新UI
        this.uiManager?.updateScoreDisplay(finalScore);

        // 播放成功动画
        this.pathRenderer?.playSuccessAnimation(() => {
            // 显示成功弹窗
            this.uiManager?.showPopup(PopupType.Success, { score: finalScore });
        });

        // 保存进度
        if (this.currentLevelData) {
            this.levelManager?.completeLevel(this.currentLevelData.id, finalScore);
            this.levelManager?.updateCollectedDewDrops(this.dewDropsCollected);
        }
    }

    /**
     * 游戏失败
     */
    private gameFailed(reason: string): void {
        console.log(`Game failed: ${reason}`);

        this.gameState = GameState.Failed;
        this.stopTimer();
        this.touchHandler?.setEnabled(false);

        // 播放失败动画
        this.pathRenderer?.playFailAnimation(() => {
            // 显示失败弹窗
            this.uiManager?.showPopup(PopupType.Failed, {
                score: this.score,
                message: reason,
            });
        });
    }

    // ==================== 游戏控制 ====================

    /**
     * 暂停游戏
     */
    public pauseGame(): void {
        if (this.gameState !== GameState.Playing) return;

        this.gameState = GameState.Paused;
        this.stopTimer();
        this.obstacleController?.pause();
        this.touchHandler?.setEnabled(false);

        this.uiManager?.showPopup(PopupType.Pause);
    }

    /**
     * 恢复游戏
     */
    public resumeGame(): void {
        if (this.gameState !== GameState.Paused) return;

        this.gameState = GameState.Playing;
        this.startTimer();
        this.obstacleController?.resume();
        this.touchHandler?.setEnabled(true);

        this.uiManager?.hidePopup();
    }

    /**
     * 重置关卡
     */
    public resetLevel(): void {
        if (!this.currentLevelData) return;

        console.log('Resetting level...');

        this.stopTimer();
        this.gridManager?.resetGrid();
        this.obstacleController?.reset();

        // 重新初始化关卡
        this.initLevel(this.currentLevelData);
    }

    /**
     * 重试关卡
     */
    public retryLevel(): void {
        this.resetLevel();
    }

    /**
     * 下一关
     */
    public async nextLevel(): Promise<void> {
        console.log('Going to next level...');

        const nextLevelId = this.currentLevelData?.nextLevelId || (this.currentLevelData?.id || 0) + 1;
        const success = await this.loadLevel(nextLevelId);

        if (!success) {
            // 没有更多关卡，显示完成
            this.uiManager?.showToast('恭喜！你已通关所有关卡！');
            this.showHome();
        }
    }

    /**
     * 复活
     */
    public revive(): void {
        console.log('Reviving...');

        // 恢复一些时间
        this.timeRemaining = Math.min(this.timeRemaining + 15, this.currentLevelData?.timeLimit || 30);

        // 恢复游戏状态
        this.gameState = GameState.Playing;
        this.startTimer();
        this.obstacleController?.resume();
        this.touchHandler?.setEnabled(true);

        // 更新UI
        this.uiManager?.updateTimerDisplay(
            this.timeRemaining,
            this.currentLevelData?.timeLimit || 30
        );
    }

    /**
     * 清理游戏
     */
    private clearGame(): void {
        this.stopTimer();
        this.gridManager?.resetGrid();
        this.pathRenderer?.clearAll();
        this.currentLevelData = null;
        this.score = 0;
        this.dewDropsCollected = 0;
    }

    // ==================== 更新循环 ====================

    update(dt: number): void {
        // 更新障碍物
        if (this.gameState === GameState.Playing && this.obstacleController && this.pathRenderer && this.gridManager) {
            const obstacleData = this.obstacleController.update(dt);
            const offset = this.gridManager.getGridOffset();
            this.pathRenderer.drawObstacles(obstacleData, offset);
        }

        // 更新发光动画
        this.pathRenderer?.updateGlow(dt);
    }
}