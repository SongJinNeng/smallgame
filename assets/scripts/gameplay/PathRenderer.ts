/**
 * 路径渲染器
 * 负责绘制水墨风格的路径和节点
 */

import { _decorator, Component, Node, Graphics, Color, Vec2, Vec3, tween, UIOpacity } from 'cc';
import { PathPoint, NodeType, InkColors, GameConfig } from '../data/GameData';
import { GridManager } from '../managers/GridManager';

const { ccclass, property } = _decorator;

@ccclass('PathRenderer')
export class PathRenderer extends Component {
    /** 网格管理器 */
    @property(GridManager)
    gridManager: GridManager | null = null;

    /** 路径绘制Graphics */
    @property(Graphics)
    pathGraphics: Graphics | null = null;

    /** 节点绘制Graphics */
    @property(Graphics)
    nodeGraphics: Graphics | null = null;

    /** 障碍物绘制Graphics */
    @property(Graphics)
    obstacleGraphics: Graphics | null = null;

    /** 收集物绘制Graphics */
    @property(Graphics)
    collectibleGraphics: Graphics | null = null;

    /** 路径线宽 */
    @property
    pathWidth: number = 8;

    /** 节点半径 */
    @property
    nodeRadius: number = 20;

    /** 发光半径 */
    @property
    glowRadius: number = 30;

    /** 水墨颜色 */
    private readonly INK_COLOR = new Color().fromHEX(InkColors.Black);
    private readonly INK_COLOR_50 = new Color().fromHEX(InkColors.Black_50);
    private readonly INK_COLOR_30 = new Color().fromHEX(InkColors.Black_30);
    private readonly CINNABAR = new Color().fromHEX(InkColors.Cinnabar);
    private readonly CINNABAR_50 = new Color().fromHEX(InkColors.Cinnabar_50);
    private readonly BAMBOO_GREEN = new Color().fromHEX(InkColors.BambooGreen);
    private readonly WHITE = new Color().fromHEX(InkColors.White);

    /** 当前路径点 */
    private currentPath: PathPoint[] = [];

    /** 节点发光动画时间 */
    private glowTime: number = 0;

    /** 是否正在播放动画 */
    private isAnimating: boolean = false;

    onLoad() {
        // 初始化Graphics
        this.initGraphics();
    }

    /**
     * 初始化Graphics组件
     */
    private initGraphics(): void {
        if (!this.pathGraphics) {
            const pathNode = new Node('PathGraphics');
            pathNode.setParent(this.node);
            this.pathGraphics = pathNode.addComponent(Graphics);
        }

        if (!this.nodeGraphics) {
            const nodeNode = new Node('NodeGraphics');
            nodeNode.setParent(this.node);
            this.nodeGraphics = nodeNode.addComponent(Graphics);
        }

        if (!this.obstacleGraphics) {
            const obstacleNode = new Node('ObstacleGraphics');
            obstacleNode.setParent(this.node);
            this.obstacleGraphics = obstacleNode.addComponent(Graphics);
        }

        if (!this.collectibleGraphics) {
            const collectibleNode = new Node('CollectibleGraphics');
            collectibleNode.setParent(this.node);
            this.collectibleGraphics = collectibleNode.addComponent(Graphics);
        }
    }

    /**
     * 清除所有绘制
     */
    public clearAll(): void {
        this.pathGraphics?.clear();
        this.nodeGraphics?.clear();
        this.obstacleGraphics?.clear();
        this.collectibleGraphics?.clear();
        this.currentPath = [];
    }

    /**
     * 绘制网格背景
     */
    public drawGrid(gridSize: number, cellSize: number, offset: Vec3): void {
        if (!this.pathGraphics) return;

        const g = this.pathGraphics;
        g.strokeColor = this.INK_COLOR_30;
        g.lineWidth = 1;

        const gridWidth = gridSize * cellSize;
        const gridHeight = gridSize * cellSize;

        // 绘制竖线
        for (let i = 0; i <= gridSize; i++) {
            const x = offset.x + i * cellSize;
            g.moveTo(x, offset.y);
            g.lineTo(x, offset.y + gridHeight);
        }

        // 绘制横线
        for (let i = 0; i <= gridSize; i++) {
            const y = offset.y + i * cellSize;
            g.moveTo(offset.x, y);
            g.lineTo(offset.x + gridWidth, y);
        }

        g.stroke();
    }

    /**
     * 绘制所有节点
     */
    public drawAllNodes(nodes: Array<{ x: number; y: number; type: NodeType }>, offset: Vec3): void {
        if (!this.nodeGraphics || !this.gridManager) return;

        const g = this.nodeGraphics;
        g.clear();

        for (const node of nodes) {
            const worldPos = this.gridManager.gridToWorld(node.x, node.y);
            this.drawNode(worldPos.x + offset.x, worldPos.y + offset.y, node.type);
        }
    }

