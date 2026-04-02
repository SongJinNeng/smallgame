/**
 * Boss 战斗系统优化 - 《墨韵飞花》
 * 增强 Boss 的攻击模式、AI 逻辑和视觉效果
 */

import { Vec2 } from 'cc';

// ========== Boss 基类 ==========
export abstract class BossBase {
    protected id: string;
    protected position: Vec2;
    protected hp: number;
    protected maxHp: number;
    protected active: boolean = true;
    protected attackCooldown: number = 0;
    protected phase: number = 1; // Boss 分阶段
    protected attackPattern: number = 0;

    constructor(id: string, x: number, y: number, maxHp: number) {
        this.id = id;
        this.position = new Vec2(x, y);
        this.maxHp = maxHp;
        this.hp = maxHp;
    }

    // ========== 更新 ==========
    update(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (!this.active) return;

        this.updatePhase();
        this.updateAttackCooldown(dt);
        this.updateMovement(dt, playerPos);
        this.updateAttack(dt, playerPos, bulletManager);
    }

    // ========== 阶段管理 ==========
    protected updatePhase(): void {
        const hpPercent = this.hp / this.maxHp;
        
        if (hpPercent > 0.66) {
            this.phase = 1; // 第一阶段：正常
        } else if (hpPercent > 0.33) {
            this.phase = 2; // 第二阶段：加速
        } else {
            this.phase = 3; // 第三阶段：狂暴
        }
    }

    // ========== 攻击冷却 ==========
    protected updateAttackCooldown(dt: number): void {
        if (this.attackCooldown > 0) {
            this.attackCooldown -= dt;
        }
    }

    // ========== 移动 ==========
    protected abstract updateMovement(dt: number, playerPos: Vec2): void;

    // ========== 攻击 ==========
    protected abstract updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void;

    // ========== 受伤 ==========
    takeDamage(damage: number): void {
        this.hp -= damage;
        if (this.hp <= 0) {
            this.hp = 0;
            this.active = false;
        }
    }

    // ========== 获取信息 ==========
    getPosition(): Vec2 { return this.position; }
    getHp(): number { return this.hp; }
    getMaxHp(): number { return this.maxHp; }
    isActive(): boolean { return this.active; }
    getPhase(): number { return this.phase; }
}

// ========== 麒麟 Boss ==========
export class InkKirinOptimized extends BossBase {
    private moveDirection: Vec2 = new Vec2(1, 0);
    private moveSpeed: number = 100;

    constructor(x: number, y: number, maxHp: number) {
        super('kirin', x, y, maxHp);
    }

    protected updateMovement(dt: number, playerPos: Vec2): void {
        // 根据阶段改变移动速度
        const speedMultiplier = 1 + (this.phase - 1) * 0.5;
        const speed = this.moveSpeed * speedMultiplier;

        // 在屏幕范围内移动
        this.position.x += this.moveDirection.x * speed * dt;
        
        if (this.position.x < 100 || this.position.x > 650) {
            this.moveDirection.x *= -1;
        }
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

        // 根据阶段选择不同的攻击模式
        switch (this.phase) {
            case 1:
                this.attackPattern1(playerPos, bulletManager);
                this.attackCooldown = 2;
                break;
            case 2:
                this.attackPattern2(playerPos, bulletManager);
                this.attackCooldown = 1.5;
                break;
            case 3:
                this.attackPattern3(playerPos, bulletManager);
                this.attackCooldown = 1;
                break;
        }
    }

    // 攻击模式 1：直线射击
    private attackPattern1(playerPos: Vec2, bulletManager: any): void {
        const dir = new Vec2(playerPos.x - this.position.x, playerPos.y - this.position.y).normalize();
        bulletManager.spawn(this.position.x, this.position.y, dir.x * 200, dir.y * 200);
    }

    // 攻击模式 2：扇形射击
    private attackPattern2(playerPos: Vec2, bulletManager: any): void {
        const baseDir = new Vec2(playerPos.x - this.position.x, playerPos.y - this.position.y).normalize();
        
        for (let i = -1; i <= 1; i++) {
            const angle = Math.atan2(baseDir.y, baseDir.x) + (i * Math.PI / 6);
            const dir = new Vec2(Math.cos(angle), Math.sin(angle));
            bulletManager.spawn(this.position.x, this.position.y, dir.x * 200, dir.y * 200);
        }
    }

    // 攻击模式 3：圆形射击
    private attackPattern3(playerPos: Vec2, bulletManager: any): void {
        const bulletCount = 8;
        for (let i = 0; i < bulletCount; i++) {
            const angle = (i / bulletCount) * Math.PI * 2;
            const dir = new Vec2(Math.cos(angle), Math.sin(angle));
            bulletManager.spawn(this.position.x, this.position.y, dir.x * 200, dir.y * 200);
        }
    }
}

