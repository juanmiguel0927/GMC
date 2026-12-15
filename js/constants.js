(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const NOTES_CHROMATIC = [
        { pc: 0, sharp: 'C', flat: 'C', playback: 'C' },
        { pc: 1, sharp: 'C#', flat: 'D♭', playback: 'Db' },
        { pc: 2, sharp: 'D', flat: 'D', playback: 'D' },
        { pc: 3, sharp: 'D#', flat: 'E♭', playback: 'Eb' },
        { pc: 4, sharp: 'E', flat: 'E', playback: 'E' },
        { pc: 5, sharp: 'F', flat: 'F', playback: 'F' },
        { pc: 6, sharp: 'F#', flat: 'G♭', playback: 'Gb' },
        { pc: 7, sharp: 'G', flat: 'G', playback: 'G' },
        { pc: 8, sharp: 'G#', flat: 'A♭', playback: 'Ab' },
        { pc: 9, sharp: 'A', flat: 'A', playback: 'A' },
        { pc: 10, sharp: 'A#', flat: 'B♭', playback: 'Bb' },
        { pc: 11, sharp: 'B', flat: 'B', playback: 'B' }
    ];

    const SHARP_NOTES = NOTES_CHROMATIC.map(n => n.sharp);

    const KEY_OPTIONS = [
        { value: 'C', label: 'Do (C)', preferFlats: false },
        { value: 'G', label: 'Sol (G)', preferFlats: false },
        { value: 'D', label: 'Re (D)', preferFlats: false },
        { value: 'A', label: 'La (A)', preferFlats: false },
        { value: 'E', label: 'Mi (E)', preferFlats: false },
        { value: 'B', label: 'Si (B)', preferFlats: false },
        { value: 'F#', label: 'Fa# (F#)', preferFlats: false },
        { value: 'C#', label: 'Re♭ (D♭)', preferFlats: true },
        { value: 'G#', label: 'La♭ (A♭)', preferFlats: true },
        { value: 'D#', label: 'Mi♭ (E♭)', preferFlats: true },
        { value: 'A#', label: 'Si♭ (B♭)', preferFlats: true },
        { value: 'F', label: 'Fa (F)', preferFlats: true }
    ];

    // 4 Harmonic Systems (28 modes) matching the user's exact specification
    const SCALE_SYSTEMS = [
        {
            id: 'major',
            label: 'Sistema Escala Mayor',
            keys: ['id01', 'id02', 'id03', 'id04', 'id05', 'id06', 'id07']
        },
        {
            id: 'harmonicMinor',
            label: 'Sistema Menor Armónica',
            keys: ['id08', 'id09', 'id10', 'id11', 'id12', 'id13', 'id14']
        },
        {
            id: 'melodicMinor',
            label: 'Sistema Menor Melódica',
            keys: ['id15', 'id16', 'id17', 'id18', 'id19', 'id20', 'id21']
        },
        {
            id: 'harmonicMajor',
            label: 'Sistema Mayor Armónica',
            keys: ['id22', 'id23', 'id24', 'id25', 'id26', 'id27', 'id28']
        }
    ];

    const SCALE_TYPES = {
        // Sistema Escala Mayor
        id01: { id: '#01', system: 'Sistema Escala Mayor', name: 'Jónico', steps: [0, 2, 4, 5, 7, 9, 11], intervals: ['1', '2', '3', '4', '5', '6', '7'], preferFlats: false },
        id02: { id: '#02', system: 'Sistema Escala Mayor', name: 'Dórico', steps: [0, 2, 3, 5, 7, 9, 10], intervals: ['1', '2', 'b3', '4', '5', '6', 'b7'], preferFlats: true },
        id03: { id: '#03', system: 'Sistema Escala Mayor', name: 'Frigio', steps: [0, 1, 3, 5, 7, 8, 10], intervals: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'], preferFlats: true },
        id04: { id: '#04', system: 'Sistema Escala Mayor', name: 'Lidio', steps: [0, 2, 4, 6, 7, 9, 11], intervals: ['1', '2', '3', '#4', '5', '6', '7'], preferFlats: false },
        id05: { id: '#05', system: 'Sistema Escala Mayor', name: 'Mixolidio', steps: [0, 2, 4, 5, 7, 9, 10], intervals: ['1', '2', '3', '4', '5', '6', 'b7'], preferFlats: true },
        id06: { id: '#06', system: 'Sistema Escala Mayor', name: 'Eólico', steps: [0, 2, 3, 5, 7, 8, 10], intervals: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], preferFlats: true },
        id07: { id: '#07', system: 'Sistema Escala Mayor', name: 'Locrio', steps: [0, 1, 3, 5, 6, 8, 10], intervals: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'], preferFlats: true },

        // Sistema Menor Armónica
        id08: { id: '#08', system: 'Sistema Menor Armónica', name: 'Eólico ♮7', steps: [0, 2, 3, 5, 7, 8, 11], intervals: ['1', '2', 'b3', '4', '5', 'b6', '7'], preferFlats: true },
        id09: { id: '#09', system: 'Sistema Menor Armónica', name: 'Locrio ♮6', steps: [0, 1, 3, 5, 6, 9, 10], intervals: ['1', 'b2', 'b3', '4', 'b5', '6', 'b7'], preferFlats: true },
        id10: { id: '#10', system: 'Sistema Menor Armónica', name: 'Jónico #5', steps: [0, 2, 4, 5, 8, 9, 11], intervals: ['1', '2', '3', '4', '#5', '6', '7'], preferFlats: false },
        id11: { id: '#11', system: 'Sistema Menor Armónica', name: 'Dórico #4', steps: [0, 2, 3, 6, 7, 9, 10], intervals: ['1', '2', 'b3', '#4', '5', '6', 'b7'], preferFlats: false },
        id12: { id: '#12', system: 'Sistema Menor Armónica', name: 'Mix b2b6', steps: [0, 1, 4, 5, 7, 8, 10], intervals: ['1', 'b2', '3', '4', '5', 'b6', 'b7'], preferFlats: true },
        id13: { id: '#13', system: 'Sistema Menor Armónica', name: 'Lidio #2', steps: [0, 3, 4, 6, 7, 9, 11], intervals: ['1', '#2', '3', '#4', '5', '6', '7'], preferFlats: false },
        id14: { id: '#14', system: 'Sistema Menor Armónica', name: 'Loc b4bb7', steps: [0, 1, 3, 4, 6, 8, 9], intervals: ['1', 'b2', 'b3', 'b4', 'b5', 'b6', 'bb7'], preferFlats: true },

        // Sistema Menor Melódica
        id15: { id: '#15', system: 'Sistema Menor Melódica', name: 'Dórico ♮7', steps: [0, 2, 3, 5, 7, 9, 11], intervals: ['1', '2', 'b3', '4', '5', '6', '7'], preferFlats: true },
        id16: { id: '#16', system: 'Sistema Menor Melódica', name: 'Frigio ♮6', steps: [0, 1, 3, 5, 7, 9, 10], intervals: ['1', 'b2', 'b3', '4', '5', '6', 'b7'], preferFlats: true },
        id17: { id: '#17', system: 'Sistema Menor Melódica', name: 'Lidio #5', steps: [0, 2, 4, 6, 8, 9, 11], intervals: ['1', '2', '3', '#4', '#5', '6', '7'], preferFlats: false },
        id18: { id: '#18', system: 'Sistema Menor Melódica', name: 'Mixo #4', steps: [0, 2, 4, 6, 7, 9, 10], intervals: ['1', '2', '3', '#4', '5', '6', 'b7'], preferFlats: false },
        id19: { id: '#19', system: 'Sistema Menor Melódica', name: 'Mixo b6', steps: [0, 2, 4, 5, 7, 8, 10], intervals: ['1', '2', '3', '4', '5', 'b6', 'b7'], preferFlats: true },
        id20: { id: '#20', system: 'Sistema Menor Melódica', name: 'Locrio ♮2', steps: [0, 2, 3, 5, 6, 8, 10], intervals: ['1', '2', 'b3', '4', 'b5', 'b6', 'b7'], preferFlats: true },
        id21: { id: '#21', system: 'Sistema Menor Melódica', name: 'Mixo Alt', steps: [0, 1, 3, 4, 6, 8, 10], intervals: ['1', 'b2', '#2', '3', 'b5', 'b6', 'b7'], preferFlats: true },

        // Sistema Mayor Armónica
        id22: { id: '#22', system: 'Sistema Mayor Armónica', name: 'Jón b6', steps: [0, 2, 4, 5, 7, 8, 11], intervals: ['1', '2', '3', '4', '5', 'b6', '7'], preferFlats: true },
        id23: { id: '#23', system: 'Sistema Mayor Armónica', name: 'Loc ♮2♮6', steps: [0, 2, 3, 5, 6, 9, 10], intervals: ['1', '2', 'b3', '4', 'b5', '6', 'b7'], preferFlats: true },
        id24: { id: '#24', system: 'Sistema Mayor Armónica', name: 'Mix b2#2b6', steps: [0, 1, 3, 4, 7, 8, 10], intervals: ['1', 'b2', '#2', '3', '5', 'b6', 'b7'], preferFlats: true },
        id25: { id: '#25', system: 'Sistema Mayor Armónica', name: 'Dór #4♮7', steps: [0, 2, 3, 6, 7, 9, 11], intervals: ['1', '2', 'b3', '#4', '5', '6', '7'], preferFlats: false },
        id26: { id: '#26', system: 'Sistema Mayor Armónica', name: 'Mixo b2', steps: [0, 1, 4, 5, 7, 9, 10], intervals: ['1', 'b2', '3', '4', '5', '6', 'b7'], preferFlats: true },
        id27: { id: '#27', system: 'Sistema Mayor Armónica', name: 'Lid #2#5', steps: [0, 3, 4, 6, 8, 9, 11], intervals: ['1', '#2', '3', '#4', '#5', '6', '7'], preferFlats: false },
        id28: { id: '#28', system: 'Sistema Mayor Armónica', name: 'Locrio bb7', steps: [0, 1, 3, 5, 6, 8, 9], intervals: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'bb7'], preferFlats: true }
    };

    const INTERVAL_LABELS_BY_SEMITONE = {
        0: '1',
        1: 'b2',
        2: '2',
        3: 'b3',
        4: '3',
        5: '4',
        6: '#4',
        7: '5',
        8: 'b6',
        9: '6',
        10: 'b7',
        11: '7'
    };

    const CLOSED_GMC_PAIRINGS = [
        { family1: 'Triada', family2: 'Triada', group1: [0, 2, 4], group2: [1, 3, 5] },
        { family1: 'Triada', family2: '7th no 5', group1: [3, 5, 0], group2: [2, 4, 1] },
        { family1: 'Triada', family2: '7th no 3', group1: [5, 0, 2], group2: [4, 1, 3] },
        { family1: 'Sus4', family2: 'Sus4', group1: [5, 1, 2], group2: [4, 0, 3] },
        { family1: 'Sus4', family2: '7th no 5', group1: [4, 0, 1], group2: [3, 5, 2] },
        { family1: 'Sus4', family2: '7th no 3', group1: [1, 4, 5], group2: [2, 3, 0] },
        { family1: 'Cluster', family2: 'Cluster', group1: [2, 0, 1], group2: [4, 5, 3] },
        { family1: 'Cluster', family2: '7th no 5', group1: [3, 1, 2], group2: [5, 0, 4] },
        { family1: 'Cluster', family2: '7th no 3', group1: [2, 3, 4], group2: [0, 1, 5] },
        { family1: '7th no 5', family2: '7th no 3', group1: [0, 1, 3], group2: [5, 2, 4] }
    ];

    const OPEN_GMC_PAIRINGS = [
        { family1: 'Triada', family2: 'Triada', group1: [0, 4, 2], group2: [1, 5, 3] },
        { family1: 'Triada', family2: '7th no 5', group1: [3, 0, 5], group2: [2, 1, 4] },
        { family1: 'Triada', family2: '7th no 3', group1: [5, 2, 0], group2: [4, 3, 1] },
        { family1: 'Sus4', family2: 'Sus4', group1: [5, 2, 1], group2: [4, 3, 0] },
        { family1: 'Sus4', family2: '7th no 5', group1: [4, 1, 0], group2: [3, 2, 5] },
        { family1: 'Sus4', family2: '7th no 3', group1: [1, 5, 4], group2: [2, 0, 3] },
        { family1: 'Cluster', family2: 'Cluster', group1: [2, 1, 0], group2: [4, 3, 5] },
        { family1: 'Cluster', family2: '7th no 5', group1: [3, 2, 1], group2: [5, 4, 0] },
        { family1: 'Cluster', family2: '7th no 3', group1: [2, 4, 3], group2: [0, 5, 1] },
        { family1: '7th no 5', family2: '7th no 3', group1: [0, 3, 1], group2: [5, 4, 2] }
    ];

    const OPEN_INVERSION_MAP = {
        '0,4,2': { fundamental: [0, 4, 2], first: [2, 0, 4], second: [4, 2, 0] },
        '1,5,3': { fundamental: [1, 5, 3], first: [3, 1, 5], second: [5, 3, 1] },
        '3,0,5': { fundamental: [3, 0, 5], first: [5, 3, 0], second: [0, 5, 3] },
        '2,1,4': { fundamental: [2, 1, 4], first: [4, 2, 1], second: [1, 4, 2] },
        '5,2,0': { fundamental: [5, 2, 0], first: [0, 5, 2], second: [2, 0, 5] },
        '4,3,1': { fundamental: [4, 3, 1], first: [1, 4, 3], second: [3, 1, 4] },
        '5,2,1': { fundamental: [5, 2, 1], first: [1, 5, 2], second: [2, 1, 5] },
        '4,3,0': { fundamental: [4, 3, 0], first: [0, 4, 3], second: [3, 0, 4] },
        '4,1,0': { fundamental: [4, 1, 0], first: [0, 4, 1], second: [1, 0, 4] },
        '3,2,5': { fundamental: [3, 2, 5], first: [5, 3, 2], second: [2, 5, 3] },
        '3,2,1': { fundamental: [3, 2, 1], first: [1, 3, 2], second: [2, 1, 3] },
        '1,5,4': { fundamental: [1, 5, 4], first: [4, 1, 5], second: [5, 4, 1] },
        '2,0,3': { fundamental: [2, 0, 3], first: [3, 2, 0], second: [0, 3, 2] },
        '2,1,0': { fundamental: [2, 1, 0], first: [0, 2, 1], second: [1, 0, 2] },
        '4,3,5': { fundamental: [4, 3, 5], first: [5, 4, 3], second: [3, 5, 4] },
        '5,4,0': { fundamental: [5, 4, 0], first: [0, 5, 4], second: [4, 0, 5] },
        '2,4,3': { fundamental: [2, 4, 3], first: [3, 2, 4], second: [4, 3, 2] },
        '0,5,1': { fundamental: [0, 5, 1], first: [1, 0, 5], second: [5, 1, 0] },
        '0,3,1': { fundamental: [0, 3, 1], first: [1, 0, 3], second: [3, 1, 0] },
        '5,4,2': { fundamental: [5, 4, 2], first: [2, 5, 4], second: [4, 2, 5] }
    };

    // Supported instrument tunings (low string 6 to high string 1 — all uppercase)
    const TUNINGS = {
        guitar: {
            id: 'guitar',
            name: 'Guitarra (EADGBE)',
            shortName: 'Guitarra',
            stringNames: ['E', 'A', 'D', 'G', 'B', 'E'],
            openMidi: [40, 45, 50, 55, 59, 64], // E2, A2, D3, G3, B3, E4
            pitchClasses: [4, 9, 2, 7, 11, 4],
            clefLabel: 'Sol 8vb'
        },
        requinto: {
            id: 'requinto',
            name: 'Requinto (ADGCEA)',
            shortName: 'Requinto',
            stringNames: ['A', 'D', 'G', 'C', 'E', 'A'],
            openMidi: [45, 50, 55, 60, 64, 69], // A2, D3, G3, C4, E4, A4
            pitchClasses: [9, 2, 7, 0, 4, 9],
            clefLabel: 'Sol 8vb · Requinto'
        }
    };

    let activeTuningId = 'guitar';

    const getActiveTuning = () => TUNINGS[activeTuningId] || TUNINGS.guitar;

    const setActiveTuning = (tuningId) => {
        activeTuningId = TUNINGS[tuningId] ? tuningId : 'guitar';
        return getActiveTuning();
    };

    // Standard guitar tuning defaults (kept for reference)
    const GUITAR_TUNING = TUNINGS.guitar.pitchClasses;
    const GUITAR_OPEN_MIDI = TUNINGS.guitar.openMidi;

    const findCanonicalNote = (note) => {
        if (!note) return note;
        const clean = note.replace('b', '♭').replace('♯', '#');
        const noteObj = NOTES_CHROMATIC.find(n => n.sharp === clean || n.flat === clean);
        return noteObj ? noteObj.sharp : clean;
    };

    const getPitchClass = (note) => {
        const canonical = findCanonicalNote(note);
        const idx = SHARP_NOTES.indexOf(canonical);
        return idx >= 0 ? idx : 0;
    };

    const getPlaybackNote = (note) => {
        const canonical = findCanonicalNote(note);
        const noteObj = NOTES_CHROMATIC.find(n => n.sharp === canonical);
        return noteObj ? noteObj.playback : canonical;
    };

    const generateScale = (rootNote, scaleTypeKey = 'id01') => {
        const rootIndex = getPitchClass(rootNote);
        const scaleDef = SCALE_TYPES[scaleTypeKey] || SCALE_TYPES.id01;
        return scaleDef.steps.map(step => SHARP_NOTES[(rootIndex + step) % 12]);
    };

    const getDefaultSpellingsForScale = (rootNote, scaleTypeKey = 'id01') => {
        const keyInfo = KEY_OPTIONS.find(k => k.value === rootNote);
        const scaleDef = SCALE_TYPES[scaleTypeKey] || SCALE_TYPES.id01;

        let useFlats = false;
        if (keyInfo && keyInfo.preferFlats) {
            useFlats = true;
        } else if (scaleDef.preferFlats && (rootNote === 'C' || rootNote === 'F' || rootNote === 'G' || rootNote === 'D')) {
            useFlats = rootNote === 'C' || rootNote === 'F';
        }

        const spellings = {};
        NOTES_CHROMATIC.forEach(n => {
            spellings[n.sharp] = useFlats ? n.flat : n.sharp;
        });

        return { spellings, useFlats };
    };

    const getIntervalLabel = (note, rootNote, scaleTypeKey = null) => {
        if (!rootNote || !note) return '';
        const diff = (getPitchClass(note) - getPitchClass(rootNote) + 12) % 12;
        if (scaleTypeKey && SCALE_TYPES[scaleTypeKey]) {
            const idx = SCALE_TYPES[scaleTypeKey].steps.indexOf(diff);
            if (idx !== -1) return SCALE_TYPES[scaleTypeKey].intervals[idx];
        }
        return INTERVAL_LABELS_BY_SEMITONE[diff] || '';
    };

    const applyInversion = (noteIndices, inversion, voicing) => {
        if (noteIndices.length !== 3) return noteIndices;
        const indicesStr = noteIndices.join(',');
        if (voicing === 'closed') {
            if (inversion === '1') return [noteIndices[1], noteIndices[2], noteIndices[0]];
            if (inversion === '2') return [noteIndices[2], noteIndices[0], noteIndices[1]];
        } else if (voicing === 'open') {
            const inversions = OPEN_INVERSION_MAP[indicesStr];
            if (inversions) {
                if (inversion === '1') return inversions.first;
                if (inversion === '2') return inversions.second;
            }
        }
        return noteIndices;
    };

    const getChordMidiNotes = (orderedNotes, voicing = 'closed', baseMidi = 52) => {
        if (!orderedNotes || orderedNotes.length === 0) return [];
        const notesToBuild = (voicing === 'open' && orderedNotes.length === 3)
            ? orderedNotes
            : orderedNotes;
        const midis = [];
        let prevMidi = null;

        notesToBuild.forEach((note, idx) => {
            const pc = getPitchClass(note);
            let midi;
            if (idx === 0) {
                const baseOctave = Math.floor(baseMidi / 12) * 12;
                midi = baseOctave + pc;
                if (midi < baseMidi - 4) midi += 12;
                if (midi > baseMidi + 8) midi -= 12;
            } else {
                const prevOct = Math.floor(prevMidi / 12) * 12;
                midi = prevOct + pc;
                while (midi <= prevMidi) {
                    midi += 12;
                }
            }
            midis.push(midi);
            prevMidi = midi;
        });

        // For Drop-2 open voicings, verify m1-m0 < 12, m2-m1 < 12, and m2-m0 > 12
        if (voicing === 'open' && midis.length === 3 && (midis[2] - midis[0]) <= 12) {
            // Convert closed [n0, n1, n2] to true Drop-2 by dropping 2nd voice (middle) down 1 octave
            const dropped = [midis[1] - 12, midis[0], midis[2]];
            return dropped;
        }

        return midis;
    };

    const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    const midiToName = (midi, getSpellingFn = null) => {
        const note = SHARP_NOTES[((midi % 12) + 12) % 12];
        const octave = Math.floor(midi / 12) - 1;
        const name = typeof getSpellingFn === 'function' ? getSpellingFn(note) : note;
        return `${name}${octave}`;
    };

    GMC.constants = {
        NOTES_CHROMATIC,
        SHARP_NOTES,
        KEY_OPTIONS,
        SCALE_SYSTEMS,
        SCALE_TYPES,
        CLOSED_GMC_PAIRINGS,
        OPEN_GMC_PAIRINGS,
        OPEN_INVERSION_MAP,
        TUNINGS,
        getActiveTuning,
        setActiveTuning,
        GUITAR_TUNING,
        GUITAR_OPEN_MIDI
    };

    GMC.theory = {
        findCanonicalNote,
        getPitchClass,
        getPlaybackNote,
        generateScale,
        getDefaultSpellingsForScale,
        getIntervalLabel,
        applyInversion,
        getChordMidiNotes,
        midiToFreq,
        midiToName
    };
})(window);