    /**
     * 绘制单个节点
     */
    private drawNode(x: number, y: number, type: NodeType): void {
        if (!this.nodeGraphics) return;

        const g = this.nodeGraphics;
        const radius = this.nodeRadius;

        // 绘制发光效果（多层渐变）
        for (let i = 3; i >= 0; i--) {
            const r = radius + (this.glowRadius - radius) * (i / 3);
            const alpha = 0.1 + 0.15 * (1 - i / 3);
            const color = new Color();

            switch (type) {
                case NodeType.Start:
                    // 小熊猫图标 - 橙色
                    color.set(255, 165, 0, Math.floor(255 * alpha));
                    break;
                case NodeType.End:
                    // 竹屋 - 绿色
                    color.set(74, 124, 89, Math.floor(255 * alpha));
                    break;
                default:
                    // 竹子 - 浅灰发光
                    color.set(100, 100, 100, Math.floor(255 * alpha));
            }

            g.fillColor = color;
            g.circle(x, y, r);
            g.fill();
        }

        // 绘制核心
        g.fillColor = this.WHITE;
        g.circle(x, y, radius);
        g.fill();

        // 绘制边框
        g.strokeColor = this.INK_COLOR_50;
        g.lineWidth = 2;
        g.circle(x, y, radius);
        g.stroke();

        // 根据类型绘制图标
        this.drawNodeIcon(x, y, type);
    }

    /**
     * 绘制节点图标
     */
    private drawNodeIcon(x: number, y: number, type: NodeType): void {
        if (!this.nodeGraphics) return;

        const g = this.nodeGraphics;
        const iconSize = this.nodeRadius * 0.6;

        switch (type) {
            case NodeType.Start:
                // 绘制简化的熊猫脸
                g.fillColor = this.INK_COLOR;
                // 脸
                g.circle(x, y, iconSize * 0.8);
                g.fill();
                // 眼睛
                g.fillColor = this.WHITE;
                g.circle(x - iconSize * 0.25, y + iconSize * 0.1, iconSize * 0.2);
                g.circle(x + iconSize * 0.25, y + iconSize * 0.1, iconSize * 0.2);
                g.fill();
                break;

            case NodeType.End:
                // 绘制简化的竹屋
                g.fillColor = this.BAMBOO_GREEN;
                // 屋顶
                g.moveTo(x - iconSize * 0.8, y);
                g.lineTo(x, y + iconSize * 0.6);
                g.lineTo(x + iconSize * 0.8, y);
                g.closePath();
                g.fill();
                // 房身
                g.rect(x - iconSize * 0.5, y - iconSize * 0.8, iconSize, iconSize * 0.8);
                g.fill();
                break;

            default:
                // 绘制竹子符号
                g.strokeColor = this.BAMBOO_GREEN;
                g.lineWidth = 3;
                // 竹竿
                g.moveTo(x, y - iconSize * 0.7);
                g.lineTo(x, y + iconSize * 0.7);
                g.stroke();
                // 竹叶
                g.moveTo(x, y - iconSize * 0.3);
                g.lineTo(x + iconSize * 0.4, y - iconSize * 0.5);
                g.moveTo(x, y);
                g.lineTo(x - iconSize * 0.4, y + iconSize * 0.2);
                g.stroke();
        }
    }

    /**
     * 更新路径
     */
    public updatePath(path: PathPoint[], offset: Vec3): void {
        this.currentPath = path;
        this.drawPath(offset);
    }

    /**
     * 绘制路径（水墨风格）
     */
    private drawPath(offset: Vec3): void {
        if (!this.pathGraphics || this.currentPath.length < 2) return;

        const g = this.pathGraphics;
        g.clear();

        // 绘制水墨效果的多层路径
        // 第一层：外围模糊
        this.drawInkPath(g, this.currentPath, offset, this.pathWidth * 2.5, this.INK_COLOR_30);

        // 第二层：中间层
        this.drawInkPath(g, this.currentPath, offset, this.pathWidth * 1.5, this.INK_COLOR_50);

        // 第三层：核心路径
        this.drawInkPath(g, this.currentPath, offset, this.pathWidth, this.INK_COLOR);
    }

    /**
     * 绘制水墨笔触路径
     */
    private drawInkPath(g: Graphics, path: PathPoint[], offset: Vec3, width: number, color: Color): void {
        if (path.length < 2) return;

        g.strokeColor = color;
        g.lineWidth = width;
        g.lineCap = Graphics.LineCap.ROUND;
        g.lineJoin = Graphics.LineJoin.ROUND;

        // 移动到起点
        g.moveTo(path[0].worldX + offset.x, path[0].worldY + offset.y);

        // 使用贝塞尔曲线绘制平滑路径
        for (let i = 1; i < path.length; i++) {
            const prev = path[i - 1];
            const curr = path[i];

            // 计算控制点
            const midX = (prev.worldX + curr.worldX) / 2 + offset.x;
            const midY = (prev.worldY + curr.worldY) / 2 + offset.y;

            // 二次贝塞尔曲线
            g.quadraticCurveTo(
                prev.worldX + offset.x, prev.worldY + offset.y,
                midX, midY
            );
        }

        // 连接到终点
        const last = path[path.length - 1];
        g.lineTo(last.worldX + offset.x, last.worldY + offset.y);

        g.stroke();
    }

