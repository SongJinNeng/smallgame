/**
 * 道具系统 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';

/** 道具类型 */
export enum ItemType {
    HP_RESTORE = 'hp_restore',     // 回血
    SHIELD = 'shield',             // 护盾
    CLEAR_SCREEN = 'clear_screen', // 清屏
    SCORE_BONUS = 'score_bonus',   // 分数加成
    SPEED_UP = 'speed_up',         // 加速
}

export interface ItemConfig {
    type: ItemType;
    name: string;
    description: string;
    duration: number;      // 持续时间（秒），0表示即时
    value: number;         // 效果值
    dropRate: number;      // 掉落概率 0-1
    score: number;         // 分数
}

/** 道具配置 */
export const ITEM_CONFIGS: Record<ItemType, ItemConfig> = {
    [ItemType.HP_RESTORE]: {
        type: ItemType.HP_RESTORE,
        name: '朱砂露珠',
        description: '恢复1点生命',
        duration: 0,
        value: 1,
        dropRate: 0.15,
        score: 50,
    },
    [ItemType.SHIELD]: {
        type: ItemType.SHIELD,
        name: '墨盾',
        description: '3秒无敌',
        duration: 3,
        value: 0,
        dropRate: 0.08,
        score: 100,
    },
    [ItemType.CLEAR_SCREEN]: {
        type: ItemType.CLEAR_SCREEN,
        name: '墨花',
        description: '清除所有弹幕',
        duration: 0,
        value: 0,
        dropRate: 0.05,
        score: 80,
    },
    [ItemType.SCORE_BONUS]: {
        type: ItemType.SCORE_BONUS,
        name: '金币',
        description: '+500分',
        duration: 0,
        value: 500,
        dropRate: 0.2,
        score: 500,
    },
    [ItemType.SPEED_UP]: {
        type: ItemType.SPEED_UP,
        name: '疾风',
        description: '移动速度+50%，持续5秒',
        duration: 5,
        value: 1.5,
        dropRate: 0.1,
        score: 30,
    },
};

/** 道具类 */
export class Item {
    id: number;
    type: ItemType;
    position: Vec2;
    radius: number = 20;
    active: boolean = true;
    velocity: Vec2;
    config: ItemConfig;

    private static idCounter = 0;

    constructor(type: ItemType) {
        this.id = Item.idCounter++;
        this.type = type;
        this.position = new Vec2(0, 0);
        this.velocity = new Vec2(0, -80); // 缓慢下落
        this.config = ITEM_CONFIGS[type];
    }

    init(x: number, y: number): void {
        this.position.set(x, y);
        this.active = true;
    }

    update(dt: number): void {
        if (!this.active) return;
        this.position.x += this.velocity.x * dt;
        this.position.y += this.velocity.y * dt;
    }

    isOutOfBounds(screenHeight: number): boolean {
        return this.position.y < -50;
    }

    recycle(): void {
        this.active = false;
    }
}

/** 道具管理器 */
export class ItemManager {
    private items: Item[] = [];
    private pool: Map<ItemType, Item[]> = new Map();

    /** 敌人死亡时尝试掉落道具 */
    tryDropItem(x: number, y: number): Item | null {
        // 遍历所有道具类型，按掉落率随机
        for (const type of Object.values(ItemType)) {
            const config = ITEM_CONFIGS[type];
            if (Math.random() < config.dropRate) {
                return this.spawnItem(type, x, y);
            }
        }
        return null;
    }

    spawnItem(type: ItemType, x: number, y: number): Item {
        // 从对象池获取或新建
        let item = this.getItemFromPool(type);
        if (!item) {
            item = new Item(type);
        }
        item.init(x, y);
        this.items.push(item);
        return item;
    }

    private getItemFromPool(type: ItemType): Item | null {
        const pool = this.pool.get(type);
        if (pool && pool.length > 0) {
            return pool.pop()!;
        }
        return null;
    }

    update(dt: number): void {
        for (const item of this.items) {
            if (!item.active) continue;
            item.update(dt);
            if (item.isOutOfBounds(1334)) {
                item.recycle();
            }
        }
        this.items = this.items.filter(i => i.active);
    }

    getItems(): Item[] {
        return this.items.filter(i => i.active);
    }

    removeItem(item: Item): void {
        item.recycle();
        // 回收到对象池
        let pool = this.pool.get(item.type);
        if (!pool) {
            pool = [];
            this.pool.set(item.type, pool);
        }
        pool.push(item);
    }

    clearAll(): void {
        this.items = [];
    }
}