/**
 * 关卡管理器
 * 负责关卡数据加载和关卡流程管理
 */

import { _decorator, Component, JsonAsset, resources, Node, error } from 'cc';
import { LevelData, GameProgress, NodeType, ObstacleType } from '../data/GameData';

const { ccclass, property } = _decorator;

@ccclass('LevelManager')
export class LevelManager extends Component {
    /** 所有关卡数据 */
    private levels: Map<number, LevelData> = new Map();

    /** 当前关卡数据 */
    private currentLevel: LevelData | null = null;

    /** 游戏进度 */
    private progress: GameProgress;

    /** 关卡数据存储路径 */
    private readonly LEVEL_PATH = 'levels/';

    /** 进度存储键 */
    private readonly PROGRESS_KEY = 'ink_escape_progress';

    /** 单例实例 */
    private static _instance: LevelManager | null = null;

    public static get instance(): LevelManager {
        return LevelManager._instance!;
    }

    constructor() {
        super();
        this.progress = this.getDefaultProgress();
    }

    onLoad() {
        if (LevelManager._instance) {
            this.destroy();
            return;
        }
        LevelManager._instance = this;
    }

    onDestroy() {
        if (LevelManager._instance === this) {
            LevelManager._instance = null;
        }
    }

    /**
     * 获取默认进度
     */
    private getDefaultProgress(): GameProgress {
        return {
            currentLevel: 1,
            completedLevels: [],
            totalScore: 0,
            highScores: {},
            collectedDewDrops: 0,
        };
    }

    /**
     * 初始化关卡管理器
     */
    public async init(): Promise<void> {
        // 加载存档进度
        this.loadProgress();

        // 预加载关卡数据
        await this.preloadLevels();
    }

    /**
     * 预加载关卡数据
     */
    private async preloadLevels(): Promise<void> {
        return new Promise((resolve) => {
            // 加载内置关卡（至少加载第一关）
            const level1 = this.generateLevel1();
            this.levels.set(1, level1);

            // 生成示例关卡
            const level2 = this.generateLevel2();
            this.levels.set(2, level2);

            const level3 = this.generateLevel3();
            this.levels.set(3, level3);

            resolve();
        });
    }

    /**
     * 加载关卡数据
     */
    public async loadLevel(levelId: number): Promise<LevelData | null> {
        // 检查是否已缓存
        if (this.levels.has(levelId)) {
            this.currentLevel = this.levels.get(levelId)!;
            return this.currentLevel;
        }

        // 尝试从资源加载
        return new Promise((resolve) => {
            resources.load(`${this.LEVEL_PATH}level${levelId}`, JsonAsset, (err, jsonAsset) => {
                if (err) {
                    console.error(`Failed to load level ${levelId}:`, err);
                    resolve(null);
                    return;
                }

                const levelData = jsonAsset.json as LevelData;
                this.levels.set(levelId, levelData);
                this.currentLevel = levelData;
                resolve(levelData);
            });
        });
    }

    /**
     * 获取当前关卡
     */
    public getCurrentLevel(): LevelData | null {
        return this.currentLevel;
    }

    /**
     * 获取关卡数据
     */
    public getLevel(levelId: number): LevelData | null {
        return this.levels.get(levelId) || null;
    }

    /**
     * 切换到下一关
     */
    public async nextLevel(): Promise<LevelData | null> {
        if (!this.currentLevel) return null;

        const nextId = this.currentLevel.nextLevelId || this.currentLevel.id + 1;
        return this.loadLevel(nextId);
    }

    /**
     * 重玩当前关卡
     */
    public restartCurrentLevel(): LevelData | null {
        return this.currentLevel;
    }

    /**
     * 完成关卡
     */
    public completeLevel(levelId: number, score: number): void {
        if (!this.progress.completedLevels.includes(levelId)) {
            this.progress.completedLevels.push(levelId);
        }

        // 更新最高分
        if (!this.progress.highScores[levelId] || score > this.progress.highScores[levelId]) {
            this.progress.highScores[levelId] = score;
        }

        // 更新总分
        this.progress.totalScore += score;

        // 解锁下一关
        const nextLevelId = levelId + 1;
        if (nextLevelId > this.progress.currentLevel) {
            this.progress.currentLevel = nextLevelId;
        }

        this.saveProgress();
    }

    /**
     * 获取游戏进度
     */
    public getProgress(): GameProgress {
        return { ...this.progress };
    }

    /**
     * 更新收集物数量
     */
    public updateCollectedDewDrops(count: number): void {
        this.progress.collectedDewDrops += count;
        this.saveProgress();
    }

