/**
 * 网格管理器
 * 负责网格数据管理和路径计算
 */

import { _decorator, Component, Node, Vec2, Vec3 } from 'cc';
import { CellData, CellState, NodeType, LevelData, PathPoint } from '../data/GameData';

const { ccclass, property } = _decorator;

@ccclass('GridManager')
export class GridManager extends Component {
    /** 网格数据 */
    private grid: CellData[][] = [];

    /** 网格大小 */
    private gridSize: number = 6;

    /** 格子尺寸（像素） */
    @property
    cellSize: number = 80;

    /** 网格起始位置（左下角） */
    private gridOrigin: Vec2 = new Vec2(0, 0);

    /** 起点坐标 */
    private startPos: Vec2 = new Vec2(-1, -1);

    /** 终点坐标 */
    private endPos: Vec2 = new Vec2(-1, -1);

    /** 已访问节点数量 */
    private visitedCount: number = 0;

    /** 总节点数量（需要访问的） */
    private totalNodes: number = 0;

    /** 当前路径 */
    private currentPath: PathPoint[] = [];

    /** 网格偏移（用于居中显示） */
    private gridOffset: Vec3 = new Vec3(0, 0, 0);

    /**
     * 初始化网格
     */
    public initGrid(levelData: LevelData): void {
        this.gridSize = levelData.gridSize;
        this.grid = [];
        this.currentPath = [];
        this.visitedCount = 0;
        this.totalNodes = 0;

        // 创建网格数据
        for (let x = 0; x < this.gridSize; x++) {
            this.grid[x] = [];
            for (let y = 0; y < this.gridSize; y++) {
                this.grid[x][y] = {
                    x: x,
                    y: y,
                    nodeType: NodeType.Empty,
                    state: CellState.Unvisited,
                    hasCollectible: false,
                };
            }
        }

        // 设置节点
        for (const node of levelData.nodes) {
            if (this.isValidPosition(node.x, node.y)) {
                this.grid[node.x][node.y].nodeType = node.type;

                if (node.type === NodeType.Start) {
                    this.startPos.set(node.x, node.y);
                } else if (node.type === NodeType.End) {
                    this.endPos.set(node.x, node.y);
                }

                // 统计需要访问的节点
                if (node.type !== NodeType.Empty && node.type !== NodeType.Rock) {
                    this.totalNodes++;
                }
            }
        }

        // 设置收集物
        for (const collectible of levelData.collectibles) {
            if (this.isValidPosition(collectible.x, collectible.y)) {
                this.grid[collectible.x][collectible.y].hasCollectible = true;
                this.grid[collectible.x][collectible.y].collectibleId = collectible.id;
            }
        }

        // 计算网格偏移（居中）
        this.calculateGridOffset();

        console.log(`Grid initialized: ${this.gridSize}x${this.gridSize}, total nodes: ${this.totalNodes}`);
    }

    /**
     * 计算网格偏移使网格居中显示
     */
    private calculateGridOffset(): void {
        const gridWidth = this.gridSize * this.cellSize;
        const gridHeight = this.gridSize * this.cellSize;

        this.gridOffset = new Vec3(-gridWidth / 2, -gridHeight / 2, 0);
    }

    /**
     * 获取网格偏移
     */
    public getGridOffset(): Vec3 {
        return this.gridOffset.clone();
    }

    /**
     * 检查位置是否有效
     */
    public isValidPosition(x: number, y: number): boolean {
        return x >= 0 && x < this.gridSize && y >= 0 && y < this.gridSize;
    }

    /**
     * 获取格子数据
     */
    public getCell(x: number, y: number): CellData | null {
        if (!this.isValidPosition(x, y)) {
            return null;
        }
        return this.grid[x][y];
    }

    /**
     * 格子坐标转世界坐标
     */
    public gridToWorld(x: number, y: number): Vec2 {
        const worldX = x * this.cellSize + this.cellSize / 2 + this.gridOffset.x;
        const worldY = y * this.cellSize + this.cellSize / 2 + this.gridOffset.y;
        return new Vec2(worldX, worldY);
    }

    /**
     * 世界坐标转格子坐标
     */
    public worldToGrid(worldX: number, worldY: number): Vec2 | null {
        const localX = worldX - this.gridOffset.x;
        const localY = worldY - this.gridOffset.y;

        const gridX = Math.floor(localX / this.cellSize);
        const gridY = Math.floor(localY / this.cellSize);

        if (this.isValidPosition(gridX, gridY)) {
            return new Vec2(gridX, gridY);
        }
        return null;
    }

