/**
 * Background tunes, synthesised in the browser so there are no audio files and no licensing.
 * "Happy Birthday to You" is in the public domain; the other melodies are original.
 *
 * Notes are MIDI numbers (60 = middle C, null = rest) with lengths in beats.
 */
export type TuneKey = 'happy-birthday' | 'music-box' | 'celebration' | 'lullaby';
export type Note = readonly [midi: number | null, beats: number];

export interface Tune {
    key: TuneKey;
    name: string;
    description: string;
    bpm: number;
    /** Lead voice: a plucked "music box" or a soft sustained tone. */
    voice: 'pluck' | 'soft';
    melody: readonly Note[];
    bass: readonly Note[];
}

export const TUNES: readonly Tune[] = [
    {
        key: 'happy-birthday',
        name: 'Happy Birthday',
        description: 'The classic birthday song',
        bpm: 110,
        voice: 'pluck',
        melody: [
            [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
            [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
            [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1],
            [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 2],
            [null, 2],
        ],
        bass: [
            [48, 3], [43, 3],
            [43, 3], [48, 3],
            [48, 3], [41, 3],
            [48, 1.5], [43, 1.5], [48, 3],
            [null, 2],
        ],
    },
    {
        key: 'music-box',
        name: 'Music Box',
        description: 'A gentle, twinkling waltz',
        bpm: 96,
        voice: 'pluck',
        melody: [
            [76, 1], [79, 1], [84, 1], [81, 2], [79, 1],
            [76, 1], [74, 1], [72, 1], [74, 3],
            [72, 1], [76, 1], [79, 1], [81, 2], [84, 1],
            [83, 1], [79, 1], [76, 1], [79, 3],
            [76, 1], [79, 1], [84, 1], [86, 2], [84, 1],
            [81, 1], [79, 1], [76, 1], [74, 3],
            [72, 1], [74, 1], [76, 1], [79, 1], [76, 1], [74, 1],
            [72, 3], [null, 3],
        ],
        bass: [
            [48, 3], [45, 3], [41, 3], [43, 3],
            [48, 3], [45, 3], [41, 3], [43, 3],
            [48, 3], [45, 3], [41, 3], [43, 3],
            [41, 3], [43, 3], [48, 3], [null, 3],
        ],
    },
    {
        key: 'celebration',
        name: 'Celebration',
        description: 'Bright and upbeat',
        bpm: 132,
        voice: 'pluck',
        melody: [
            [72, 0.5], [76, 0.5], [79, 0.5], [84, 0.5], [79, 0.5], [76, 0.5], [79, 1],
            [81, 0.5], [79, 0.5], [76, 0.5], [72, 0.5], [74, 1], [76, 1],
            [77, 0.5], [81, 0.5], [84, 0.5], [81, 0.5], [79, 0.5], [77, 0.5], [76, 1],
            [74, 0.5], [76, 0.5], [79, 0.5], [76, 0.5], [72, 2],
            [null, 2],
        ],
        bass: [
            [48, 2], [48, 2], [45, 2], [43, 2],
            [41, 2], [41, 2], [43, 2], [48, 2],
            [null, 2],
        ],
    },
    {
        key: 'lullaby',
        name: 'Lullaby',
        description: 'Soft, slow and tender',
        bpm: 72,
        voice: 'soft',
        melody: [
            [76, 2], [74, 1], [72, 1], [74, 2], [67, 2],
            [69, 2], [72, 1], [74, 1], [72, 4],
            [76, 2], [79, 1], [76, 1], [74, 2], [72, 2],
            [74, 2], [76, 1], [74, 1], [72, 4],
            [null, 2],
        ],
        bass: [
            [48, 4], [43, 4], [45, 4], [48, 4],
            [48, 4], [43, 4], [41, 4], [48, 4],
            [null, 2],
        ],
    },
];

export function findTune(key: string | null | undefined): Tune | undefined {
    return TUNES.find((tune) => tune.key === key);
}

export const totalBeats = (notes: readonly Note[]) => notes.reduce((sum, [, beats]) => sum + beats, 0);