    /**
     * 保存进度
     */
    private saveProgress(): void {
        try {
            const data = JSON.stringify(this.progress);
            // 微信小游戏存储
            if (typeof wx !== 'undefined') {
                wx.setStorageSync(this.PROGRESS_KEY, data);
            } else {
                // 浏览器本地存储
                localStorage.setItem(this.PROGRESS_KEY, data);
            }
        } catch (e) {
            console.error('Failed to save progress:', e);
        }
    }

    /**
     * 加载进度
     */
    private loadProgress(): void {
        try {
            let data: string | null = null;

            // 微信小游戏存储
            if (typeof wx !== 'undefined') {
                data = wx.getStorageSync(this.PROGRESS_KEY);
            } else {
                // 浏览器本地存储
                data = localStorage.getItem(this.PROGRESS_KEY);
            }

            if (data) {
                this.progress = JSON.parse(data);
            }
        } catch (e) {
            console.error('Failed to load progress:', e);
            this.progress = this.getDefaultProgress();
        }
    }

    /**
     * 重置进度
     */
    public resetProgress(): void {
        this.progress = this.getDefaultProgress();
        this.saveProgress();
    }

    /**
     * 获取关卡总数
     */
    public getTotalLevels(): number {
        return this.levels.size;
    }

    /**
     * 检查关卡是否解锁
     */
    public isLevelUnlocked(levelId: number): boolean {
        return levelId <= this.progress.currentLevel;
    }

    /**
     * 检查关卡是否完成
     */
    public isLevelCompleted(levelId: number): boolean {
        return this.progress.completedLevels.includes(levelId);
    }

    // ==================== 内置关卡数据生成 ====================

    /**
     * 生成第一关（教程关卡）
     */
    private generateLevel1(): LevelData {
        return {
            id: 1,
            name: '初入墨境',
            gridSize: 6,
            nodes: [
                // 起点（小熊猫）
                { x: 0, y: 0, type: NodeType.Start },
                // 终点（竹屋）
                { x: 5, y: 5, type: NodeType.End },
                // 竹子节点
                { x: 1, y: 0, type: NodeType.Bamboo },
                { x: 2, y: 0, type: NodeType.Bamboo },
                { x: 0, y: 1, type: NodeType.Bamboo },
                { x: 1, y: 1, type: NodeType.Bamboo },
                { x: 2, y: 1, type: NodeType.Bamboo },
                { x: 3, y: 1, type: NodeType.Bamboo },
                { x: 3, y: 2, type: NodeType.Bamboo },
                { x: 4, y: 2, type: NodeType.Bamboo },
                { x: 5, y: 2, type: NodeType.Bamboo },
                { x: 5, y: 3, type: NodeType.Bamboo },
                { x: 4, y: 3, type: NodeType.Bamboo },
                { x: 4, y: 4, type: NodeType.Bamboo },
                { x: 5, y: 4, type: NodeType.Bamboo },
            ],
            obstacles: [
                {
                    id: 1,
                    type: ObstacleType.Cloud,
                    startX: 2,
                    startY: 3,
                    endX: 4,
                    endY: 3,
                    speed: 0.3,
                },
            ],
            collectibles: [
                { id: 1, x: 2, y: 1, type: 1, score: 50 },
                { id: 2, x: 4, y: 3, type: 1, score: 50 },
                { id: 3, x: 5, y: 4, type: 1, score: 50 },
            ],
            timeLimit: 45,
            difficulty: 1,
            nextLevelId: 2,
        };
    }

    /**
     * 生成第二关
     */
    private generateLevel2(): LevelData {
        return {
            id: 2,
            name: '竹林深处',
            gridSize: 6,
            nodes: [
                { x: 0, y: 0, type: NodeType.Start },
                { x: 5, y: 0, type: NodeType.End },
                { x: 1, y: 0, type: NodeType.Bamboo },
                { x: 2, y: 0, type: NodeType.Bamboo },
                { x: 3, y: 0, type: NodeType.Bamboo },
                { x: 4, y: 0, type: NodeType.Bamboo },
                { x: 0, y: 1, type: NodeType.Bamboo },
                { x: 1, y: 1, type: NodeType.Bamboo },
                { x: 2, y: 1, type: NodeType.Bamboo },
                { x: 3, y: 1, type: NodeType.Bamboo },
                { x: 4, y: 1, type: NodeType.Bamboo },
                { x: 5, y: 1, type: NodeType.Bamboo },
                { x: 0, y: 2, type: NodeType.Bamboo },
                { x: 5, y: 2, type: NodeType.Bamboo },
                { x: 0, y: 3, type: NodeType.Bamboo },
                { x: 5, y: 3, type: NodeType.Bamboo },
                { x: 0, y: 4, type: NodeType.Bamboo },
                { x: 1, y: 4, type: NodeType.Bamboo },
                { x: 5, y: 4, type: NodeType.Bamboo },
                { x: 1, y: 5, type: NodeType.Bamboo },
                { x: 2, y: 5, type: NodeType.Bamboo },
            ],
            obstacles: [
                {
                    id: 1,
                    type: ObstacleType.Cloud,
                    startX: 2,
                    startY: 3,
                    endX: 4,
                    endY: 3,
                    speed: 0.4,
                },
                {
                    id: 2,
                    type: ObstacleType.Cloud,
                    startX: 2,
                    startY: 2,
                    endX: 4,
                    endY: 2,
                    speed: 0.3,
                    delay: 1,
                },
            ],
            collectibles: [
                { id: 1, x: 3, y: 1, type: 1, score: 50 },
                { id: 2, x: 0, y: 3, type: 1, score: 50 },
                { id: 3, x: 5, y: 2, type: 1, score: 50 },
                { id: 4, x: 2, y: 5, type: 1, score: 50 },
            ],
            timeLimit: 40,
            difficulty: 2,
            nextLevelId: 3,
        };
    }

