import { findTune, totalBeats, TUNES } from './birthdayTunes';
import { isAudioSupported, TunePlayer } from './tunePlayer';

test.each(TUNES.map((tune) => [tune.key, tune] as const))('%s keeps melody and bass in step', (_key, tune) => {
    expect(totalBeats(tune.melody)).toBe(totalBeats(tune.bass));
    for (const [midi, beats] of [...tune.melody, ...tune.bass]) {
        expect(beats).toBeGreaterThan(0);
        if (midi !== null) {
            expect(midi).toBeGreaterThanOrEqual(36);
            expect(midi).toBeLessThanOrEqual(96);
        }
    }
});

test('the backend only accepts these tune keys', () => {
    expect(TUNES.map((tune) => tune.key).sort()).toEqual(['celebration', 'happy-birthday', 'lullaby', 'music-box']);
    expect(findTune('happy-birthday')?.name).toBe('Happy Birthday');
    expect(findTune('')).toBeUndefined();
});

test('the player quietly does nothing where Web Audio is unavailable', () => {
    expect(isAudioSupported()).toBe(false);
    const player = new TunePlayer();
    expect(player.play(TUNES[0])).toBe(false);
    expect(player.isPlaying).toBe(false);
    player.setMuted(true);
    player.stop();
});
