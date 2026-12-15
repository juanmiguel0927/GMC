(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    let audioCtx = null;
    let masterGain = null;
    let isMuted = false;
    let volume = 0.75;
    let bpm = 110;
    let instrument = 'guitar'; // 'guitar' | 'synth'
    let onNoteSoundedCallback = null;

    const activeTimers = new Set();
    const highlightTimers = new WeakMap();

    const ensureAudioContext = () => {
        if (!audioCtx) {
            const AudioCtx = global.AudioContext || global.webkitAudioContext;
            if (!AudioCtx) return null;
            audioCtx = new AudioCtx();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = isMuted ? 0 : volume;
            masterGain.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    };

    const setOnNoteSounded = (cb) => {
        onNoteSoundedCallback = typeof cb === 'function' ? cb : null;
    };

    const notifySounded = (payload) => {
        if (onNoteSoundedCallback) {
            onNoteSoundedCallback(payload);
        }
    };

    const setVolume = (val) => {
        volume = Math.max(0, Math.min(1, Number(val)));
        if (masterGain && audioCtx) {
            masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, audioCtx.currentTime, 0.02);
        }
    };

    const setMuted = (muted) => {
        isMuted = Boolean(muted);
        if (masterGain && audioCtx) {
            masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, audioCtx.currentTime, 0.02);
        }
    };

    const setBpm = (newBpm) => {
        bpm = Math.max(40, Math.min(220, parseInt(newBpm, 10) || 110));
    };

    const setInstrument = (inst) => {
        instrument = inst === 'synth' ? 'synth' : 'guitar';
    };

    const getSettings = () => ({ volume, isMuted, bpm, instrument });

    const stopAllSequences = () => {
        activeTimers.forEach(id => clearTimeout(id));
        activeTimers.clear();
    };

    const highlightNote = (element, durationMs = 360) => {
        if (!element) return;
        const existingTimer = highlightTimers.get(element);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }
        element.classList.add('active-note');
        const timer = setTimeout(() => {
            element.classList.remove('active-note');
            highlightTimers.delete(element);
        }, durationMs);
        highlightTimers.set(element, timer);
    };

    const triggerMidiNote = (midi, durationSec = 1.2, delaySec = 0) => {
        const ctx = ensureAudioContext();
        if (!ctx || isMuted) return;

        const freq = GMC.theory.midiToFreq(midi);
        const now = ctx.currentTime + Math.max(0.01, delaySec);

        const noteGain = ctx.createGain();
        noteGain.connect(masterGain);

        if (instrument === 'guitar') {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 1.8), now + Math.min(durationSec, 1.1));
            filter.Q.value = 1.2;
            filter.connect(noteGain);

            const osc1 = ctx.createOscillator();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(freq, now);

            const osc2 = ctx.createOscillator();
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(freq, now);

            const osc1Gain = ctx.createGain();
            osc1Gain.gain.value = 0.68;
            const osc2Gain = ctx.createGain();
            osc2Gain.gain.value = 0.24;

            osc1.connect(osc1Gain);
            osc2.connect(osc2Gain);
            osc1Gain.connect(filter);
            osc2Gain.connect(filter);

            noteGain.gain.setValueAtTime(0.0001, now);
            noteGain.gain.linearRampToValueAtTime(0.42, now + 0.008);
            noteGain.gain.exponentialRampToValueAtTime(0.14, now + 0.22);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + durationSec + 0.05);
            osc2.stop(now + durationSec + 0.05);
        } else {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(3500, freq * 4.5), now);
            filter.connect(noteGain);

            const osc1 = ctx.createOscillator();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(freq, now);

            const osc2 = ctx.createOscillator();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(freq * 2, now);

            const osc1Gain = ctx.createGain();
            osc1Gain.gain.value = 0.72;
            const osc2Gain = ctx.createGain();
            osc2Gain.gain.value = 0.14;

            osc1.connect(osc1Gain);
            osc2.connect(osc2Gain);
            osc1Gain.connect(filter);
            osc2Gain.connect(filter);

            noteGain.gain.setValueAtTime(0.0001, now);
            noteGain.gain.linearRampToValueAtTime(0.35, now + 0.015);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + durationSec + 0.05);
            osc2.stop(now + durationSec + 0.05);
        }
    };

    /**
     * Plays a single MIDI note, highlights its source element, and notifies the interactive fretboard.
     */
    const playAndHighlightMidi = (midi, element, durationSec = 1.1, posMeta = null) => {
        triggerMidiNote(midi, durationSec, 0);
        highlightNote(element, 420);
        notifySounded({
            midi,
            string: posMeta && typeof posMeta.string === 'number' ? posMeta.string : -1,
            fret: posMeta && typeof posMeta.fret === 'number' ? posMeta.fret : -1,
            durationMs: 750
        });
    };

    /**
     * Plays a chord (array of { midi, string?, fret? } or plain MIDI numbers) with guitar strum.
     */
    const playChord = (notesOrMidis, elements = []) => {
        if (!notesOrMidis || notesOrMidis.length === 0) return;
        const strumStepSec = instrument === 'guitar' ? 0.036 : 0.012;
        notesOrMidis.forEach((item, idx) => {
            const midi = typeof item === 'number' ? item : item.midi;
            const string = typeof item === 'object' && typeof item.string === 'number' ? item.string : -1;
            const fret = typeof item === 'object' && typeof item.fret === 'number' ? item.fret : -1;

            triggerMidiNote(midi, 1.65, idx * strumStepSec);
            const timer = setTimeout(() => {
                if (elements[idx]) {
                    highlightNote(elements[idx], 700);
                }
                notifySounded({ midi, string, fret, durationMs: 1100 });
                activeTimers.delete(timer);
            }, idx * strumStepSec * 1000);
            activeTimers.add(timer);
        });
    };

    const ARP_PERMUTATIONS = {
        '123': { order: [0, 1, 2], label: '1–2–3', desc: 'Ascendente: Grave → Media → Aguda' },
        '132': { order: [0, 2, 1], label: '1–3–2', desc: 'Salto agudo: Grave → Aguda → Media' },
        '213': { order: [1, 0, 2], label: '2–1–3', desc: 'Pivote medio: Media → Grave → Aguda' },
        '231': { order: [1, 2, 0], label: '2–3–1', desc: 'Ciclo superior: Media → Aguda → Grave' },
        '312': { order: [2, 0, 1], label: '3–1–2', desc: 'Salto grave: Aguda → Grave → Media' },
        '321': { order: [2, 1, 0], label: '3–2–1', desc: 'Descendente: Aguda → Media → Grave' }
    };
    const ARP_KEYS = ['123', '132', '213', '231', '312', '321'];

    const resolveArpPermutation = (patternKey = '123', stepIdx = 0, notesOrMidis = null, lastMidi = null) => {
        if (patternKey === 'mix') {
            // If we have the current triad notes and the previous melodic MIDI pitch,
            // choose a musically coherent permutation that links by closest melodic note!
            if (Array.isArray(notesOrMidis) && notesOrMidis.length === 3 && typeof lastMidi === 'number') {
                const midis = notesOrMidis.map(n => (typeof n === 'number' ? n : n.midi));
                const scored = ARP_KEYS.map(k => {
                    const perm = ARP_PERMUTATIONS[k];
                    const [i0, i1, i2] = perm.order;
                    const m0 = midis[i0];
                    const m1 = midis[i1];
                    const m2 = midis[i2];
                    const entryDist = Math.abs(m0 - lastMidi);
                    // Prefer smooth 1-2 semitone melodic step (or common tone 0) from previous ending note
                    const entryCost = entryDist === 0 ? 1.4 : (entryDist <= 2 ? entryDist * 0.9 : entryDist * 2.2);
                    // Favor smoother internal contour + tiny musical jitter so it's organic, not robotic
                    const internalCost = (Math.abs(m1 - m0) + Math.abs(m2 - m1)) * 0.14;
                    const jitter = Math.random() * 1.1;
                    return { key: k, perm, score: entryCost + internalCost + jitter };
                });
                scored.sort((a, b) => a.score - b.score);
                return scored[0].perm;
            }
            const k = ARP_KEYS[Math.floor(Math.random() * ARP_KEYS.length)];
            return ARP_PERMUTATIONS[k];
        }
        return ARP_PERMUTATIONS[patternKey] || ARP_PERMUTATIONS['123'];
    };

    /**
     * Plays an arpeggio using any of the 6 permutations (123, 132, 213, 231, 312, 321) or 'mix' (melodic voice-leading).
     * Notes are ordered low -> high (index 0 = 1 Grave, 1 = 2 Media, 2 = 3 Aguda).
     * Supports `silent: true` so visuals (staff/fretboard) still animate when triads are muted.
     */
    const playArpeggio = (notesOrMidis, elements = [], options = {}) => {
        if (!notesOrMidis || notesOrMidis.length === 0) return null;
        const {
            pattern = '123',
            stepIdx = 0,
            lastMidi = null,
            stepMs = null,
            stopPrevious = true,
            silent = false,
            onEachNote = null
        } = options;

        if (stopPrevious) stopAllSequences();

        const perm = resolveArpPermutation(pattern, stepIdx, notesOrMidis, lastMidi);
        const order = notesOrMidis.length === 3
            ? perm.order
            : notesOrMidis.map((_, i) => i);
        const intervalMs = stepMs || ((60 / bpm) * 500);
        const noteDurSec = Math.max(0.4, (intervalMs / 1000) * 1.45);

        order.forEach((origIdx, seqPos) => {
            const item = notesOrMidis[origIdx];
            if (!item && item !== 0) return;
            const midi = typeof item === 'number' ? item : item.midi;
            const string = typeof item === 'object' && typeof item.string === 'number' ? item.string : -1;
            const fret = typeof item === 'object' && typeof item.fret === 'number' ? item.fret : -1;

            const timer = setTimeout(() => {
                if (!silent) {
                    triggerMidiNote(midi, noteDurSec, 0);
                }
                if (elements && elements[origIdx]) {
                    highlightNote(elements[origIdx], Math.max(220, intervalMs * 0.85));
                }
                const durationMs = Math.max(260, intervalMs * 0.96);
                if (!silent) {
                    notifySounded({ midi, string, fret, durationMs });
                }
                if (typeof onEachNote === 'function') {
                    onEachNote({ midi, string, fret, durationMs, origIdx, seqPos, stepNum: seqPos + 1, perm });
                }
                activeTimers.delete(timer);
            }, seqPos * intervalMs);
            activeTimers.add(timer);
        });

        const lastIdx = order[order.length - 1];
        const lastItem = notesOrMidis[lastIdx];
        const endMidi = typeof lastItem === 'number' ? lastItem : (lastItem ? lastItem.midi : null);
        return { ...perm, endMidi };
    };

    const rhythmToMs = (rhythm) => {
        const quarterMs = (60 / bpm) * 1000;
        if (rhythm === '1n') return quarterMs * 4;
        if (rhythm === '2n') return quarterMs * 2;
        if (rhythm === '4n') return quarterMs;
        if (rhythm === '8t') return quarterMs / 3;
        if (rhythm === '16n') return quarterMs / 4;
        return quarterMs / 2;
    };

    const playMetronomeClick = (isAccent = false) => {
        const ctx = ensureAudioContext();
        if (!ctx || isMuted) return;
        const now = ctx.currentTime + 0.005;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isAccent ? 1280 : 880, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(isAccent ? 0.22 : 0.12, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
    };

    const playBassNote = (midi, durationSec = 0.85, delaySec = 0) => {
        const ctx = ensureAudioContext();
        if (!ctx || isMuted) return;
        const freq = GMC.theory.midiToFreq(midi);
        const now = ctx.currentTime + Math.max(0.008, delaySec);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(720, freq * 4), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.6), now + durationSec);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.45, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + durationSec + 0.04);
    };

    const playSequence = (items, rhythm = '8n', options = {}) => {
        if (!items || items.length === 0) return;
        stopAllSequences();

        const stepMs = rhythmToMs(rhythm);
        const durationSec = Math.max(0.32, (stepMs / 1000) * 1.45);
        const { loop = false, onStep = null } = options;

        const runPass = () => {
            items.forEach((item, idx) => {
                const timer = setTimeout(() => {
                    const midi = typeof item.midi === 'number'
                        ? item.midi
                        : 60 + GMC.theory.getPitchClass(item.note);
                    const string = typeof item.string === 'number' ? item.string : -1;
                    const fret = typeof item.fret === 'number' ? item.fret : -1;
                    triggerMidiNote(midi, durationSec, 0);
                    if (item.element) {
                        highlightNote(item.element, Math.max(200, stepMs * 0.85));
                    }
                    notifySounded({ midi, string, fret, durationMs: Math.max(320, stepMs * 0.95) });
                    if (typeof onStep === 'function') onStep(idx, item);
                    activeTimers.delete(timer);
                }, idx * stepMs);
                activeTimers.add(timer);
            });

            if (loop) {
                const loopTimer = setTimeout(() => {
                    activeTimers.delete(loopTimer);
                    runPass();
                }, items.length * stepMs);
                activeTimers.add(loopTimer);
            }
        };

        runPass();
    };

    const playChordSequence = (chords, rhythm = '2n', options = {}) => {
        if (!chords || chords.length === 0) return;
        stopAllSequences();

        const stepMs = rhythmToMs(rhythm);
        const {
            loop = false,
            onStep = null,
            playStyle = 'plaque',
            arpPattern = '123'
        } = options;

        let globalStep = 0;
        let lastMelodicMidi = null;
        let lastExec = null;
        let execStreak = 0;

        const runPass = () => {
            chords.forEach((chordObj, idx) => {
                const timer = setTimeout(() => {
                    let useArp = playStyle === 'arpeggio';
                    if (playStyle === 'combined') {
                        if (execStreak >= 2) {
                            useArp = lastExec !== 'arpeggio';
                        } else {
                            const arpProb = lastExec === 'plaque' ? 0.68 : 0.52;
                            useArp = Math.random() < arpProb;
                        }
                        const chosen = useArp ? 'arpeggio' : 'plaque';
                        execStreak = chosen === lastExec ? execStreak + 1 : 1;
                        lastExec = chosen;
                    }
                    if (chordObj.voicing && chordObj.voicing.notes) {
                        if (useArp) {
                            const effPattern = playStyle === 'combined' && arpPattern === '123' ? 'mix' : arpPattern;
                            const res = playArpeggio(chordObj.voicing.notes, [], {
                                pattern: effPattern,
                                stepIdx: globalStep,
                                lastMidi: lastMelodicMidi,
                                stepMs: Math.max(110, stepMs / 3.15),
                                stopPrevious: false
                            });
                            if (res && typeof res.endMidi === 'number') lastMelodicMidi = res.endMidi;
                        } else {
                            const strumStepSec = instrument === 'guitar' ? 0.032 : 0.01;
                            chordObj.voicing.notes.forEach((nObj, nIdx) => {
                                triggerMidiNote(nObj.midi, Math.max(0.65, (stepMs / 1000) * 0.95), nIdx * strumStepSec);
                                notifySounded({
                                    midi: nObj.midi,
                                    string: nObj.string,
                                    fret: nObj.fret,
                                    durationMs: Math.max(450, stepMs * 0.88)
                                });
                            });
                            const topNote = chordObj.voicing.notes[chordObj.voicing.notes.length - 1];
                            if (topNote) lastMelodicMidi = topNote.midi;
                        }
                    }
                    if (chordObj.element) {
                        highlightNote(chordObj.element, Math.max(320, stepMs * 0.85));
                    }
                    if (typeof onStep === 'function') onStep(idx, chordObj);
                    globalStep++;
                    activeTimers.delete(timer);
                }, idx * stepMs);
                activeTimers.add(timer);
            });

            if (loop) {
                const loopTimer = setTimeout(() => {
                    activeTimers.delete(loopTimer);
                    runPass();
                }, chords.length * stepMs);
                activeTimers.add(loopTimer);
            }
        };

        runPass();
    };

    GMC.audio = {
        ARP_PERMUTATIONS,
        resolveArpPermutation,
        setOnNoteSounded,
        setVolume,
        setMuted,
        setBpm,
        setInstrument,
        getSettings,
        stopAllSequences,
        highlightNote,
        triggerMidiNote,
        playBassNote,
        playMetronomeClick,
        playAndHighlightMidi,
        playChord,
        playArpeggio,
        playSequence,
        playChordSequence,
        rhythmToMs
    };
})(window);