    /**
     * 检查是否可以从当前格子移动到目标格子
     */
    public canMoveTo(fromX: number, fromY: number, toX: number, toY: number): boolean {
        // 检查目标位置有效性
        if (!this.isValidPosition(toX, toY)) {
            return false;
        }

        // 检查是否相邻（只能水平或垂直移动）
        const dx = Math.abs(toX - fromX);
        const dy = Math.abs(toY - fromY);
        if ((dx === 1 && dy === 0) || (dx === 0 && dy === 1)) {
            // 相邻，继续检查
        } else {
            return false;
        }

        const targetCell = this.grid[toX][toY];

        // 检查是否已访问
        if (targetCell.state === CellState.Visited) {
            return false;
        }

        // 检查是否是障碍物（落石）
        if (targetCell.nodeType === NodeType.Rock) {
            return false;
        }

        return true;
    }

    /**
     * 访问格子
     */
    public visitCell(x: number, y: number): boolean {
        const cell = this.getCell(x, y);
        if (!cell) return false;

        if (cell.state === CellState.Visited) {
            return false;
        }

        cell.state = CellState.Visited;
        this.visitedCount++;

        // 添加到路径
        const worldPos = this.gridToWorld(x, y);
        this.currentPath.push({
            x: x,
            y: y,
            worldX: worldPos.x,
            worldY: worldPos.y,
        });

        return true;
    }

    /**
     * 回退到指定格子
     */
    public backtrackTo(x: number, y: number): PathPoint[] {
        const removedPath: PathPoint[] = [];

        // 找到目标格子之后的路径
        const targetIndex = this.currentPath.findIndex(p => p.x === x && p.y === y);
        if (targetIndex === -1) return removedPath;

        // 移除之后的路径
        while (this.currentPath.length > targetIndex + 1) {
            const point = this.currentPath.pop()!;
            removedPath.push(point);

            // 更新格子状态
            const cell = this.getCell(point.x, point.y);
            if (cell) {
                cell.state = CellState.Unvisited;
                this.visitedCount--;
            }
        }

        return removedPath;
    }

    /**
     * 检查是否完成所有节点
     */
    public isAllNodesVisited(): boolean {
        return this.visitedCount >= this.totalNodes;
    }

    /**
     * 获取起点
     */
    public getStartPos(): Vec2 {
        return this.startPos.clone();
    }

    /**
     * 获取终点
     */
    public getEndPos(): Vec2 {
        return this.endPos.clone();
    }

    /**
     * 获取当前路径
     */
    public getCurrentPath(): PathPoint[] {
        return [...this.currentPath];
    }

    /**
     * 获取路径长度
     */
    public getPathLength(): number {
        return this.currentPath.length;
    }

    /**
     * 检查路径是否包含指定格子
     */
    public isPathContains(x: number, y: number): boolean {
        return this.currentPath.some(p => p.x === x && p.y === y);
    }

    /**
     * 获取路径最后一点
     */
    public getLastPathPoint(): PathPoint | null {
        if (this.currentPath.length === 0) return null;
        return this.currentPath[this.currentPath.length - 1];
    }

    /**
     * 获取访问进度
     */
    public getProgress(): { visited: number; total: number } {
        return {
            visited: this.visitedCount,
            total: this.totalNodes,
        };
    }

    /**
     * 获取格子尺寸
     */
    public getCellSize(): number {
        return this.cellSize;
    }

    /**
     * 获取网格大小
     */
    public getGridSize(): number {
        return this.gridSize;
    }

    /**
     * 重置网格状态
     */
    public resetGrid(): void {
        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                this.grid[x][y].state = CellState.Unvisited;
            }
        }
        this.currentPath = [];
        this.visitedCount = 0;
    }

    /**
     * 获取所有需要访问的节点
     */
    public getAllTargetNodes(): Array<{ x: number; y: number; type: NodeType }> {
        const nodes: Array<{ x: number; y: number; type: NodeType }> = [];

        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                const cell = this.grid[x][y];
                if (cell.nodeType === NodeType.Bamboo ||
                    cell.nodeType === NodeType.Start ||
                    cell.nodeType === NodeType.End) {
                    nodes.push({ x, y, type: cell.nodeType });
                }
            }
        }

        return nodes;
    }

    /**
     * 检查收集物
     */
    public checkCollectible(x: number, y: number): number | null {
        const cell = this.getCell(x, y);
        if (cell && cell.hasCollectible) {
            const collectibleId = cell.collectibleId;
            cell.hasCollectible = false;
            cell.collectibleId = undefined;
            return collectibleId;
        }
        return null;
    }
}