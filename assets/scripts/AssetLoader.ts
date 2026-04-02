/**
 * 资源加载器 - 《墨韵飞花》
 */
import { _decorator, resources, SpriteFrame, AudioClip, Prefab, Node, Sprite, Color } from 'cc';

const { ccclass } = _decorator;

export interface GameAssets {
    // 玩家
    petalSprite: SpriteFrame | null;
    
    // 弹幕
    bulletSprites: Map<string, SpriteFrame>;
    
    // 敌人
    enemySprites: Map<string, SpriteFrame>;
    
    // Boss
    bossSprites: Map<string, SpriteFrame>;
    
    // UI
    skillIcons: Map<string, SpriteFrame>;
    
    // 音效
    sounds: Map<string, AudioClip>;
}

export class AssetLoader {
    private static instance: AssetLoader;
    private assets: GameAssets;

    static getInstance(): AssetLoader {
        if (!AssetLoader.instance) {
            AssetLoader.instance = new AssetLoader();
        }
        return AssetLoader.instance;
    }

    constructor() {
        this.assets = {
            petalSprite: null,
            bulletSprites: new Map(),
            enemySprites: new Map(),
            bossSprites: new Map(),
            skillIcons: new Map(),
            sounds: new Map()
        };
    }

    /** 加载所有资源 */
    async loadAll(): Promise<void> {
        return new Promise((resolve) => {
            // 加载花瓣
            resources.load('textures/petal/sprite', SpriteFrame, (err, frame) => {
                if (!err) this.assets.petalSprite = frame;
            });

            // 加载弹幕
            const bulletTypes = ['ink_dot', 'ink_line', 'ink_ring', 'ink_wave'];
            bulletTypes.forEach(type => {
                resources.load(`textures/bullets/${type}`, SpriteFrame, (err, frame) => {
                    if (!err) this.assets.bulletSprites.set(type, frame);
                });
            });

            // 加载敌人
            const enemyTypes = ['ink_block', 'ink_blob'];
            enemyTypes.forEach(type => {
                resources.load(`textures/enemies/${type}`, SpriteFrame, (err, frame) => {
                    if (!err) this.assets.enemySprites.set(type, frame);
                });
            });

            // 加载Boss
            const bossTypes = ['ink_kirin', 'ink_phoenix', 'ink_dragon'];
            bossTypes.forEach(type => {
                resources.load(`textures/bosses/${type}`, SpriteFrame, (err, frame) => {
                    if (!err) this.assets.bossSprites.set(type, frame);
                });
            });

            // 加载技能图标
            const skills = ['inkBlossom', 'inkShield', 'inkSlow'];
            skills.forEach(skill => {
                resources.load(`textures/skills/${skill}`, SpriteFrame, (err, frame) => {
                    if (!err) this.assets.skillIcons.set(skill, frame);
                });
            });

            // 加载音效
            const sounds = ['shoot', 'hit', 'combo', 'skill', 'boss', 'victory', 'defeat'];
            sounds.forEach(name => {
                resources.load(`sounds/${name}`, AudioClip, (err, clip) => {
                    if (!err) this.assets.sounds.set(name, clip);
                });
            });

            // 给加载一点时间
            setTimeout(resolve, 500);
        });
    }

    getAssets(): GameAssets {
        return this.assets;
    }

    getPetalSprite(): SpriteFrame | null {
        return this.assets.petalSprite;
    }

    getBulletSprite(type: string): SpriteFrame | undefined {
        return this.assets.bulletSprites.get(type);
    }

    getEnemySprite(type: string): SpriteFrame | undefined {
        return this.assets.enemySprites.get(type);
    }

    getBossSprite(type: string): SpriteFrame | undefined {
        return this.assets.bossSprites.get(type);
    }

    getSkillIcon(name: string): SpriteFrame | undefined {
        return this.assets.skillIcons.get(name);
    }

    getSound(name: string): AudioClip | undefined {
        return this.assets.sounds.get(name);
    }

    /** 创建纯色 SpriteFrame（用于占位） */
    static createColorSprite(width: number, height: number, color: Color): SpriteFrame {
        // 注意：这只是伪代码，实际需要在运行时创建
        // Cocos Creator 需要通过 Canvas 创建纹理
        return null as any;
    }
}