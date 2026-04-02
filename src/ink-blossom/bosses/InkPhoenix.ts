/**
 * 墨凤凰 Boss - 《墨韵飞花》
 * 第二章Boss，三阶段战斗
 * 
 * 资源集成：
 * - 图片：assets/sprites/boss-phoenix.png
 */
import { _decorator, Sprite, SpriteFrame, Vec2, resources } from 'cc';
import { BossBase } from './BossSystemOptimized';

const { ccclass, property } = _decorator;

@ccclass('InkPhoenix')
export class InkPhoenix extends BossBase {
    @property(Sprite)
    sprite: Sprite = null!;

    private movePhase: number = 0;
    private moveTimer: number = 0;

    constructor() {
        super('phoenix', 375, 1000, 600);
        this.name = '墨凤凰';
        this.radius = 80;
    }

    loadSprite(): void {
        resources.load('sprites/boss-phoenix', SpriteFrame, (err, spriteFrame) => {
            if (err) {
                console.warn('⚠️ 未找到凤凰Boss图片，请下载并放置到 assets/sprites/boss-phoenix.png');
                return;
            }
            if (this.sprite) {
                this.sprite.spriteFrame = spriteFrame;
            }
        });
    }

    onLoad(): void {
        super.onLoad();
        this.loadSprite();
    }

    protected updateMovement(dt: number, playerPos: Vec2): void {
        this.moveTimer += dt;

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

        this.position.x = Math.max(50, Math.min(700, this.position.x));
        this.position.y = Math.max(50, Math.min(1350, this.position.y));
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

        const spreadCount = [5, 7, 10][this.phase - 1];
        this.fireSpread(playerPos, bulletManager, spreadCount);
        this.attackCooldown = [2, 1.5, 1][this.phase - 1];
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
