/**
 * 教程系统 - 《墨韵飞花》
 */

export interface TutorialStep {
    id: string;
    message: string;
    highlight: string | null;  // 高亮的UI元素
    action: string | null;     // 等待玩家执行的动作
    delay: number;             // 延迟显示（秒）
    complete: boolean;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
    {
        id: 'welcome',
        message: '欢迎来到《墨韵飞花》！\n你将学习如何控制花瓣躲避弹幕并击退敌人。',
        highlight: null,
        action: null,
        delay: 0,
        complete: false,
    },
    {
        id: 'move',
        message: '👆 拖动屏幕移动花瓣\n试着拖动一下！',
        highlight: 'petal',
        action: 'move',
        delay: 1,
        complete: false,
    },
    {
        id: 'shoot',
        message: '👆 点击屏幕发射墨滴攻击敌人\n试着点击一下！',
        highlight: null,
        action: 'shoot',
        delay: 0.5,
        complete: false,
    },
    {
        id: 'enemy_intro',
        message: '看！敌人出现了！\n击碎它获得分数！',
        highlight: 'enemy',
        action: null,
        delay: 0.5,
        complete: false,
    },
    {
        id: 'combo_intro',
        message: '连续击中敌人可以积累连击！\n连击越高，伤害越大！',
        highlight: 'combo',
        action: null,
        delay: 1,
        complete: false,
    },
    {
        id: 'bullet_warn',
        message: '⚠️ 小心！敌人会发射弹幕！\n躲避弹幕，被击中会损失生命！',
        highlight: null,
        action: null,
        delay: 0.5,
        complete: false,
    },
    {
        id: 'skill_intro',
        message: '🔥 底部有三个技能：\n墨花绽放（清屏）| 墨盾护体（无敌）| 墨境缓流（减速）',
        highlight: 'skills',
        action: null,
        delay: 1,
        complete: false,
    },
    {
        id: 'skill_use',
        message: '试试点击「墨花绽放」清除所有弹幕！',
        highlight: 'skill_1',
        action: 'skill_inkBlossom',
        delay: 0.5,
        complete: false,
    },
    {
        id: 'item_intro',
        message: '💎 击杀敌人可能掉落道具：\n朱砂露珠（回血）| 金币（分数）| 护盾',
        highlight: null,
        action: null,
        delay: 1,
        complete: false,
    },
    {
        id: 'complete',
        message: '🎉 教程完成！\n现在你已经掌握了基本操作，开始挑战吧！',
        highlight: null,
        action: null,
        delay: 0,
        complete: false,
    },
];

export class TutorialManager {
    private steps: TutorialStep[] = [];
    private currentStepIndex: number = 0;
    private isActive: boolean = false;
    private timer: number = 0;
    private onStepChange: (step: TutorialStep) => void = () => {};
    private onComplete: () => void = () => {};

    constructor() {
        this.reset();
    }

    reset(): void {
        this.steps = TUTORIAL_STEPS.map(s => ({ ...s, complete: false }));
        this.currentStepIndex = 0;
        this.timer = 0;
    }

    start(): void {
        this.reset();
        this.isActive = true;
        this.showCurrentStep();
    }

    stop(): void {
        this.isActive = false;
    }

    private showCurrentStep(): void {
        if (this.currentStepIndex >= this.steps.length) {
            this.complete();
            return;
        }
        this.timer = 0;
        this.onStepChange(this.steps[this.currentStepIndex]);
    }

    private nextStep(): void {
        this.steps[this.currentStepIndex].complete = true;
        this.currentStepIndex++;
        this.showCurrentStep();
    }

    private complete(): void {
        this.isActive = false;
        this.onComplete();
    }

    update(dt: number): void {
        if (!this.isActive) return;

        const step = this.steps[this.currentStepIndex];
        if (!step) return;

        // 延迟显示
        this.timer += dt;
        if (step.delay > 0 && this.timer < step.delay) {
            return;
        }

        // 无需动作的步骤自动推进
        if (!step.action) {
            this.timer = 0;
            // 等待玩家阅读（3秒）
            if (this.timer >= 3) {
                this.nextStep();
            }
        }
    }

    /** 玩家执行动作 */
    onPlayerAction(action: string): boolean {
        if (!this.isActive) return false;

        const step = this.steps[this.currentStepIndex];
        if (!step || step.complete) return false;

        if (step.action === action) {
            this.nextStep();
            return true;
        }
        return false;
    }

    /** 手动跳过当前步骤 */
    skipCurrentStep(): void {
        if (this.isActive && this.currentStepIndex < this.steps.length) {
            this.nextStep();
        }
    }

    /** 跳过整个教程 */
    skipAll(): void {
        this.complete();
    }

    setOnStepChange(callback: (step: TutorialStep) => void): void {
        this.onStepChange = callback;
    }

    setOnComplete(callback: () => void): void {
        this.onComplete = callback;
    }

    getCurrentStep(): TutorialStep | null {
        return this.steps[this.currentStepIndex] || null;
    }

    getProgress(): number {
        const completed = this.steps.filter(s => s.complete).length;
        return completed / this.steps.length;
    }

    getIsActive(): boolean {
        return this.isActive;
    }
}