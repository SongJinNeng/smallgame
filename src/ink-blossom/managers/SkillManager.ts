/**
 * 技能管理器 - 《墨韵飞花》
 */
export interface SkillConfig {
    name: string;
    cooldown: number;
    effect: 'clear' | 'shield' | 'slow';
}

export class SkillManager {
    private skills: Map<string, SkillConfig> = new Map();
    private cooldowns: Map<string, number> = new Map();

    constructor() {
        this.skills.set('inkBlossom', { name: '墨花绽放', cooldown: 30, effect: 'clear' });
        this.skills.set('inkShield',  { name: '墨盾护体', cooldown: 45, effect: 'shield' });
        this.skills.set('inkSlow',    { name: '墨境缓流', cooldown: 60, effect: 'slow' });
        this.skills.forEach((_, key) => this.cooldowns.set(key, 0));
    }

    useSkill(name: string): SkillConfig | null {
        const skill = this.skills.get(name);
        if (!skill) return null;
        if ((this.cooldowns.get(name) ?? 0) > 0) return null;
        this.cooldowns.set(name, skill.cooldown);
        return skill;
    }

    update(dt: number): void {
        this.cooldowns.forEach((cd, key) => {
            if (cd > 0) this.cooldowns.set(key, Math.max(0, cd - dt));
        });
    }

    getCooldown(name: string): number {
        return this.cooldowns.get(name) ?? 0;
    }

    isReady(name: string): boolean {
        return this.getCooldown(name) === 0;
    }
}