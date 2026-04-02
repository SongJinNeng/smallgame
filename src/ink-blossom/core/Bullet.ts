/**
 * 弹幕类 - 《墨韵飞花》
 * Bullet class for Ink Blossom game
 */

import { Vec2 } from 'cc';

/** 弹幕类型 */
export enum BulletType {
    /** 墨点 - 小圆点，密集 */
    INK_DOT = 'ink_dot',
    /** 墨线 - 直线弹幕 */
    INK_LINE = 'ink_line',
    /** 墨环 - 环形弹幕 */
    INK_RING = 'ink_ring',
    /** 墨波 - 波浪形弹幕 */
    INK_WAVE = 'ink_wave',
    /** 墨雨 - 下落弹幕 */
    INK_RAIN = 'ink_rain',
}

export class Bullet {
    /** 位置 */
    position: Vec2;
    /** 速度向量 */
    velocity: Vec2;
    /** 弹幕类型 */
    type: BulletType;
    /** 伤害值 */
    damage: number = 1;
    /** 碰撞半径 */
    radius: number = 8;
    /** 是否激活 */
    active: boolean = true;
    /** 波浪参数（用于 INK_WAVE 类型） */
    waveAmplitude: number = 0;
    waveFrequency: number = 0;
    waveTime: number = 0;
    /** 初始位置（用于计算波浪） */
    private startPosition: Vec2;

    constructor() {
        this.position = new Vec2(0, 0);
        this.velocity = new Vec2(0, 0);
        this.startPosition = new Vec2(0, 0);
    }

    /**
     * 初始化弹幕
     */
    init(x: number, y: number, vx: number, vy: number, type: BulletType = BulletType.INK_DOT): void {
        this.position.set(x, y);
        this.startPosition.set(x, y);
        this.velocity.set(vx, vy);
        this.type = type;
        this.active = true;
        this.waveTime = 0;

        // 根据类型设置半径
        switch (type) {
            case BulletType.INK_DOT:
                this.radius = 8;
                break;
            case BulletType.INK_LINE:
                this.radius = 6;
                break;
            case BulletType.INK_RING:
                this.radius = 10;
                break;
            case BulletType.INK_WAVE:
                this.radius = 7;
                this.waveAmplitude = 30;
                this.waveFrequency = 5;
                break;
            case BulletType.INK_RAIN:
                this.radius = 5;
                break;
        }
    }

    /**
     * 更新弹幕位置
     */
    update(dt: number): void {
        if (!this.active) return;

        if (this.type === BulletType.INK_WAVE) {
            // 波浪运动
            this.waveTime += dt;
            const waveOffset = Math.sin(this.waveTime * this.waveFrequency) * this.waveAmplitude;
            const perpendicular = new Vec2(-this.velocity.y, this.velocity.x).normalize();
            
            this.position.x += this.velocity.x * dt;
            this.position.y += this.velocity.y * dt;
            
            // 添加波浪偏移
            const baseX = this.startPosition.x + this.velocity.x * this.waveTime;
            const baseY = this.startPosition.y + this.velocity.y * this.waveTime;
            this.position.x = baseX + perpendicular.x * waveOffset;
            this.position.y = baseY + perpendicular.y * waveOffset;
        } else {
            this.position.x += this.velocity.x * dt;
            this.position.y += this.velocity.y * dt;
        }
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
     * 回收到对象池
     */
    recycle(): void {
        this.active = false;
    }
}