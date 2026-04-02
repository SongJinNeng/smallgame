/**
 * 敌人类 - 《墨韵飞花》
 * Enemy class for Ink Blossom game
 */

import { Vec2 } from 'cc';
import { BulletType } from './Bullet';

/** 移动模式 */
export enum MovePattern {
    /** 直线移动 */
    STRAIGHT = 'straight',
    /** 波浪移动 */
    WAVE = 'wave',
    /** 追踪玩家 */
    CHASE = 'chase',
    /** 静止 */
    STATIONARY = 'stationary',
}

/** 射击模式 */
export enum ShootPattern {
    /** 喷射 */
    SPRAY = 'spray',
    /** 瞄准玩家 */
    AIMED = 'aimed',
    /** 环形 */
    RING = 'ring',
    /** 无 */
    NONE = 'none',
}

export class Enemy {
    /** ID */
    id: number;
    /** 位置 */
    position: Vec2;
    /** 当前生命值 */
    hp: number;
    /** 最大生命值 */
    maxHp: number;
    /** 移动模式 */
    movePattern: MovePattern;
    /** 射击模式 */
    shootPattern: ShootPattern;
    /** 分数 */
    score: number;
    /** 碰撞半径 */
    radius: number = 30;
    /** 是否激活 */
    active: boolean = true;
    /** 移动速度 */
    moveSpeed: number = 100;
    /** 射击间隔 */
    shootInterval: number = 2;
    /** 射击计时器 */
    private shootTimer: number = 0;
    /** 波浪参数 */
    private waveTime: number = 0;
    private waveAmplitude: number = 50;
    private baseY: number = 0;

    constructor(id: number) {
        this.id = id;
        this.position = new Vec2(0, 0);
    }

    /**
     * 初始化敌人
     */
    init(
        x: number, 
        y: number, 
        hp: number,
        movePattern: MovePattern = MovePattern.STRAIGHT,
        shootPattern: ShootPattern = ShootPattern.SPRAY,
        score: number = 100
    ): void {
        this.position.set(x, y);
        this.hp = hp;
        this.maxHp = hp;
        this.movePattern = movePattern;
        this.shootPattern = shootPattern;
        this.score = score;
        this.active = true;
        this.shootTimer = Math.random() * this.shootInterval; // 随机初始射击时间
        this.baseY = y;
        this.waveTime = 0;
    }

    /**
     * 更新敌人状态
     */
    update(dt: number, playerPosition?: Vec2): void {
        if (!this.active) return;

        // 更新移动
        switch (this.movePattern) {
            case MovePattern.STRAIGHT:
                this.position.y -= this.moveSpeed * dt;
                break;
            case MovePattern.WAVE:
                this.waveTime += dt;
                this.position.y -= this.moveSpeed * dt;
                this.position.x = this.position.x + Math.sin(this.waveTime * 2) * this.waveAmplitude * dt;
                break;
            case MovePattern.CHASE:
                if (playerPosition) {
                    const direction = new Vec2(
                        playerPosition.x - this.position.x,
                        playerPosition.y - this.position.y
                    ).normalize();
                    this.position.x += direction.x * this.moveSpeed * dt * 0.5;
                    this.position.y += direction.y * this.moveSpeed * dt * 0.5;
                }
                break;
            case MovePattern.STATIONARY:
                // 不移动
                break;
        }

        // 更新射击计时器
        this.shootTimer += dt;
    }

    /**
     * 检查是否应该射击
     */
    shouldShoot(): boolean {
        if (this.shootTimer >= this.shootInterval) {
            this.shootTimer = 0;
            return true;
        }
        return false;
    }

    /**
     * 受到伤害
     */
    takeDamage(amount: number): void {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.active = false;
        }
    }

    /**
     * 是否死亡
     */
    isDead(): boolean {
        return this.hp <= 0;
    }

    /**
     * 检查是否超出屏幕
     */
    isOutOfBounds(height: number, margin: number = 100): boolean {
        return this.position.y < -margin || this.position.y > height + margin;
    }
}