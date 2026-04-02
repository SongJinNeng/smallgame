/**
 * 玩家花瓣类 - 《墨韵飞花》
 * Player petal class for Ink Blossom game
 */

import { Vec2 } from 'cc';

export class Petal {
    /** 位置 */
    position: Vec2;
    /** 移动速度 */
    speed: number = 300;
    /** 当前生命值 */
    hp: number = 3;
    /** 最大生命值 */
    maxHp: number = 3;
    /** 无敌帧数 */
    invincibleFrames: number = 0;
    /** 最大无敌帧数 */
    maxInvincibleFrames: number = 90; // 1.5秒 at 60fps
    /** 碰撞半径 */
    radius: number = 15;

    constructor(x: number, y: number) {
        this.position = new Vec2(x, y);
    }

    /**
     * 向目标位置移动（平滑插值）
     */
    moveToward(target: Vec2, dt: number): void {
        const direction = new Vec2(
            target.x - this.position.x,
            target.y - this.position.y
        );
        const distance = direction.length();
        
        if (distance > 5) {
            direction.normalize();
            const moveDistance = Math.min(this.speed * dt, distance);
            this.position.x += direction.x * moveDistance;
            this.position.y += direction.y * moveDistance;
        }
    }

    /**
     * 受到伤害
     */
    takeDamage(amount: number = 1): void {
        if (this.invincibleFrames > 0) return;
        
        this.hp -= amount;
        this.invincibleFrames = this.maxInvincibleFrames;
        
        if (this.hp < 0) this.hp = 0;
    }

    /**
     * 是否处于无敌状态
     */
    isInvincible(): boolean {
        return this.invincibleFrames > 0;
    }

    /**
     * 更新状态
     */
    update(dt: number): void {
        if (this.invincibleFrames > 0) {
            this.invincibleFrames--;
        }
    }

    /**
     * 重置状态
     */
    reset(x: number, y: number): void {
        this.position.set(x, y);
        this.hp = this.maxHp;
        this.invincibleFrames = 0;
    }

    /**
     * 是否死亡
     */
    isDead(): boolean {
        return this.hp <= 0;
    }
}