/**
 * 敌人管理器 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';
import { Enemy, MovePattern, ShootPattern } from '../core/Enemy';

export interface EnemySpawnConfig {
    type: string;
    hp: number;
    score: number;
}

export class EnemyManager {
    private enemies: Enemy[] = [];
    private idCounter: number = 0;
    private spawnTimer: number = 0;
    private spawnInterval: number = 2;
    private maxEnemies: number = 10;
    private totalSpawned: number = 0;
    private targetCount: number = 5;

    /** 初始化关卡敌人配置 */
    init(interval: number, count: number): void {
        this.spawnInterval = interval;
        this.targetCount = count;
        this.totalSpawned = 0;
        this.enemies = [];
        this.spawnTimer = 0;
    }

    /** 更新 */
    update(dt: number, playerPos: Vec2): void {
        // 更新现有敌人
        for (const enemy of this.enemies) {
            if (!enemy.active) continue;
            enemy.update(dt, playerPos);
            
            // 出界移除
            if (enemy.position.y < -100) {
                enemy.active = false;
            }
        }
        
        // 清理非活跃敌人
        this.enemies = this.enemies.filter(e => e.active);

        // 生成新敌人
        if (this.totalSpawned < this.targetCount && this.enemies.length < this.maxEnemies) {
            this.spawnTimer += dt;
            if (this.spawnTimer >= this.spawnInterval) {
                this.spawnTimer = 0;
                this.spawnEnemy();
            }
        }
    }

    /** 生成敌人 */
    spawnEnemy(config?: EnemySpawnConfig): Enemy {
        const enemy = new Enemy(this.idCounter++);
        const x = 80 + Math.random() * 590;
        
        if (config) {
            enemy.init(
                x, 1400,
                config.hp,
                MovePattern.WAVE,
                ShootPattern.AIMED,
                config.score
            );
        } else {
            // 默认配置
            enemy.init(
                x, 1400,
                10,
                Math.random() > 0.5 ? MovePattern.WAVE : MovePattern.STRAIGHT,
                ShootPattern.AIMED,
                100
            );
        }
        
        this.enemies.push(enemy);
        this.totalSpawned++;
        return enemy;
    }

    /** 获取所有活跃敌人 */
    getEnemies(): Enemy[] {
        return this.enemies.filter(e => e.active);
    }

    /** 所有敌人是否已生成完毕 */
    allSpawned(): boolean {
        return this.totalSpawned >= this.targetCount;
    }

    /** 所有敌人是否已清除 */
    allCleared(): boolean {
        return this.allSpawned() && this.enemies.length === 0;
    }

    /** 清除所有敌人 */
    clearAll(): void {
        this.enemies = [];
    }
}