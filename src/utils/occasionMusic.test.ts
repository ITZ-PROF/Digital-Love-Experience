import { getOccasionTrack, toMusicKey } from './occasionMusic';

test('picks the royalty-free track for the occasion', () => {
    expect(getOccasionTrack('birthday')?.title).toBe('Joyfully');
    expect(getOccasionTrack('BIRTHDAY')?.title).toBe('Joyfully');
    expect(getOccasionTrack('wedding')).toBeUndefined();
    expect(getOccasionTrack(null)).toBeUndefined();
});

test('stores music as the occasion when on, and empty when off', () => {
    expect(toMusicKey(true, 'birthday')).toBe('birthday');
    expect(toMusicKey(false, 'birthday')).toBe('');
});
