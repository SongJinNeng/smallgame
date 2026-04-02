/**
 * 触摸处理控制器
 * 负责处理玩家触摸输入和路径绘制逻辑
 */

import { _decorator, Component, Node, EventTouch, Vec2, Vec3, UITransform } from 'cc';
import { GridManager } from '../managers/GridManager';
import { GameState, PathPoint, TouchEventData } from '../data/GameData';

const { ccclass, property } = _decorator;

/** 触摸事件回调 */
export interface TouchCallback {
    onStart?: (gridPos: Vec2) => void;
    onMove?: (gridPos: Vec2, isValid: boolean) => void;
    onEnd?: (path: PathPoint[]) => void;
    onBacktrack?: (removedPath: PathPoint[]) => void;
}

@ccclass('TouchHandler')
export class TouchHandler extends Component {
    /** 网格管理器引用 */
    @property(GridManager)
    gridManager: GridManager | null = null;

    /** 触摸区域节点 */
    @property(Node)
    touchArea: Node | null = null;

    /** 游戏状态引用 */
    private gameState: GameState = GameState.Idle;

    /** 是否正在绘制 */
    private isDrawing: boolean = false;

    /** 触摸起始位置 */
    private touchStartPos: Vec2 = new Vec2();

    /** 当前触摸位置 */
    private currentTouchPos: Vec2 = new Vec2();

    /** 当前格子位置 */
    private currentGridPos: Vec2 | null = null;

    /** 上一个格子位置（用于检测移动） */
    private lastGridPos: Vec2 | null = null;

    /** 回调函数 */
    private callbacks: TouchCallback = {};

    /** 触摸阈值（像素） */
    @property
    touchThreshold: number = 10;

    /** 是否启用 */
    private enabled: boolean = true;

    /** 单例实例 */
    private static _instance: TouchHandler | null = null;

    public static get instance(): TouchHandler {
        return TouchHandler._instance!;
    }

    onLoad() {
        if (TouchHandler._instance) {
            this.destroy();
            return;
        }
        TouchHandler._instance = this;

        this.registerTouchEvents();
    }

    onDestroy() {
        if (TouchHandler._instance === this) {
            TouchHandler._instance = null;
        }
        this.unregisterTouchEvents();
    }

