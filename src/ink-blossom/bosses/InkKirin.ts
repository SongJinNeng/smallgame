/**
 * 墨麒麟 Boss - 《墨韵飞花》
 * 第一章Boss，三阶段战斗
 * 
 * 资源集成：
 * - 图片：assets/sprites/boss-kirin.png
 * - 配置：AssetConfig.bosses.kirin
 */
import { _decorator, Component, Sprite, SpriteFrame, Vec2, resources } from 'cc';
import { BossBase } from './BossSystemOptimized';

const { ccclass, property } = _decorator;

@ccclass('InkKirin')
export class InkKirin extends BossBase {
    @property(Sprite)
    sprite: Sprite = null!;

    private moveDirection: Vec2 = new Vec2(1, 0);
    private moveSpeed: number = 100;

    constructor() {
        super('kirin', 375, 1000, 500);
        this.name = '墨麒麟';
        this.radius = 70;
    }

    /**
     * 加载 Boss 图片资源
     */
    loadSprite(): void {
        // 加载图片资源
        resources.load('sprites/boss-kirin', SpriteFrame, (err, spriteFrame) => {
            if (err) {
                console.warn('⚠️ 未找到麒麟Boss图片，请下载并放置到 assets/sprites/boss-kirin.png');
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
        const speedMultiplier = 1 + (this.phase - 1) * 0.5;
        const speed = this.moveSpeed * speedMultiplier;

        this.position.x += this.moveDirection.x * speed * dt;
        
        if (this.position.x < 100 || this.position.x > 650) {
            this.moveDirection.x *= -1;
        }
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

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
