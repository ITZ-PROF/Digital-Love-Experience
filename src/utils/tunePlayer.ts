import { Note, totalBeats, Tune } from './birthdayTunes';

type AudioContextConstructor = typeof AudioContext;

function getAudioContextClass(): AudioContextConstructor | undefined {
    if (typeof window === 'undefined') return undefined;
    return window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
}

export const isAudioSupported = () => Boolean(getAudioContextClass());

const MASTER_VOLUME = 0.22;
const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Plays a tune on a loop with a tiny Web Audio synth. Must be started from a user gesture
 * (a tap/click), because browsers block audio until the visitor interacts with the page.
 */
export class TunePlayer {
    private context: AudioContext | null = null;
    private master: GainNode | null = null;
    private loopTimer: number | null = null;
    private muted = false;

    get isPlaying() {
        return this.context !== null;
    }

    play(tune: Tune) {
        const AudioContextClass = getAudioContextClass();
        if (!AudioContextClass) return false;
        this.stop();

        const context = new AudioContextClass();
        const master = context.createGain();
        master.gain.value = this.muted ? 0 : MASTER_VOLUME;
        master.connect(context.destination);
        this.context = context;
        this.master = master;
        void context.resume();

        const secondsPerBeat = 60 / tune.bpm;
        const loopSeconds = Math.max(totalBeats(tune.melody), totalBeats(tune.bass)) * secondsPerBeat;

        const scheduleLoop = (startAt: number) => {
            if (this.context !== context) return;
            this.scheduleVoice(tune.melody, startAt, secondsPerBeat, tune.voice, 1);
            this.scheduleVoice(tune.bass, startAt, secondsPerBeat, 'bass', 0.45);
            // Queue the next pass shortly before this one ends so the loop is seamless.
            const nextStart = startAt + loopSeconds;
            const delayMs = Math.max(0, (nextStart - context.currentTime - 0.3) * 1000);
            this.loopTimer = window.setTimeout(() => scheduleLoop(nextStart), delayMs);
        };
        scheduleLoop(context.currentTime + 0.1);
        return true;
    }

    setMuted(muted: boolean) {
        this.muted = muted;
        if (!this.context || !this.master) return;
        const now = this.context.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, now, 0.08);
    }

    stop() {
        if (this.loopTimer !== null) window.clearTimeout(this.loopTimer);
        this.loopTimer = null;
        const context = this.context;
        this.context = null;
        this.master = null;
        if (context) void context.close();
    }

    private scheduleVoice(
        notes: readonly Note[],
        startAt: number,
        secondsPerBeat: number,
        voice: Tune['voice'] | 'bass',
        level: number
    ) {
        const context = this.context;
        const master = this.master;
        if (!context || !master) return;

        let time = startAt;
        for (const [midi, beats] of notes) {
            const duration = beats * secondsPerBeat;
            if (midi !== null) {
                const oscillator = context.createOscillator();
                const envelope = context.createGain();
                oscillator.type = voice === 'soft' || voice === 'bass' ? 'sine' : 'triangle';
                oscillator.frequency.value = midiToHz(midi);

                envelope.gain.setValueAtTime(0, time);
                envelope.gain.linearRampToValueAtTime(level, time + 0.015);
                if (voice === 'pluck') {
                    // Music-box style: a bright attack that fades away on its own.
                    envelope.gain.exponentialRampToValueAtTime(0.001, time + Math.max(duration, 0.6) * 1.4);
                } else {
                    envelope.gain.setTargetAtTime(level * 0.7, time + 0.05, 0.2);
                    envelope.gain.setTargetAtTime(0, time + duration * 0.9, 0.08);
                }

                oscillator.connect(envelope);
                envelope.connect(master);
                oscillator.start(time);
                oscillator.stop(time + Math.max(duration, 0.6) * 1.5);
            }
            time += duration;
        }
    }
}
