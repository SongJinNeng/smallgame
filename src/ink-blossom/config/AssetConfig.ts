/**
 * 游戏美术资源集成配置
 * 《墨韵飞花》
 * 
 * 使用方法：
 * 1. 下载图片到 assets 目录
 * 2. 配置下方路径
 * 3. 游戏自动加载
 */

export const AssetConfig = {
    // 场景背景
    backgrounds: {
        mainMenu: 'assets/textures/bg-main-menu.png',
        level1: 'assets/textures/bg-level-1.png',
        level2: 'assets/textures/bg-level-2.png',
        level3: 'assets/textures/bg-level-3.png',
        level4: 'assets/textures/bg-level-4.png',
        level5: 'assets/textures/bg-level-5.png',
        level6: 'assets/textures/bg-level-6.png',
        level7: 'assets/textures/bg-level-7.png'
    },

    // Boss 角色
    bosses: {
        kirin: 'assets/sprites/boss-kirin.png',
        phoenix: 'assets/sprites/boss-phoenix.png',
        dragon: 'assets/sprites/boss-dragon.png'
    },

    // 道具图标
    items: {
        heal: 'assets/sprites/item-heal.png',
        shield: 'assets/sprites/item-shield.png',
        clear: 'assets/sprites/item-clear.png',
        score: 'assets/sprites/item-score.png',
        speed: 'assets/sprites/item-speed.png'
    },

    // UI 元素
    ui: {
        titleLogo: 'assets/ui/title-logo.png',
        buttonNormal: 'assets/ui/button-normal.png',
        buttonPressed: 'assets/ui/button-pressed.png',
        hpBar: 'assets/ui/hp-bar.png',
        comboEffect: 'assets/ui/combo-effect.png'
    },

    // 特效
    effects: {
        inkDrop: 'assets/effects/ink-drop.png',
        explosion: 'assets/effects/explosion.png',
        star: 'assets/effects/star.png'
    }
};

// 图片下载链接（2026-03-24 生成）
export const AssetUrls = {
    // 背景
    backgrounds: {
        mainMenu: 'https://s3.siliconflow.cn/default/outputs/27yqfr0m7bgtm_2eea1e8eab3317a21087dbd7...'
    },
    
    // Boss
    bosses: {
        kirin: 'https://s3.siliconflow.cn/default/outputs/2xwcaxnycekxi_10872ee4852ef7958fea111a...',
        phoenix: 'https://s3.siliconflow.cn/default/outputs/2dxfap0kxoxk8_c1e392f921638e87b95bf68b...',
        dragon: 'https://s3.siliconflow.cn/default/outputs/2f76nx6kx42ki_9ede0da82e1d1303d7eb7c3e...'
    }
};

/**
 * 资源加载器
 */
export class AssetLoader {
    private loadedAssets: Map<string, cc.Texture2D> = new Map();

    /**
     * 加载单个资源
     */
    async loadAsset(path: string): Promise<cc.Texture2D> {
        return new Promise((resolve, reject) => {
            if (this.loadedAssets.has(path)) {
                resolve(this.loadedAssets.get(path)!);
                return;
            }

            cc.resources.load(path, cc.Texture2D, (err, asset) => {
                if (err) {
                    reject(err);
                    return;
                }
                this.loadedAssets.set(path, asset as cc.Texture2D);
                resolve(asset as cc.Texture2D);
            });
        });
    }

    /**
     * 批量加载资源
     */
    async loadAssets(paths: string[]): Promise<void> {
        const promises = paths.map(path => this.loadAsset(path));
        await Promise.all(promises);
    }

    /**
     * 预加载所有资源
     */
    async preloadAll(): Promise<void> {
        const allPaths = [
            ...Object.values(AssetConfig.backgrounds),
            ...Object.values(AssetConfig.bosses),
            ...Object.values(AssetConfig.items),
            ...Object.values(AssetConfig.ui),
            ...Object.values(AssetConfig.effects)
        ];

        await this.loadAssets(allPaths);
        console.log('✅ 所有资源加载完成');
    }

    /**
     * 获取资源
     */
    getAsset(path: string): cc.Texture2D | null {
        return this.loadedAssets.get(path) || null;
    }
}

// 全局资源加载器实例
export const assetLoader = new AssetLoader();
