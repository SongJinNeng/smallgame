/**
 * Boss基类 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';
import { BulletManager } from '../managers/BulletManager';

export interface BossPhase {
    hpThreshold: number;  // 触发血量百分比
    patterns: string[];    // 该阶段使用的弹幕模式
}

export class Boss {
    name: string;
    hp: number;
    maxHp: number;
    position: Vec2;
    radius: number;
    phases: BossPhase[];
    currentPhaseIndex: number;
    active: boolean;
    shootTimer: number;
    shootInterval: number;

    constructor() {
        this.position = new Vec2(0, 0);
        this.phases = [];
        this.currentPhaseIndex = 0;
        this.active = false;
        this.shootTimer = 0;
        this.shootInterval = 1.5;
        this.radius = 60;
    }

    init(x: number, y: number, hp: number): void {
        this.position.set(x, y);
        this.hp = hp;
        this.maxHp = hp;
        this.active = true;
        this.currentPhaseIndex = 0;
        this.shootTimer = 0;
    }

    takeDamage(amount: number): void {
        this.hp = Math.max(0, this.hp - amount);
        this.updatePhase();
        if (this.hp <= 0) {
            this.active = false;
        }
    }

    updatePhase(): void {
        const hpPercent = this.hp / this.maxHp;
        for (let i = 0; i < this.phases.length; i++) {
            if (hpPercent <= this.phases[i].hpThreshold) {
                this.currentPhaseIndex = i;
                break;
            }
        }
    }

    getCurrentPhase(): BossPhase {
        return this.phases[this.currentPhaseIndex];
    }

    isDead(): boolean {
        return this.hp <= 0;
    }

    update(dt: number, playerPos: Vec2, bulletManager: BulletManager): void {
        // 子类实现
    }

    getHpPercent(): number {
        return this.hp / this.maxHp;
    }
}