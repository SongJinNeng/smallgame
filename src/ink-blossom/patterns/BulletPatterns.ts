/**
 * 环形弹幕模式 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';
import { BulletManager } from '../managers/BulletManager';
import { BulletType } from '../core/Bullet';

export class RingPattern {
    bulletCount: number;
    bulletSpeed: number;

    constructor(count: number = 12, speed: number = 200) {
        this.bulletCount = count;
        this.bulletSpeed = speed;
    }

    execute(position: Vec2, bulletManager: BulletManager): void {
        for (let i = 0; i < this.bulletCount; i++) {
            const angle = (Math.PI * 2 * i) / this.bulletCount;
            const vx = Math.cos(angle) * this.bulletSpeed;
            const vy = Math.sin(angle) * this.bulletSpeed;
            bulletManager.spawn(position.x, position.y, vx, vy, BulletType.INK_RING);
        }
    }
}

export class SprayPattern {
    bulletCount: number;
    bulletSpeed: number;
    sprayAngle: number; // 扇形角度（弧度）

    constructor(count: number = 8, speed: number = 250, angle: number = Math.PI / 3) {
        this.bulletCount = count;
        this.bulletSpeed = speed;
        this.sprayAngle = angle;
    }

    execute(position: Vec2, targetPosition: Vec2, bulletManager: BulletManager): void {
        const baseAngle = Math.atan2(
            targetPosition.y - position.y,
            targetPosition.x - position.x
        );
        const startAngle = baseAngle - this.sprayAngle / 2;
        const step = this.bulletCount > 1 ? this.sprayAngle / (this.bulletCount - 1) : 0;

        for (let i = 0; i < this.bulletCount; i++) {
            const angle = startAngle + step * i;
            const vx = Math.cos(angle) * this.bulletSpeed;
            const vy = Math.sin(angle) * this.bulletSpeed;
            bulletManager.spawn(position.x, position.y, vx, vy, BulletType.INK_DOT);
        }
    }
}

export class WavePattern {
    bulletCount: number;
    bulletSpeed: number;

    constructor(count: number = 6, speed: number = 180) {
        this.bulletCount = count;
        this.bulletSpeed = speed;
    }

    execute(position: Vec2, bulletManager: BulletManager): void {
        for (let i = 0; i < this.bulletCount; i++) {
            const angle = -Math.PI / 2 + (i - this.bulletCount / 2) * 0.2;
            const vx = Math.cos(angle) * this.bulletSpeed;
            const vy = Math.sin(angle) * this.bulletSpeed;
            bulletManager.spawn(position.x, position.y, vx, vy, BulletType.INK_WAVE);
        }
    }
}