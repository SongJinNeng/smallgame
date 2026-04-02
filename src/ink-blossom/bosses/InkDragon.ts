/**
 * 墨龙 Boss - 《墨韵飞花》
 * 最终Boss，三阶段战斗
 * 
 * 资源集成：
 * - 图片：assets/sprites/boss-dragon.png
 */
import { _decorator, Sprite, SpriteFrame, Vec2, resources } from 'cc';
import { BossBase } from './BossSystemOptimized';

const { ccclass, property } = _decorator;

@ccclass('InkDragon')
export class InkDragon extends BossBase {
    @property(Sprite)
    sprite: Sprite = null!;

    private spiralAngle: number = 0;
    private spiralRadius: number = 150;
    private centerX: number = 375;
    private centerY: number = 800;

    constructor() {
        super('dragon', 375, 800, 1000);
        this.name = '墨龙';
        this.radius = 100;
    }

    loadSprite(): void {
        resources.load('sprites/boss-dragon', SpriteFrame, (err, spriteFrame) => {
            if (err) {
                console.warn('⚠️ 未找到龙Boss图片，请下载并放置到 assets/sprites/boss-dragon.png');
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
        this.spiralAngle += (1 + (this.phase - 1) * 0.5) * dt;
        
        const radiusMultiplier = 1 + (this.phase - 1) * 0.2;
        this.position.x = this.centerX + Math.cos(this.spiralAngle) * this.spiralRadius * radiusMultiplier;
        this.position.y = this.centerY + Math.sin(this.spiralAngle) * this.spiralRadius * radiusMultiplier;
    }

    protected updateAttack(dt: number, playerPos: Vec2, bulletManager: any): void {
        if (this.attackCooldown > 0) return;

        const waveCount = [3, 5, 8][this.phase - 1];
        this.attackWave(bulletManager, waveCount);
        this.attackCooldown = [2.5, 2, 1.5][this.phase - 1];
    }

    private attackWave(bulletManager: any, waveCount: number): void {
        for (let w = 0; w < waveCount; w++) {
            const angle = (w / waveCount) * Math.PI * 2;
            const dir = new Vec2(Math.cos(angle), Math.sin(angle));
            bulletManager.spawn(this.position.x, this.position.y, dir.x * 150, dir.y * 150);
        }
    }
}
