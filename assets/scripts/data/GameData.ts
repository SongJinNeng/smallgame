/**
 * 游戏数据类型定义
 * 《墨境逃脱》核心数据结构
 */

/** 节点类型 */
export enum NodeType {
    Empty = 0,      // 空格
    Bamboo = 1,     // 竹子（普通节点）
    Start = 2,      // 起点（小熊猫）
    End = 3,        // 终点（竹屋）
    Rock = 4,       // 落石障碍
}

/** 格子状态 */
export enum CellState {
    Unvisited = 0,  // 未访问
    Visited = 1,    // 已访问
    Current = 2,    // 当前位置
}

/** 障碍物类型 */
export enum ObstacleType {
    Cloud = 0,      // 云雾（移动）
    FallingRock = 1, // 落石（固定）
}

/** 障碍物数据 */
export interface ObstacleData {
    id: number;
    type: ObstacleType;
    startX: number;
    startY: number;
    endX?: number;      // 移动终点X（云雾使用）
    endY?: number;      // 移动终点Y
    speed?: number;     // 移动速度
    delay?: number;    // 延迟出现时间
}

/** 收集物数据 */
export interface CollectibleData {
    id: number;
    x: number;
    y: number;
    type: number;      // 收集物类型（预留）
    score: number;     // 分数值
}

/** 单个格子数据 */
export interface CellData {
    x: number;
    y: number;
    nodeType: NodeType;
    state: CellState;
    hasCollectible: boolean;
    collectibleId?: number;
}

/** 关卡配置数据 */
export interface LevelData {
    id: number;
    name: string;
    gridSize: number;           // 网格大小 (6x6, 8x8等)
    nodes: Array<{              // 所有节点
        x: number;
        y: number;
        type: NodeType;
    }>;
    obstacles: ObstacleData[];  // 障碍物列表
    collectibles: CollectibleData[]; // 收集物列表
    timeLimit: number;          // 时间限制（秒）
    difficulty: number;         // 难度等级 1-5
    nextLevelId?: number;       // 下一关ID
}

/** 游戏状态 */
export enum GameState {
    Idle = 0,       // 空闲
    Playing = 1,    // 游戏中
    Paused = 2,     // 暂停
    Success = 3,    // 成功
    Failed = 4,     // 失败
}

/** 游戏进度数据 */
export interface GameProgress {
    currentLevel: number;
    completedLevels: number[];
    totalScore: number;
    highScores: { [levelId: number]: number };
    collectedDewDrops: number;
}

/** 路径点 */
export interface PathPoint {
    x: number;
    y: number;
    worldX: number;
    worldY: number;
}

/** 触摸事件数据 */
export interface TouchEventData {
    startPos: { x: number; y: number };
    currentPos: { x: number; y: number };
    gridPos: { x: number; y: number } | null;
    isValid: boolean;
}

/** 弹窗类型 */
export enum PopupType {
    Success = 0,    // 成功弹窗
    Failed = 1,     // 失败弹窗
    Pause = 2,      // 暂停弹窗
    Settings = 3,   // 设置弹窗
    Revive = 4,     // 复活弹窗
}

/** 颜色配置（水墨风格） */
export const InkColors = {
    // 主色调
    Black: '#1a1a1a',
    DarkGray: '#333333',
    Gray: '#666666',
    LightGray: '#999999',
    White: '#f5f5f0',

    // 点缀色
    Cinnabar: '#c41e3a',    // 朱砂红
    CinnabarLight: '#e85a71',
    BambooGreen: '#4a7c59', // 竹绿
    BambooLight: '#6b9b7a',

    // 透明度变体
    Black_80: '#1a1a1acc',
    Black_50: '#1a1a1a80',
    Black_30: '#1a1a1a4d',
    Cinnabar_80: '#c41e3acc',
    Cinnabar_50: '#c41e3a80',
};

/** 游戏配置 */
export const GameConfig = {
    // 网格配置
    GridCellSize: 80,
    GridPadding: 40,

    // 时间配置
    DefaultTimeLimit: 30,
    TimeBonusPerCollectible: 2,

    // 分数配置
    ScorePerNode: 10,
    ScorePerCollectible: 50,
    ScorePerSecondLeft: 5,

    // 动画配置
    PathDrawSpeed: 0.3,
    NodeGlowSpeed: 1.5,
    ObstacleMoveSpeed: 0.5,

    // 触摸配置
    TouchThreshold: 10,

    // 难度配置
    DifficultyTimeMultiplier: [1.5, 1.2, 1.0, 0.8, 0.6],
};