    /**
     * 生成第三关
     */
    private generateLevel3(): LevelData {
        return {
            id: 3,
            name: '迷雾竹林',
            gridSize: 8,
            nodes: [
                { x: 0, y: 0, type: NodeType.Start },
                { x: 7, y: 7, type: NodeType.End },
                // 第一行
                { x: 1, y: 0, type: NodeType.Bamboo },
                { x: 2, y: 0, type: NodeType.Bamboo },
                { x: 3, y: 0, type: NodeType.Bamboo },
                { x: 4, y: 0, type: NodeType.Bamboo },
                { x: 5, y: 0, type: NodeType.Bamboo },
                { x: 6, y: 0, type: NodeType.Bamboo },
                // 第一列
                { x: 0, y: 1, type: NodeType.Bamboo },
                { x: 0, y: 2, type: NodeType.Bamboo },
                { x: 0, y: 3, type: NodeType.Bamboo },
                { x: 0, y: 4, type: NodeType.Bamboo },
                { x: 0, y: 5, type: NodeType.Bamboo },
                { x: 0, y: 6, type: NodeType.Bamboo },
                // 右侧
                { x: 7, y: 1, type: NodeType.Bamboo },
                { x: 7, y: 2, type: NodeType.Bamboo },
                { x: 7, y: 3, type: NodeType.Bamboo },
                { x: 7, y: 4, type: NodeType.Bamboo },
                { x: 7, y: 5, type: NodeType.Bamboo },
                { x: 7, y: 6, type: NodeType.Bamboo },
                // 底部
                { x: 1, y: 7, type: NodeType.Bamboo },
                { x: 2, y: 7, type: NodeType.Bamboo },
                { x: 3, y: 7, type: NodeType.Bamboo },
                { x: 4, y: 7, type: NodeType.Bamboo },
                { x: 5, y: 7, type: NodeType.Bamboo },
                { x: 6, y: 7, type: NodeType.Bamboo },
                // 内部节点
                { x: 2, y: 2, type: NodeType.Bamboo },
                { x: 5, y: 2, type: NodeType.Bamboo },
                { x: 2, y: 5, type: NodeType.Bamboo },
                { x: 5, y: 5, type: NodeType.Bamboo },
                { x: 3, y: 3, type: NodeType.Bamboo },
                { x: 4, y: 4, type: NodeType.Bamboo },
            ],
            obstacles: [
                {
                    id: 1,
                    type: ObstacleType.Cloud,
                    startX: 3,
                    startY: 2,
                    endX: 5,
                    endY: 2,
                    speed: 0.35,
                },
                {
                    id: 2,
                    type: ObstacleType.Cloud,
                    startX: 2,
                    startY: 4,
                    endX: 5,
                    endY: 4,
                    speed: 0.25,
                    delay: 0.5,
                },
                {
                    id: 3,
                    type: ObstacleType.Cloud,
                    startX: 3,
                    startY: 5,
                    endX: 4,
                    endY: 6,
                    speed: 0.3,
                    delay: 1,
                },
            ],
            collectibles: [
                { id: 1, x: 3, y: 0, type: 1, score: 50 },
                { id: 2, x: 0, y: 3, type: 1, score: 50 },
                { id: 3, x: 7, y: 4, type: 1, score: 50 },
                { id: 4, x: 3, y: 3, type: 1, score: 50 },
                { id: 5, x: 4, y: 4, type: 1, score: 50 },
                { id: 6, x: 5, y: 7, type: 1, score: 50 },
            ],
            timeLimit: 60,
            difficulty: 3,
            nextLevelId: 4,
        };
    }
}