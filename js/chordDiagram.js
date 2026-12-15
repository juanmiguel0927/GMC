(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const CLOSED_STRING_SETS = [
        [2, 3, 4], // strings 4-3-2
        [3, 4, 5], // strings 3-2-1
        [1, 2, 3], // strings 5-4-3
        [0, 1, 2]  // strings 6-5-4
    ];

    const OPEN_STRING_SETS = [
        [1, 2, 4],
        [2, 3, 5],
        [1, 3, 5],
        [0, 2, 4],
        [0, 1, 3],
        [0, 2, 3],
        [1, 2, 5],
        [2, 3, 4],
        [3, 4, 5]
    ];

    const getTuning = (tuningOverride = null) => {
        if (tuningOverride && Array.isArray(tuningOverride.openMidi)) return tuningOverride;
        return GMC.constants.getActiveTuning();
    };

    const findFretsForPitchClass = (stringIdx, targetPc, maxFret = 15, openMidiArr = null) => {
        const openMidis = openMidiArr || getTuning().openMidi;
        const openMidi = openMidis[stringIdx];
        const frets = [];
        for (let f = 0; f <= maxFret; f++) {
            if ((openMidi + f) % 12 === targetPc) {
                frets.push(f);
            }
        }
        return frets;
    };

    /**
     * Computes ergonomic left-hand fingering ('0' for open, '1'-'4' for fretted notes).
     * Returns a map keyed by `${string}:${fret}` and also attaches `.finger` to a copy of notes.
     */
    const computeFingering = (notesList) => {
        const fingerMap = {};
        if (!Array.isArray(notesList) || notesList.length === 0) return fingerMap;

        const validNotes = notesList.filter(n => n && typeof n.string === 'number' && n.string >= 0 && typeof n.fret === 'number' && n.fret >= 0);
        const fretted = validNotes.filter(n => n.fret > 0);
        validNotes.filter(n => n.fret === 0).forEach(n => {
            fingerMap[`${n.string}:${n.fret}`] = '0';
        });

        if (fretted.length === 0) return fingerMap;

        const minFret = Math.min(...fretted.map(n => n.fret));
        const maxFret = Math.max(...fretted.map(n => n.fret));
        const span = maxFret - minFret;

        // Group fretted notes by fret ascending, then string ascending (low string to high string)
        const sorted = [...fretted].sort((a, b) => a.fret - b.fret || a.string - b.string);
        const usedFingers = new Set();

        // Check if multiple notes share minFret (potential index-finger barre)
        const minFretNotes = sorted.filter(n => n.fret === minFret);
        const canBarreMinFret = minFretNotes.length >= 2 && (span >= 2 || sorted.length >= 4);

        sorted.forEach(n => {
            const key = `${n.string}:${n.fret}`;
            const rel = n.fret - minFret;

            if (rel === 0 && canBarreMinFret) {
                fingerMap[key] = '1';
                usedFingers.add(1);
                return;
            }

            let preferred;
            if (span <= 3) {
                preferred = rel + 1; // 1-finger-per-fret
            } else {
                // 4-fret span (5 frets inclusive): compress middle slightly
                preferred = rel === 0 ? 1 : (rel === 1 ? 2 : (rel === 2 ? 2 : (rel === 3 ? 3 : 4)));
            }

            // Avoid assigning the exact same finger to two different notes on the same fret (unless barre)
            let chosen = Math.max(1, Math.min(4, preferred));
            if (usedFingers.has(chosen)) {
                // Try stepping up first, then down
                let found = null;
                for (let f = chosen + 1; f <= 4; f++) {
                    if (!usedFingers.has(f)) {
                        found = f;
                        break;
                    }
                }
                if (found === null) {
                    for (let f = chosen - 1; f >= 1; f--) {
                        if (!usedFingers.has(f)) {
                            found = f;
                            break;
                        }
                    }
                }
                if (found !== null) chosen = found;
            }

            usedFingers.add(chosen);
            fingerMap[key] = String(chosen);
        });

        return fingerMap;
    };

    /**
     * Finds playable voicings for a 3-note ordered chord (bass -> middle -> top)
     * in the active tuning (Guitar EADGBE or Requinto ADGCEA), ordered along the neck.
     */
    const findGuitarVoicings = (orderedNotes, voicing = 'closed', options = {}) => {
        if (!orderedNotes || orderedNotes.length !== 3) return [];

        if (voicing === 'mixed') {
            // Closed order is [n0, n1, n2]. True Drop-2 (2nd voice down 1 octave) with the same bass n0 is [n0, n2, n1]!
            const openOrder = [orderedNotes[0], orderedNotes[2], orderedNotes[1]];
            const closedList = findGuitarVoicings(orderedNotes, 'closed', options).map(v => ({ ...v, voicingType: 'Cerrado' }));
            const openList = findGuitarVoicings(openOrder, 'open', options).map(v => ({ ...v, voicingType: 'Abierto' }));
            const merged = [];
            const seen = new Set();
            const maxLen = Math.max(closedList.length, openList.length);
            for (let i = 0; i < maxLen; i++) {
                if (closedList[i] && !seen.has(closedList[i].key)) {
                    merged.push(closedList[i]);
                    seen.add(closedList[i].key);
                }
                if (openList[i] && !seen.has(openList[i].key)) {
                    merged.push(openList[i]);
                    seen.add(openList[i].key);
                }
                if (merged.length >= 8) break;
            }
            if (!options.zone) {
                merged.sort((a, b) => a.minFret - b.minFret || a.avgFret - b.avgFret);
            }
            return merged;
        }

        const tuning = getTuning(options.tuning);
        const openMidis = tuning.openMidi;
        const { getPitchClass } = GMC.theory;
        const pcs = orderedNotes.map(getPitchClass);
        const stringSets = voicing === 'open' ? OPEN_STRING_SETS : CLOSED_STRING_SETS;
        const zone = options.zone || null; // optional { min, max }
        const octaveShift = typeof options.octaveShift === 'number' ? options.octaveShift : 0; // -1 | 0 | 1
        const baseCenterMidi = tuning.id === 'requinto' ? 64 : 59;
        const targetCenterMidi = baseCenterMidi + octaveShift * 8;

        const candidates = [];

        stringSets.forEach((sSet, setOrder) => {
            const [s0, s1, s2] = sSet;
            const frets0 = findFretsForPitchClass(s0, pcs[0], 14, openMidis);
            const frets1 = findFretsForPitchClass(s1, pcs[1], 15, openMidis);
            const frets2 = findFretsForPitchClass(s2, pcs[2], 15, openMidis);

            frets0.forEach(f0 => {
                const m0 = openMidis[s0] + f0;
                frets1.forEach(f1 => {
                    const m1 = openMidis[s1] + f1;
                    if (m1 <= m0) return;
                    frets2.forEach(f2 => {
                        const m2 = openMidis[s2] + f2;
                        if (m2 <= m1) return;

                        const iv1 = m1 - m0;
                        const iv2 = m2 - m1;
                        const pitchSpan = m2 - m0;

                        if (voicing === 'open') {
                            // True Drop-2 (Open) triad: moving the 2nd voice down 1 octave guarantees:
                            // 0 < (m1 - m0) < 12, 0 < (m2 - m1) < 12, and 12 < (m2 - m0) < 24!
                            if (iv1 <= 0 || iv1 >= 12 || iv2 <= 0 || iv2 >= 12 || pitchSpan <= 12 || pitchSpan >= 24) return;
                        } else {
                            // True Closed triad: all 3 voices strictly within 1 octave (m2 - m0 < 12)
                            if (iv1 <= 0 || iv2 <= 0 || pitchSpan >= 12) return;
                        }

                        const allFrets = [f0, f1, f2];
                        const fretted = allFrets.filter(f => f > 0);
                        const minF = fretted.length ? Math.min(...fretted) : 0;
                        const maxF = fretted.length ? Math.max(...fretted) : 0;
                        const span = fretted.length ? (maxF - minF) : 0;

                        if (span > 4 || maxF > 15) return;

                        const avgMidi = (m0 + m1 + m2) / 3;
                        let score = span * 6 + setOrder * 2;
                        if (minF >= 1 && maxF <= 12) score -= 4;

                        if (octaveShift !== 0) {
                            score += Math.abs(avgMidi - targetCenterMidi) * 2.4;
                        }

                        if (zone) {
                            const insideCount = allFrets.filter(f => f >= zone.min && f <= zone.max).length;
                            const distToZone = allFrets.reduce((acc, f) => {
                                if (f < zone.min) return acc + (zone.min - f);
                                if (f > zone.max) return acc + (f - zone.max);
                                return acc;
                            }, 0);
                            score += distToZone * 8 - insideCount * 6;
                        }

                        if (voicing === 'open') {
                            if (pitchSpan >= 14 && pitchSpan <= 20) score -= 6;
                        } else {
                            if (pitchSpan <= 11) score -= 6;
                        }

                        const frets = [null, null, null, null, null, null];
                        frets[s0] = f0;
                        frets[s1] = f1;
                        frets[s2] = f2;

                        const avgFret = (f0 + f1 + f2) / 3;
                        const notes = [
                            { string: s0, fret: f0, midi: m0, note: orderedNotes[0] },
                            { string: s1, fret: f1, midi: m1, note: orderedNotes[1] },
                            { string: s2, fret: f2, midi: m2, note: orderedNotes[2] }
                        ];

                        candidates.push({
                            score,
                            avgFret,
                            avgMidi,
                            minFret: minF,
                            maxFret: maxF,
                            voicingType: voicing === 'open' ? 'Abierto' : 'Cerrado',
                            key: frets.map(x => (x === null ? 'x' : x)).join('-'),
                            frets,
                            stringSet: sSet,
                            notes,
                            midis: [m0, m1, m2],
                            fingerMap: computeFingering(notes)
                        });
                    });
                });
            });
        });

        candidates.sort((a, b) => a.score - b.score);

        const unique = [];
        const seenKeys = new Set();
        const seenZones = new Set();

        for (const c of candidates) {
            const zoneKey = `${c.stringSet.join(',')}-${Math.floor(c.minFret / 4)}`;
            if (!seenKeys.has(c.key) && (zone || !seenZones.has(zoneKey))) {
                unique.push(c);
                seenKeys.add(c.key);
                seenZones.add(zoneKey);
                if (unique.length >= 6) break;
            }
        }

        if (unique.length < 4) {
            for (const c of candidates) {
                if (!seenKeys.has(c.key)) {
                    unique.push(c);
                    seenKeys.add(c.key);
                    if (unique.length >= 4) break;
                }
            }
        }

        if (!zone) {
            unique.sort((a, b) => a.minFret - b.minFret || a.avgFret - b.avgFret);
        }

        if (unique.length === 0) {
            const fallbackMidis = GMC.theory.getChordMidiNotes(orderedNotes, voicing);
            unique.push({
                score: 999,
                avgFret: 0,
                minFret: 0,
                maxFret: 0,
                key: 'fallback',
                frets: [null, null, null, null, null, null],
                stringSet: [],
                notes: orderedNotes.map((n, i) => ({
                    string: -1,
                    fret: -1,
                    midi: fallbackMidis[i],
                    note: n
                })),
                midis: fallbackMidis,
                fingerMap: {}
            });
        }

        return unique;
    };

    const svgEl = (tag, attrs = {}) => {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
        return el;
    };

    /**
     * Renders a high-clarity interactive SVG chord box for Guitar or Requinto,
     * with uppercase string labels and optional left-hand fingering (digitación).
     */
    const createChordDiagramSVG = (voicingObj, options = {}) => {
        const {
            groupClass = 'group1',
            getLabel = (note) => note,
            onNoteClick = null,
            showFingering = false,
            tuning = null
        } = options;

        const activeTuning = getTuning(tuning);
        const stringNames = activeTuning.stringNames.map(s => s.toUpperCase());
        const fingerMap = voicingObj.fingerMap || computeFingering(voicingObj.notes || []);

        const svgHeight = showFingering ? 204 : 186;
        const svg = svgEl('svg', {
            viewBox: `0 0 184 ${svgHeight}`,
            class: 'chord-diagram-svg',
            role: 'img',
            'aria-label': `Diagrama de acorde en ${activeTuning.shortName}`
        });

        const frets = voicingObj.frets || [null, null, null, null, null, null];
        const frettedNums = frets.filter(f => f !== null && f > 0);
        const minFret = frettedNums.length ? Math.min(...frettedNums) : 1;
        const maxFret = frettedNums.length ? Math.max(...frettedNums) : 1;

        const numFretsToShow = 5;
        let baseFret = 1;
        if (maxFret > numFretsToShow) {
            baseFret = minFret;
        }

        const startX = 38;
        const stringSpacing = 24;
        const startY = 34;
        const fretSpacing = 25;
        const gridWidth = stringSpacing * 5;
        const gridHeight = fretSpacing * numFretsToShow;

        // Fretboard wood surface
        svg.appendChild(svgEl('rect', {
            x: startX,
            y: startY,
            width: gridWidth,
            height: gridHeight,
            rx: 4,
            class: 'diagram-board'
        }));

        // Nut or fret number indicator
        if (baseFret === 1) {
            svg.appendChild(svgEl('rect', {
                x: startX - 1,
                y: startY - 4,
                width: gridWidth + 2,
                height: 5,
                rx: 1.5,
                class: 'diagram-nut'
            }));
        } else {
            const fretLabel = svgEl('text', {
                x: startX - 9,
                y: startY + fretSpacing * 0.65,
                'text-anchor': 'end',
                class: 'diagram-fret-label',
                'font-size': '13',
                'font-weight': '800',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            fretLabel.textContent = `${baseFret}fr`;
            svg.appendChild(fretLabel);
        }

        // Horizontal fret wires
        for (let f = 1; f <= numFretsToShow; f++) {
            const y = startY + f * fretSpacing;
            svg.appendChild(svgEl('line', {
                x1: startX,
                y1: y,
                x2: startX + gridWidth,
                y2: y,
                class: 'diagram-fret-wire',
                'stroke-width': '1.4'
            }));
        }

        // Vertical strings (thick low 6th string to thin high 1st string)
        const stringWidths = [2.6, 2.2, 1.9, 1.5, 1.2, 0.95];
        for (let s = 0; s < 6; s++) {
            const x = startX + s * stringSpacing;
            svg.appendChild(svgEl('line', {
                x1: x,
                y1: startY,
                x2: x,
                y2: startY + gridHeight,
                class: 'diagram-string-line',
                'stroke-width': String(stringWidths[s])
            }));
        }

        const fillColor = groupClass === 'group2' ? '#4338ca' : (groupClass === 'jazz' ? '#0f766e' : '#b45309');
        const strokeColor = groupClass === 'group2' ? '#818cf8' : (groupClass === 'jazz' ? '#2dd4bf' : '#fbbf24');

        const noteByString = {};
        (voicingObj.notes || []).forEach(n => {
            if (n.string >= 0) noteByString[n.string] = n;
        });

        for (let s = 0; s < 6; s++) {
            const x = startX + s * stringSpacing;
            const fretVal = frets[s];

            if (fretVal === null) {
                const xText = svgEl('text', {
                    x,
                    y: startY - 10,
                    'text-anchor': 'middle',
                    class: 'diagram-muted-x',
                    'font-size': '14',
                    'font-weight': '700',
                    'font-family': 'Inter, system-ui, sans-serif'
                });
                xText.textContent = '×';
                svg.appendChild(xText);
            } else if (fretVal === 0) {
                const noteInfo = noteByString[s];
                const g = svgEl('g', { class: 'chord-dot-group', style: 'cursor:pointer' });
                g.appendChild(svgEl('circle', {
                    cx: x,
                    cy: startY - 16,
                    r: 9.5,
                    fill: fillColor,
                    stroke: strokeColor,
                    'stroke-width': '2'
                }));
                const label = svgEl('text', {
                    x,
                    y: startY - 12.5,
                    'text-anchor': 'middle',
                    fill: '#ffffff',
                    'font-size': '9.5',
                    'font-weight': '800',
                    'font-family': 'Inter, system-ui, sans-serif'
                });
                label.textContent = noteInfo ? getLabel(noteInfo.note) : '0';
                g.appendChild(label);
                if (noteInfo && typeof onNoteClick === 'function') {
                    g.addEventListener('click', (e) => {
                        e.stopPropagation();
                        onNoteClick(noteInfo, g);
                    });
                }
                svg.appendChild(g);
            } else {
                const relFret = fretVal - baseFret + 1;
                if (relFret >= 1 && relFret <= numFretsToShow) {
                    const y = startY + (relFret - 0.5) * fretSpacing;
                    const noteInfo = noteByString[s];
                    const finger = fingerMap[`${s}:${fretVal}`];
                    const g = svgEl('g', { class: 'chord-dot-group', style: 'cursor:pointer' });

                    g.appendChild(svgEl('circle', {
                        cx: x,
                        cy: y,
                        r: 10.5,
                        fill: fillColor,
                        stroke: strokeColor,
                        'stroke-width': '2.2'
                    }));
                    const label = svgEl('text', {
                        x,
                        y: y + 3.5,
                        'text-anchor': 'middle',
                        fill: '#ffffff',
                        'font-size': '9.5',
                        'font-weight': '800',
                        'font-family': 'Inter, system-ui, sans-serif'
                    });
                    label.textContent = noteInfo ? getLabel(noteInfo.note) : '';
                    g.appendChild(label);

                    if (showFingering && finger) {
                        g.appendChild(svgEl('circle', {
                            cx: x + 8.5,
                            cy: y - 8.5,
                            r: 5.8,
                            class: 'diagram-finger-badge-bg'
                        }));
                        const fText = svgEl('text', {
                            x: x + 8.5,
                            y: y - 5.8,
                            'text-anchor': 'middle',
                            class: 'diagram-finger-badge-text',
                            'font-size': '7.6',
                            'font-weight': '900',
                            'font-family': 'Inter, system-ui, sans-serif'
                        });
                        fText.textContent = finger;
                        g.appendChild(fText);
                    }

                    if (noteInfo && typeof onNoteClick === 'function') {
                        g.addEventListener('click', (e) => {
                            e.stopPropagation();
                            onNoteClick(noteInfo, g);
                        });
                    }
                    svg.appendChild(g);
                }
            }
        }

        // String names (always uppercase: E A D G B E or A D G C E A)
        for (let s = 0; s < 6; s++) {
            const x = startX + s * stringSpacing;
            const t = svgEl('text', {
                x,
                y: startY + gridHeight + 16,
                'text-anchor': 'middle',
                class: 'diagram-string-name',
                'font-size': '11',
                'font-weight': '700',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            t.textContent = stringNames[s];
            svg.appendChild(t);

            if (showFingering) {
                const fretVal = frets[s];
                const fVal = fretVal !== null ? (fingerMap[`${s}:${fretVal}`] || (fretVal === 0 ? '0' : '')) : '';
                if (fVal) {
                    const ft = svgEl('text', {
                        x,
                        y: startY + gridHeight + 32,
                        'text-anchor': 'middle',
                        class: 'diagram-finger-row',
                        'font-size': '10.5',
                        'font-weight': '800',
                        'font-family': 'Inter, system-ui, sans-serif'
                    });
                    ft.textContent = fVal;
                    svg.appendChild(ft);
                }
            }
        }

        if (showFingering) {
            const fLabel = svgEl('text', {
                x: startX - 9,
                y: startY + gridHeight + 32,
                'text-anchor': 'end',
                class: 'diagram-finger-row-label',
                'font-size': '9.5',
                'font-weight': '700',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            fLabel.textContent = 'Dedo';
            svg.appendChild(fLabel);
        }

        return svg;
    };

    /**
     * Renders a zone diagram showing ONLY the exact notes used in a melodic phrase
     * (supporting multiple notes per string, G1/G2 color coding, order numbers, and fingering).
     */
    const createMelodicZoneDiagramSVG = (melodicItems, options = {}) => {
        const {
            getLabel = (note) => note,
            onNoteClick = null,
            showFingering = false,
            zone = { min: 0, max: 4 },
            tuning = null
        } = options;

        const activeTuning = getTuning(tuning);
        const stringNames = activeTuning.stringNames.map(s => s.toUpperCase());

        const frettedNums = melodicItems.map(n => n.fret).filter(f => typeof f === 'number' && f > 0);
        const minFret = frettedNums.length ? Math.min(...frettedNums) : Math.max(1, zone.min);
        const maxFret = frettedNums.length ? Math.max(...frettedNums) : minFret + 4;
        const baseFret = maxFret > 5 ? minFret : 1;
        const numFretsToShow = Math.max(5, Math.min(6, maxFret - baseFret + 1));

        const startX = 38;
        const stringSpacing = 24;
        const startY = 34;
        const fretSpacing = 25;
        const gridWidth = stringSpacing * 5;
        const gridHeight = fretSpacing * numFretsToShow;
        const svgHeight = startY + gridHeight + 28;

        const svg = svgEl('svg', {
            viewBox: `0 0 184 ${svgHeight}`,
            class: 'chord-diagram-svg melodic-zone-svg',
            role: 'img',
            'aria-label': `Mapa de zona melódica en ${activeTuning.shortName}`
        });

        svg.appendChild(svgEl('rect', {
            x: startX,
            y: startY,
            width: gridWidth,
            height: gridHeight,
            rx: 4,
            class: 'diagram-board'
        }));

        if (baseFret === 1) {
            svg.appendChild(svgEl('rect', {
                x: startX - 1,
                y: startY - 4,
                width: gridWidth + 2,
                height: 5,
                rx: 1.5,
                class: 'diagram-nut'
            }));
        } else {
            const fretLabel = svgEl('text', {
                x: startX - 9,
                y: startY + fretSpacing * 0.65,
                'text-anchor': 'end',
                class: 'diagram-fret-label',
                'font-size': '13',
                'font-weight': '800',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            fretLabel.textContent = `${baseFret}fr`;
            svg.appendChild(fretLabel);
        }

        for (let f = 1; f <= numFretsToShow; f++) {
            const y = startY + f * fretSpacing;
            svg.appendChild(svgEl('line', {
                x1: startX,
                y1: y,
                x2: startX + gridWidth,
                y2: y,
                class: 'diagram-fret-wire',
                'stroke-width': '1.4'
            }));
        }

        const stringWidths = [2.6, 2.2, 1.9, 1.5, 1.2, 0.95];
        for (let s = 0; s < 6; s++) {
            const x = startX + s * stringSpacing;
            svg.appendChild(svgEl('line', {
                x1: x,
                y1: startY,
                x2: x,
                y2: startY + gridHeight,
                class: 'diagram-string-line',
                'stroke-width': String(stringWidths[s])
            }));
        }

        // Deduplicate positions while keeping the first occurrence's group & label
        const uniquePositions = new Map();
        melodicItems.forEach((item, idx) => {
            const key = `${item.string}:${item.fret}`;
            if (!uniquePositions.has(key)) {
                uniquePositions.set(key, { ...item, order: idx + 1 });
            }
        });

        uniquePositions.forEach(item => {
            const x = startX + item.string * stringSpacing;
            const isG2 = item.group === 'group2';
            const fillColor = isG2 ? '#4338ca' : '#b45309';
            const strokeColor = isG2 ? '#818cf8' : '#fbbf24';
            const finger = item.fret === 0
                ? '0'
                : String(Math.max(1, Math.min(4, item.fret - minFret + 1)));

            const g = svgEl('g', { class: 'chord-dot-group', style: 'cursor:pointer' });

            if (item.fret === 0) {
                g.appendChild(svgEl('circle', {
                    cx: x,
                    cy: startY - 16,
                    r: 9.5,
                    fill: fillColor,
                    stroke: strokeColor,
                    'stroke-width': '2'
                }));
                const label = svgEl('text', {
                    x,
                    y: startY - 12.5,
                    'text-anchor': 'middle',
                    fill: '#ffffff',
                    'font-size': '9.2',
                    'font-weight': '800',
                    'font-family': 'Inter, system-ui, sans-serif'
                });
                label.textContent = showFingering ? '0' : getLabel(item.note);
                g.appendChild(label);
            } else {
                const relFret = item.fret - baseFret + 1;
                if (relFret < 1 || relFret > numFretsToShow) return;
                const y = startY + (relFret - 0.5) * fretSpacing;
                g.appendChild(svgEl('circle', {
                    cx: x,
                    cy: y,
                    r: 10.5,
                    fill: fillColor,
                    stroke: strokeColor,
                    'stroke-width': '2.2'
                }));
                const label = svgEl('text', {
                    x,
                    y: y + 3.5,
                    'text-anchor': 'middle',
                    fill: '#ffffff',
                    'font-size': '9.2',
                    'font-weight': '800',
                    'font-family': 'Inter, system-ui, sans-serif'
                });
                label.textContent = getLabel(item.note);
                g.appendChild(label);

                if (showFingering) {
                    g.appendChild(svgEl('circle', {
                        cx: x + 8.5,
                        cy: y - 8.5,
                        r: 5.5,
                        class: 'diagram-finger-badge-bg'
                    }));
                    const fText = svgEl('text', {
                        x: x + 8.5,
                        y: y - 5.9,
                        'text-anchor': 'middle',
                        class: 'diagram-finger-badge-text',
                        'font-size': '7.4',
                        'font-weight': '900',
                        'font-family': 'Inter, system-ui, sans-serif'
                    });
                    fText.textContent = finger;
                    g.appendChild(fText);
                }
            }

            if (typeof onNoteClick === 'function') {
                g.addEventListener('click', (e) => {
                    e.stopPropagation();
                    onNoteClick(item, g);
                });
            }
            svg.appendChild(g);
        });

        for (let s = 0; s < 6; s++) {
            const x = startX + s * stringSpacing;
            const t = svgEl('text', {
                x,
                y: startY + gridHeight + 17,
                'text-anchor': 'middle',
                class: 'diagram-string-name',
                'font-size': '11',
                'font-weight': '700',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            t.textContent = stringNames[s];
            svg.appendChild(t);
        }

        return svg;
    };

    GMC.chordDiagram = {
        computeFingering,
        findGuitarVoicings,
        createChordDiagramSVG,
        createMelodicZoneDiagramSVG
    };
})(window);
