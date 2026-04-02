/**
 * 障碍物控制器
 * 负责管理云雾等移动障碍物
 */

import { _decorator, Component, Node, Vec2, Vec3, tween } from 'cc';
import { ObstacleData, ObstacleType, LevelData, GameConfig } from '../data/GameData';
import { GridManager } from '../managers/GridManager';

const { ccclass, property } = _decorator;

/** 障碍物实例数据 */
interface ObstacleInstance {
    id: number;
    type: ObstacleType;
    currentX: number;
    currentY: number;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    speed: number;
    progress: number;
    direction: number; // 1: 正向, -1: 反向
    isActive: boolean;
    delay: number;
    opacity: number;
}

@ccclass('ObstacleController')
export class ObstacleController extends Component {
    /** 网格管理器 */
    @property(GridManager)
    gridManager: GridManager | null = null;

    /** 障碍物列表 */
    private obstacles: ObstacleInstance[] = [];

    /** 玩家当前位置 */
    private playerPos: Vec2 = new Vec2(-1, -1);

    /** 玩家路径 */
    private playerPath: Array<{ x: number; y: number }> = [];

    /** 碰撞回调 */
    private onCollisionCallback: (() => void) | null = null;

    /** 网格偏移 */
    private gridOffset: Vec3 = new Vec3(0, 0, 0);

    /** 是否启用 */
    private enabled: boolean = true;

    /** 对象池（预留） */
    private obstaclePool: ObstacleInstance[] = [];

    /**
     * 初始化障碍物
     */
    public init(levelData: LevelData, gridOffset: Vec3): void {
        this.obstacles = [];
        this.playerPath = [];
        this.enabled = true;
        this.gridOffset = gridOffset;

        // 创建障碍物实例
        for (const data of levelData.obstacles) {
            const instance: ObstacleInstance = {
                id: data.id,
                type: data.type,
                currentX: data.startX,
                currentY: data.startY,
                startX: data.startX,
                startY: data.startY,
                endX: data.endX !== undefined ? data.endX : data.startX,
                endY: data.endY !== undefined ? data.endY : data.startY,
                speed: data.speed || GameConfig.ObstacleMoveSpeed,
                progress: 0,
                direction: 1,
                isActive: true,
                delay: data.delay || 0,
                opacity: 0.5,
            };
            this.obstacles.push(instance);
        }

        console.log(`Obstacles initialized: ${this.obstacles.length}`);
    }

    /**
     * 设置碰撞回调
     */
    public setCollisionCallback(callback: () => void): void {
        this.onCollisionCallback = callback;
    }

    /**
     * 更新玩家位置
     */
    public updatePlayerPos(pos: Vec2): void {
        this.playerPos = pos;
    }

    /**
     * 更新玩家路径
     */
    public updatePlayerPath(path: Array<{ x: number; y: number }>): void {
        this.playerPath = path;
    }

    /**
     * 启用/禁用
     */
    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    /**
     * 更新障碍物（每帧调用）
     */
    public update(dt: number): Array<{ x: number; y: number; opacity: number }> {
        if (!this.enabled) return [];

        const renderData: Array<{ x: number; y: number; opacity: number }> = [];

        for (const obs of this.obstacles) {
            // 处理延迟
            if (obs.delay > 0) {
                obs.delay -= dt;
                obs.opacity = 0.2; // 延迟期间半透明显示
                renderData.push({ x: obs.currentX, y: obs.currentY, opacity: obs.opacity });
                continue;
            }

            // 更新云雾位置
            if (obs.type === ObstacleType.Cloud) {
                this.updateCloudPosition(obs, dt);
            }

            // 添加到渲染数据
            renderData.push({ x: obs.currentX, y: obs.currentY, opacity: obs.opacity });

            // 检测碰撞
            if (this.checkCollision(obs)) {
                if (this.onCollisionCallback) {
                    this.onCollisionCallback();
                }
            }
        }

        return renderData;
    }

    /**
     * 更新云雾位置
     */
    private updateCloudPosition(obs: ObstacleInstance, dt: number): void {
        // 更新进度
        obs.progress += obs.speed * dt * obs.direction;

        // 检查边界，反向
        if (obs.progress >= 1) {
            obs.progress = 1;
            obs.direction = -1;
        } else if (obs.progress <= 0) {
            obs.progress = 0;
            obs.direction = 1;
        }

        // 插值计算当前位置
        obs.currentX = obs.startX + (obs.endX - obs.startX) * obs.progress;
        obs.currentY = obs.startY + (obs.endY - obs.startY) * obs.progress;

        // 动态透明度（可选）
        obs.opacity = 0.4 + 0.2 * Math.sin(obs.progress * Math.PI);
    }

    /**
     * 检测碰撞
     */
    private checkCollision(obs: ObstacleInstance): boolean {
        if (!this.enabled || obs.delay > 0) return false;

        // 检查与玩家当前位置的碰撞
        const dx = Math.abs(obs.currentX - this.playerPos.x);
        const dy = Math.abs(obs.currentY - this.playerPos.y);

        // 碰撞判定（考虑云雾的覆盖范围）
        if (dx < 0.8 && dy < 0.8) {
            return true;
        }

        // 检查与玩家路径的碰撞
        for (const point of this.playerPath) {
            const pdx = Math.abs(obs.currentX - point.x);
            const pdy = Math.abs(obs.currentY - point.y);

            if (pdx < 0.5 && pdy < 0.5) {
                return true;
            }
        }

        return false;
    }

    /**
     * 获取所有障碍物数据
     */
    public getObstacles(): ObstacleInstance[] {
        return this.obstacles;
    }

    /**
     * 检查指定位置是否有障碍物
     */
    public hasObstacleAt(x: number, y: number): boolean {
        for (const obs of this.obstacles) {
            if (obs.delay > 0) continue;

            const dx = Math.abs(obs.currentX - x);
            const dy = Math.abs(obs.currentY - y);

            if (dx < 0.5 && dy < 0.5) {
                return true;
            }
        }
        return false;
    }

    /**
     * 重置障碍物
     */
    public reset(): void {
        for (const obs of this.obstacles) {
            obs.currentX = obs.startX;
            obs.currentY = obs.startY;
            obs.progress = 0;
            obs.direction = 1;
            obs.isActive = true;
        }
    }

    /**
     * 暂停障碍物
     */
    public pause(): void {
        this.enabled = false;
    }

    /**
     * 恢复障碍物
     */
    public resume(): void {
        this.enabled = true;
    }

    /**
     * 从对象池获取障碍物
     */
    private getFromPool(): ObstacleInstance | null {
        if (this.obstaclePool.length > 0) {
            return this.obstaclePool.pop()!;
        }
        return null;
    }

    /**
     * 归还障碍物到对象池
     */
    private returnToPool(obs: ObstacleInstance): void {
        this.obstaclePool.push(obs);
    }
}