// ========== 凤凰 Boss ==========
export class InkPhoenixOptimized extends BossBase {
    private movePhase: number = 0;
    private moveTimer: number = 0;

    constructor(x: number, y: number, maxHp: number) {
        super('phoenix', x, y, maxHp);
    }

    protected updateMovement(dt: number, playerPos: Vec2): void {
        this.moveTimer += dt;

        // 每 3 秒改变一次移动方向
        if (this.moveTimer > 3) {
            this.moveTimer = 0;
            this.movePhase = (this.movePhase + 1) % 4;
        }

        const speed = 80 * (1 + (this.phase - 1) * 0.3);

        switch (this.movePhase) {
            case 0: this.position.x += speed * dt; break;
            case 1: this.position.x -= speed * dt; break;
            case 2: this.position.y += speed * dt; break;
            case 3: this.position.y -= speed * dt; break;
        }

        // 边界检查
        this.position.x = Math.max(50, Math.min(700, this.position.x));
        this.position.y = Math.max(50, Math.min(1350, this.position.y));
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

        switch (this.phase) {
            case 1:
                this.fireSpread(playerPos, bulletManager, 5);
                this.attackCooldown = 2;
                break;
            case 2:
                this.fireSpread(playerPos, bulletManager, 7);
                this.attackCooldown = 1.5;
                break;
            case 3:
                this.fireSpread(playerPos, bulletManager, 10);
                this.attackCooldown = 1;
                break;
        }
    }

    private fireSpread(playerPos: Vec2, bulletManager: any, count: number): void {
        const baseDir = new Vec2(playerPos.x - this.position.x, playerPos.y - this.position.y).normalize();
        const baseAngle = Math.atan2(baseDir.y, baseDir.x);

        for (let i = 0; i < count; i++) {
            const angle = baseAngle + ((i - count / 2) * Math.PI / 8);
            const dir = new Vec2(Math.cos(angle), Math.sin(angle));
            bulletManager.spawn(this.position.x, this.position.y, dir.x * 180, dir.y * 180);
        }
    }
}

// ========== 龙 Boss ==========
export class InkDragonOptimized extends BossBase {
    private spiralAngle: number = 0;
    private spiralRadius: number = 150;
    private centerX: number = 375;
    private centerY: number = 800;

    constructor(x: number, y: number, maxHp: number) {
        super('dragon', x, y, maxHp);
    }

    protected updateMovement(dt: number, playerPos: Vec2): void {
        // 螺旋运动
        this.spiralAngle += (1 + (this.phase - 1) * 0.5) * dt;
        
        const radiusMultiplier = 1 + (this.phase - 1) * 0.2;
        this.position.x = this.centerX + Math.cos(this.spiralAngle) * this.spiralRadius * radiusMultiplier;
        this.position.y = this.centerY + Math.sin(this.spiralAngle) * this.spiralRadius * radiusMultiplier;
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

        switch (this.phase) {
            case 1:
                this.attackWave(playerPos, bulletManager, 3);
                this.attackCooldown = 2.5;
                break;
            case 2:
                this.attackWave(playerPos, bulletManager, 5);
                this.attackCooldown = 2;
                break;
            case 3:
                this.attackWave(playerPos, bulletManager, 8);
                this.attackCooldown = 1.5;
                break;
        }
    }

    private attackWave(playerPos: Vec2, bulletManager: any, waveCount: number): void {
        for (let w = 0; w < waveCount; w++) {
            const angle = (w / waveCount) * Math.PI * 2;
            const dir = new Vec2(Math.cos(angle), Math.sin(angle));
            bulletManager.spawn(this.position.x, this.position.y, dir.x * 150, dir.y * 150);
        }
    }
}

// ========== Boss 管理器 ==========
export class BossManager {
    private bosses: Map<string, BossBase> = new Map();

    createBoss(type: string, x: number, y: number, hp: number): BossBase {
        let boss: BossBase;

        switch (type) {
            case 'kirin':
                boss = new InkKirinOptimized(x, y, hp);
                break;
            case 'phoenix':
                boss = new InkPhoenixOptimized(x, y, hp);
                break;
            case 'dragon':
                boss = new InkDragonOptimized(x, y, hp);
                break;
            default:
                throw new Error(`Unknown boss type: ${type}`);
        }

        this.bosses.set(boss.id, boss);
        return boss;
    }

    updateAll(dt: number, playerPos: Vec2, bulletManager: any): void {
        for (const boss of this.bosses.values()) {
            if (boss.isActive()) {
                boss.update(dt, playerPos, bulletManager);
            }
        }
    }

    removeBoss(id: string): void {
        this.bosses.delete(id);
    }

    getActiveBosses(): BossBase[] {
        return Array.from(this.bosses.values()).filter(b => b.isActive());
    }

    clear(): void {
        this.bosses.clear();
    }
}
