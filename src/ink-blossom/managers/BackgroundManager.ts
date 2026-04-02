/**
 * 场景背景管理器 - 《墨韵飞花》
 * 根据关卡自动切换背景图片
 */
import { _decorator, Component, Sprite, SpriteFrame, resources } from 'cc';

const { ccclass, property } = _decorator;

// 背景配置
const BG_CONFIG: Record<string, string> = {
    'main-menu': 'textures/bg-main-menu',
    'level-1': 'textures/bg-level-1',
    'level-2': 'textures/bg-level-2',
    'level-3': 'textures/bg-level-3',
    'level-4': 'textures/bg-level-4',
    'level-5': 'textures/bg-level-5',
    'level-6': 'textures/bg-level-6',
    'level-7': 'textures/bg-level-7',
    'boss-kirin': 'textures/bg-boss-kirin',
    'boss-phoenix': 'textures/bg-boss-phoenix',
    'boss-dragon': 'textures/bg-boss-dragon'
};

@ccclass('BackgroundManager')
export class BackgroundManager extends Component {
    @property(Sprite)
    bgSprite: Sprite = null!;

    private currentBg: string = '';

    /**
     * 切换背景
     */
    switchBackground(sceneKey: string): void {
        if (this.currentBg === sceneKey) return;

        const path = BG_CONFIG[sceneKey];
        if (!path) {
            console.warn(`⚠️ 未找到背景配置: ${sceneKey}`);
            return;
        }

        resources.load(path, SpriteFrame, (err, spriteFrame) => {
            if (err) {
                console.warn(`⚠️ 背景图片未找到: ${path}.png`);
                console.warn('请下载图片并放置到 assets/textures/ 目录');
                return;
            }

            if (this.bgSprite) {
                this.bgSprite.spriteFrame = spriteFrame;
                this.currentBg = sceneKey;
                console.log(`✅ 背景切换: ${sceneKey}`);
            }
        });
    }

    /**
     * 根据关卡 ID 自动切换背景
     */
    switchByLevel(levelId: number): void {
        if (levelId <= 0) {
            this.switchBackground('main-menu');
        } else if (levelId <= 7) {
            this.switchBackground(`level-${levelId}`);
        } else if (levelId === 9) {
            this.switchBackground('boss-kirin');
        } else if (levelId === 10) {
            this.switchBackground('boss-phoenix');
        } else if (levelId >= 13) {
            this.switchBackground('boss-dragon');
        } else {
            this.switchBackground(`level-${levelId}`);
        }
    }
}