    /**
     * 注册触摸事件
     */
    private registerTouchEvents(): void {
        if (!this.touchArea) {
            this.touchArea = this.node;
        }

        this.touchArea.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.touchArea.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.touchArea.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.touchArea.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    /**
     * 注销触摸事件
     */
    private unregisterTouchEvents(): void {
        if (this.touchArea) {
            this.touchArea.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
            this.touchArea.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
            this.touchArea.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
            this.touchArea.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        }
    }

    /**
     * 设置回调函数
     */
    public setCallbacks(callbacks: TouchCallback): void {
        this.callbacks = callbacks;
    }

    /**
     * 设置游戏状态
     */
    public setGameState(state: GameState): void {
        this.gameState = state;
    }

    /**
     * 启用/禁用触摸
     */
    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    /**
     * 触摸开始处理
     */
    private onTouchStart(event: EventTouch): void {
        if (!this.enabled || this.gameState !== GameState.Playing) {
            return;
        }

        const uiTransform = this.touchArea!.getComponent(UITransform);
        if (!uiTransform) return;

        const touchPos = event.getUILocation();
        const localPos = new Vec3();
        uiTransform.convertToNodeSpaceAR(new Vec3(touchPos.x, touchPos.y, 0), localPos);

        this.touchStartPos.set(localPos.x, localPos.y);
        this.currentTouchPos.set(localPos.x, localPos.y);

        // 转换为格子坐标
        const gridPos = this.gridManager?.worldToGrid(localPos.x, localPos.y);
        if (!gridPos) return;

        // 检查是否点击了起点或已访问路径
        const lastPoint = this.gridManager?.getLastPathPoint();
        const startPos = this.gridManager?.getStartPos();

        if (lastPoint) {
            // 已有路径，检查是否点击最后一个点
            if (gridPos.x === lastPoint.x && gridPos.y === lastPoint.y) {
                this.isDrawing = true;
                this.currentGridPos = new Vec2(gridPos.x, gridPos.y);
                this.lastGridPos = new Vec2(gridPos.x, gridPos.y);
                if (this.callbacks.onStart) {
                    this.callbacks.onStart(gridPos);
                }
            }
            // 检查是否点击路径中已有的点（回退）
            else if (this.gridManager?.isPathContains(gridPos.x, gridPos.y)) {
                this.handleBacktrack(gridPos);
            }
        } else if (startPos && gridPos.x === startPos.x && gridPos.y === startPos.y) {
            // 从起点开始
            this.isDrawing = true;
            this.currentGridPos = new Vec2(gridPos.x, gridPos.y);
            this.lastGridPos = new Vec2(gridPos.x, gridPos.y);

            // 访问起点
            this.gridManager?.visitCell(gridPos.x, gridPos.y);

            if (this.callbacks.onStart) {
                this.callbacks.onStart(gridPos);
            }
        }
    }

    /**
     * 触摸移动处理
     */
    private onTouchMove(event: EventTouch): void {
        if (!this.enabled || !this.isDrawing || this.gameState !== GameState.Playing) {
            return;
        }

        const uiTransform = this.touchArea!.getComponent(UITransform);
        if (!uiTransform) return;

        const touchPos = event.getUILocation();
        const localPos = new Vec3();
        uiTransform.convertToNodeSpaceAR(new Vec3(touchPos.x, touchPos.y, 0), localPos);

        this.currentTouchPos.set(localPos.x, localPos.y);

        // 检查是否移动超过阈值
        const distance = Vec2.distance(this.touchStartPos, this.currentTouchPos);
        if (distance < this.touchThreshold) {
            return;
        }

        // 转换为格子坐标
        const gridPos = this.gridManager?.worldToGrid(localPos.x, localPos.y);
        if (!gridPos) return;

        // 检查是否移动到新格子
        if (this.lastGridPos && (gridPos.x !== this.lastGridPos.x || gridPos.y !== this.lastGridPos.y)) {
            // 检查移动是否有效
            const isValid = this.gridManager?.canMoveTo(
                this.lastGridPos.x, this.lastGridPos.y,
                gridPos.x, gridPos.y
            ) || false;

            if (isValid) {
                // 访问新格子
                this.gridManager?.visitCell(gridPos.x, gridPos.y);
                this.currentGridPos = new Vec2(gridPos.x, gridPos.y);
                this.lastGridPos = new Vec2(gridPos.x, gridPos.y);

                if (this.callbacks.onMove) {
                    this.callbacks.onMove(gridPos, true);
                }
            } else {
                // 无效移动
                if (this.callbacks.onMove) {
                    this.callbacks.onMove(gridPos, false);
                }
            }
        }
    }

    /**
     * 触摸结束处理
     */
    private onTouchEnd(event: EventTouch): void {
        if (!this.enabled) {
            return;
        }

        if (this.isDrawing) {
            this.isDrawing = false;
            const path = this.gridManager?.getCurrentPath() || [];

            if (this.callbacks.onEnd) {
                this.callbacks.onEnd(path);
            }
        }

        this.currentGridPos = null;
        this.lastGridPos = null;
    }

    /**
     * 处理回退
     */
    private handleBacktrack(gridPos: Vec2): void {
        const removedPath = this.gridManager?.backtrackTo(gridPos.x, gridPos.y);

        if (removedPath && removedPath.length > 0 && this.callbacks.onBacktrack) {
            this.callbacks.onBacktrack(removedPath);
        }

        // 设置当前位置为回退后的最后一点
        const lastPoint = this.gridManager?.getLastPathPoint();
        if (lastPoint) {
            this.currentGridPos = new Vec2(lastPoint.x, lastPoint.y);
            this.lastGridPos = new Vec2(lastPoint.x, lastPoint.y);
            this.isDrawing = true;
        }
    }

    /**
     * 获取当前触摸数据
     */
    public getTouchData(): TouchEventData {
        return {
            startPos: { x: this.touchStartPos.x, y: this.touchStartPos.y },
            currentPos: { x: this.currentTouchPos.x, y: this.currentTouchPos.y },
            gridPos: this.currentGridPos ? { x: this.currentGridPos.x, y: this.currentGridPos.y } : null,
            isValid: this.isDrawing,
        };
    }

    /**
     * 检查是否正在绘制
     */
    public getIsDrawing(): boolean {
        return this.isDrawing;
    }

    /**
     * 获取当前格子位置
     */
    public getCurrentGridPos(): Vec2 | null {
        return this.currentGridPos;
    }
}