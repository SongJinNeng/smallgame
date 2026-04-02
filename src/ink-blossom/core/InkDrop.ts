/**
 * 墨滴类（玩家攻击） - 《墨韵飞花》
 * InkDrop class for Ink Blossom game
 */

import { Vec2 } from 'cc';

export class InkDrop {
    /** 位置 */
    position: Vec2;
    /** 速度向量 */
    velocity: Vec2;
    /** 伤害值 */
    damage: number = 1;
    /** 碰撞半径 */
    radius: number = 10;
    /** 是否激活 */
    active: boolean = true;
    /** 连击加成 */
    comboBonus: number = 0;

    constructor() {
        this.position = new Vec2(0, 0);
        this.velocity = new Vec2(0, 0);
    }

    /**
     * 初始化墨滴
     */
    init(x: number, y: number, targetX: number, targetY: number, speed: number = 500): void {
        this.position.set(x, y);
        
        // 计算朝向目标的速度
        const direction = new Vec2(targetX - x, targetY - y).normalize();
        this.velocity.set(direction.x * speed, direction.y * speed);
        
        this.active = true;
        this.comboBonus = 0;
    }

    /**
     * 设置连击加成
     */
    setComboBonus(multiplier: number): void {
        this.comboBonus = multiplier - 1; // 额外伤害
        this.radius = 10 + multiplier * 2; // 根据连击增大
    }

    /**
     * 更新墨滴位置
     */
    update(dt: number): void {
        if (!this.active) return;

        this.position.x += this.velocity.x * dt;
        this.position.y += this.velocity.y * dt;
    }

    /**
     * 检查是否超出屏幕边界
     */
    isOutOfBounds(width: number, height: number, margin: number = 50): boolean {
        return (
            this.position.x < -margin ||
            this.position.x > width + margin ||
            this.position.y < -margin ||
            this.position.y > height + margin
        );
    }

    /**
     * 获取总伤害（基础 + 连击加成）
     */
    getTotalDamage(): number {
        return this.damage + this.comboBonus;
    }

    /**
     * 回收
     */
    recycle(): void {
        this.active = false;
    }
}