    /**
     * 绘制收集物（露珠）
     */
    public drawCollectibles(collectibles: Array<{ x: number; y: number; collected: boolean }>, offset: Vec3): void {
        if (!this.collectibleGraphics || !this.gridManager) return;

        const g = this.collectibleGraphics;
        g.clear();

        for (const c of collectibles) {
            if (c.collected) continue;

            const worldPos = this.gridManager.gridToWorld(c.x, c.y);
            const x = worldPos.x + offset.x;
            const y = worldPos.y + offset.y;

            // 绘制露珠（朱砂红色圆点）
            // 发光效果
            g.fillColor = this.CINNABAR_50;
            g.circle(x, y, 15);
            g.fill();

            // 核心
            g.fillColor = this.CINNABAR;
            g.circle(x, y, 10);
            g.fill();

            // 高光
            g.fillColor = this.WHITE;
            g.circle(x - 3, y - 3, 3);
            g.fill();
        }
    }

    /**
     * 绘制障碍物（云雾）
     */
    public drawObstacles(obstacles: Array<{ x: number; y: number; opacity: number }>, offset: Vec3): void {
        if (!this.obstacleGraphics || !this.gridManager) return;

        const g = this.obstacleGraphics;
        g.clear();

        for (const o of obstacles) {
            const worldPos = this.gridManager.gridToWorld(o.x, o.y);
            const x = worldPos.x + offset.x;
            const y = worldPos.y + offset.y;

            // 绘制云雾（半透明灰白）
            const opacity = o.opacity || 0.5;
            const cloudColor = new Color(200, 200, 200, Math.floor(255 * opacity));

            g.fillColor = cloudColor;

            // 绘制云朵形状（多个圆组成）
            g.circle(x - 15, y, 25);
            g.fill();
            g.circle(x + 15, y, 25);
            g.fill();
            g.circle(x, y - 10, 30);
            g.fill();
            g.circle(x, y + 10, 20);
            g.fill();
        }
    }

    /**
     * 播放成功动画
     */
    public playSuccessAnimation(callback?: () => void): void {
        if (this.isAnimating) return;
        this.isAnimating = true;

        // 路径发光动画
        const originalWidth = this.pathWidth;

        tween({ width: originalWidth })
            .to(0.3, { width: originalWidth * 2 })
            .to(0.3, { width: originalWidth })
            .call(() => {
                this.isAnimating = false;
                if (callback) callback();
            })
            .start();
    }

    /**
     * 播放失败动画
     */
    public playFailAnimation(callback?: () => void): void {
        if (this.isAnimating) return;
        this.isAnimating = true;

        // 路径抖动动画
        const originalY = this.node.position.y;

        tween(this.node)
            .to(0.05, { position: new Vec3(this.node.position.x, originalY + 10, 0) })
            .to(0.05, { position: new Vec3(this.node.position.x, originalY - 10, 0) })
            .to(0.05, { position: new Vec3(this.node.position.x, originalY + 5, 0) })
            .to(0.05, { position: new Vec3(this.node.position.x, originalY - 5, 0) })
            .to(0.05, { position: new Vec3(this.node.position.x, originalY, 0) })
            .call(() => {
                this.isAnimating = false;
                if (callback) callback();
            })
            .start();
    }

    /**
     * 更新发光动画
     */
    public updateGlow(dt: number): void {
        this.glowTime += dt * GameConfig.NodeGlowSpeed;
        // 触发重绘
        // 可以在这里添加动态发光效果
    }

    /**
     * 高亮显示某个节点
     */
    public highlightNode(x: number, y: number, offset: Vec3): void {
        if (!this.nodeGraphics || !this.gridManager) return;

        const g = this.nodeGraphics;
        const worldPos = this.gridManager.gridToWorld(x, y);

        // 绘制高亮圆环
        g.strokeColor = this.CINNABAR;
        g.lineWidth = 3;
        g.circle(worldPos.x + offset.x, worldPos.y + offset.y, this.nodeRadius + 5);
        g.stroke();
    }

    /**
     * 绘制路径预览（触摸时）
     */
    public drawPathPreview(startX: number, startY: number, endX: number, endY: number, offset: Vec3): void {
        if (!this.pathGraphics) return;

        const g = this.pathGraphics;

        // 临时绘制预览线
        g.strokeColor = this.INK_COLOR_50;
        g.lineWidth = this.pathWidth * 0.5;
        g.moveTo(startX + offset.x, startY + offset.y);
        g.lineTo(endX + offset.x, endY + offset.y);
        g.stroke();
    }
}