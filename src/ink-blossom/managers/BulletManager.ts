/**
 * 弹幕管理器 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';
import { Bullet, BulletType } from '../core/Bullet';

export class BulletManager {
    private pool: Bullet[] = [];
    private activeBullets: Bullet[] = [];
    private poolSize: number = 200;
    private screenWidth: number = 750;
    private screenHeight: number = 1334;

    constructor() {
        // 预分配对象池
        for (let i = 0; i < this.poolSize; i++) {
            this.pool.push(new Bullet());
        }
    }

    /** 从对象池获取一个弹幕 */
    private getBullet(): Bullet {
        const bullet = this.pool.find(b => !b.active);
        if (bullet) return bullet;
        // 池满时新建
        const newBullet = new Bullet();
        this.pool.push(newBullet);
        return newBullet;
    }

    /** 生成弹幕 */
    spawn(x: number, y: number, vx: number, vy: number, type: BulletType = BulletType.INK_DOT): Bullet {
        const bullet = this.getBullet();
        bullet.init(x, y, vx, vy, type);
        if (!this.activeBullets.includes(bullet)) {
            this.activeBullets.push(bullet);
        }
        return bullet;
    }

    /** 每帧更新 */
    update(dt: number): void {
        for (const bullet of this.activeBullets) {
            if (!bullet.active) continue;
            bullet.update(dt);
            if (bullet.isOutOfBounds(this.screenWidth, this.screenHeight)) {
                bullet.recycle();
            }
        }
        // 清理非活跃弹幕
        this.activeBullets = this.activeBullets.filter(b => b.active);
    }

    /** 清除所有弹幕（技能：墨花绽放） */
    clearAll(): void {
        for (const bullet of this.activeBullets) {
            bullet.recycle();
        }
        this.activeBullets = [];
    }

    /** 减速所有弹幕（技能：墨境缓流） */
    slowAll(factor: number = 0.5): void {
        for (const bullet of this.activeBullets) {
            bullet.velocity.x *= factor;
            bullet.velocity.y *= factor;
        }
    }

    getActiveBullets(): Bullet[] {
        return this.activeBullets;
    }

    getCount(): number {
        return this.activeBullets.length;
    }
}