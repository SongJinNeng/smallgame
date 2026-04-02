/**
 * 无尽模式 - 《墨韵飞花》
 */
import { Vec2 } from 'cc';
import { Enemy, MovePattern, ShootPattern } from '../core/Enemy';
import { ItemType } from '../core/Item';

/** 波次配置 */
interface WaveConfig {
    wave: number;
    enemyCount: number;
    spawnInterval: number;
    enemyHp: number;
    bulletSpeed: number;
    patterns: string[];
}

export class EndlessMode {
    private wave: number = 1;
    private waveTimer: number = 0;
    private waveDuration: number = 30; // 每波30秒
    private spawnTimer: number = 0;
    private enemyCount: number = 0;
    private spawnedThisWave: number = 0;
    private isActive: boolean = false;

    // 难度递增参数
    private baseEnemyCount: number = 5;
    private baseSpawnInterval: number = 3;
    private baseEnemyHp: number = 5;

    /** 开始无尽模式 */
    start(): void {
        this.wave = 1;
        this.waveTimer = 0;
        this.spawnTimer = 0;
        this.spawnedThisWave = 0;
        this.isActive = true;
        this.updateWaveConfig();
    }

    /** 停止 */
    stop(): void {
        this.isActive = false;
    }

    /** 更新 */
    update(dt: number): { spawn: boolean; waveComplete: boolean; newWave: number | null } {
        if (!this.isActive) {
            return { spawn: false, waveComplete: false, newWave: null };
        }

        const result = { spawn: false, waveComplete: false, newWave: null };

        // 波次计时
        this.waveTimer += dt;
        if (this.waveTimer >= this.waveDuration) {
            result.waveComplete = true;
            this.nextWave();
            result.newWave = this.wave;
        }

        // 生成计时
        this.spawnTimer += dt;
        const spawnInterval = this.getSpawnInterval();
        if (this.spawnTimer >= spawnInterval && this.spawnedThisWave < this.enemyCount) {
            this.spawnTimer = 0;
            this.spawnedThisWave++;
            result.spawn = true;
        }

        return result;
    }

    private nextWave(): void {
        this.wave++;
        this.waveTimer = 0;
        this.spawnedThisWave = 0;
        this.updateWaveConfig();
    }

    private updateWaveConfig(): void {
        // 难度递增公式
        this.enemyCount = Math.floor(this.baseEnemyCount + this.wave * 2);
    }

    private getSpawnInterval(): number {
        // 波次越高，生成越快
        return Math.max(0.5, this.baseSpawnInterval - this.wave * 0.1);
    }

    /** 获取敌人配置 */
    getEnemyConfig(): { hp: number; score: number; movePattern: MovePattern; shootPattern: ShootPattern } {
        const hp = Math.floor(this.baseEnemyHp + this.wave * 2);
        const score = 50 + this.wave * 10;

        // 波次越高，敌人模式越多样
        let movePattern = MovePattern.STRAIGHT;
        let shootPattern = ShootPattern.AIMED;

        if (this.wave >= 3) {
            movePattern = Math.random() > 0.5 ? MovePattern.WAVE : MovePattern.STRAIGHT;
        }
        if (this.wave >= 5) {
            shootPattern = Math.random() > 0.5 ? ShootPattern.RING : ShootPattern.AIMED;
        }
        if (this.wave >= 10) {
            movePattern = Math.random() > 0.3 ? MovePattern.CHASE : movePattern;
        }

        return { hp, score, movePattern, shootPattern };
    }

    /** 获取弹幕速度加成 */
    getBulletSpeedMultiplier(): number {
        return 1 + this.wave * 0.05; // 每波+5%速度
    }

    /** 检查是否触发Boss波 */
    isBossWave(): boolean {
        return this.wave % 5 === 0; // 每5波一个Boss
    }

    /** 获取Boss类型 */
    getBossType(): string {
        const bossTypes = ['ink_kirin', 'ink_phoenix', 'ink_dragon'];
        return bossTypes[Math.floor(this.wave / 5) % 3];
    }

    /** 获取Boss HP */
    getBossHp(): number {
        return 200 + this.wave * 50;
    }

    /** 计算道具掉落加成 */
    getItemDropBonus(): number {
        return 1 + this.wave * 0.02; // 每波+2%掉落率
    }

    /** 获取当前波次 */
    getWave(): number {
        return this.wave;
    }

    /** 获取波次进度 0-1 */
    getWaveProgress(): number {
        return this.waveTimer / this.waveDuration;
    }

    /** 是否激活中 */
    getIsActive(): boolean {
        return this.isActive;
    }

    /** 本波已生成敌人数量 */
    getSpawnedCount(): number {
        return this.spawnedThisWave;
    }

    /** 本波敌人总数 */
    getEnemyCount(): number {
        return this.enemyCount;
    }
}