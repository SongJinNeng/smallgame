/**
 * 碰撞检测系统 - 《墨韵飞花》
 * Collision detection system for Ink Blossom game
 */

import { Vec2 } from 'cc';
import { Petal } from './Petal';
import { Bullet } from './Bullet';
import { InkDrop } from './InkDrop';
import { Enemy } from './Enemy';

export class CollisionSystem {
    /**
     * 圆形与圆形碰撞检测
     */
    static circleCircleCollision(
        a: { position: Vec2; radius: number },
        b: { position: Vec2; radius: number }
    ): boolean {
        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < a.radius + b.radius;
    }

    /**
     * 检查玩家是否被弹幕击中
     */
    static checkPlayerHit(player: Petal, bullets: Bullet[]): Bullet | null {
        if (player.isInvincible()) return null;

        for (const bullet of bullets) {
            if (!bullet.active) continue;
            if (this.circleCircleCollision(player, bullet)) {
                return bullet;
            }
        }
        return null;
    }

    /**
     * 检查敌人是否被墨滴击中
     */
    static checkEnemyHit(enemy: Enemy, inkDrops: InkDrop[]): InkDrop | null {
        if (!enemy.active) return null;

        for (const drop of inkDrops) {
            if (!drop.active) continue;
            if (this.circleCircleCollision(enemy, drop)) {
                return drop;
            }
        }
        return null;
    }

    /**
     * 检查所有敌人的碰撞
     */
    static checkAllEnemiesHit(
        enemies: Enemy[],
        inkDrops: InkDrop[]
    ): { enemy: Enemy; drop: InkDrop }[] {
        const hits: { enemy: Enemy; drop: InkDrop }[] = [];

        for (const enemy of enemies) {
            if (!enemy.active) continue;
            
            for (const drop of inkDrops) {
                if (!drop.active) continue;
                
                if (this.circleCircleCollision(enemy, drop)) {
                    hits.push({ enemy, drop });
                    break; // 一个敌人每次只受一个墨滴影响
                }
            }
        }

        return hits;
    }

    /**
     * 检查玩家是否收集到道具
     */
    static checkCollectible<T extends { position: Vec2; radius: number }>(
        player: Petal,
        collectibles: T[]
    ): T | null {
        for (const item of collectibles) {
            if (this.circleCircleCollision(player, item)) {
                return item;
            }
        }
        return null;
    }

    /**
     * 点是否在圆形范围内
     */
    static isPointInCircle(point: Vec2, center: Vec2, radius: number): boolean {
        const dx = point.x - center.x;
        const dy = point.y - center.y;
        return dx * dx + dy * dy < radius * radius;
    }
}