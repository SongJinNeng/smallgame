/**
 * 音效管理器 - 《墨韵飞花》
 */
import { AudioClip, AudioSource, resources, Node } from 'cc';

export class SoundManager {
    private static instance: SoundManager;
    private audioSource: AudioSource | null = null;
    private sounds: Map<string, AudioClip> = new Map();
    private volume: number = 1.0;
    private muted: boolean = false;

    static getInstance(): SoundManager {
        if (!SoundManager.instance) {
            SoundManager.instance = new SoundManager();
        }
        return SoundManager.instance;
    }

    init(node: Node): void {
        this.audioSource = node.getComponent(AudioSource) || node.addComponent(AudioSource);
        this.loadSounds();
    }

    private async loadSounds(): Promise<void> {
        const soundNames = ['shoot', 'hit', 'combo', 'skill', 'boss', 'victory', 'defeat', 'bgm'];
        
        for (const name of soundNames) {
            try {
                const clip = await new Promise<AudioClip>((resolve, reject) => {
                    resources.load(`sounds/${name}`, AudioClip, (err, clip) => {
                        if (err) reject(err);
                        else resolve(clip);
                    });
                });
                this.sounds.set(name, clip);
            } catch (e) {
                console.warn(`音效 ${name} 加载失败`);
            }
        }
    }

    play(name: string, loop: boolean = false): void {
        if (this.muted || !this.audioSource) return;
        
        const clip = this.sounds.get(name);
        if (clip) {
            this.audioSource.playOneShot(clip, this.volume);
        }
    }

    playBGM(): void {
        if (this.muted || !this.audioSource) return;
        
        const clip = this.sounds.get('bgm');
        if (clip) {
            this.audioSource.clip = clip;
            this.audioSource.loop = true;
            this.audioSource.play();
        }
    }

    stopBGM(): void {
        if (this.audioSource) {
            this.audioSource.stop();
        }
    }

    setVolume(v: number): void {
        this.volume = Math.max(0, Math.min(1, v));
        if (this.audioSource) {
            this.audioSource.volume = this.volume;
        }
    }

    toggleMute(): boolean {
        this.muted = !this.muted;
        if (this.audioSource) {
            this.audioSource.mute = this.muted;
        }
        return this.muted;
    }

    isMuted(): boolean {
        return this.muted;
    }
}