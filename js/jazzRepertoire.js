(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const INVERSION_LABELS = ['Fundamental', '1ra inv.', '2da inv.'];
    const VOICE_NAMES = ['Grave', 'Media', 'Aguda'];

    const formatIntervalStep = (diff) => {
        if (diff === 0) return 'Común (0)';
        const abs = Math.abs(diff);
        const sign = diff > 0 ? '+' : '−';
        if (abs === 1) return `${sign}½T`;
        if (abs === 2) return `${sign}1T`;
        return `${sign}${abs}st`;
    };

    const voiceLeadingCost = (fromVoicing, toVoicing) => {
        const a = fromVoicing.midis || [];
        const b = toVoicing.midis || [];
        if (a.length !== 3 || b.length !== 3) return 999;

        let cost = 0;
        for (let i = 0; i < 3; i++) {
            const d = Math.abs(b[i] - a[i]);
            if (d === 0) cost += 0.45;
            else if (d === 1) cost += 1.0;      // Semitono (ideal)
            else if (d === 2) cost += 1.55;     // Tono (ideal)
            else if (d === 3) cost += 9.5;      // Penalizar saltos > 1 tono
            else cost += 15 + d * 4.2;
        }

        const fretDelta = Math.abs((toVoicing.avgFret || 0) - (fromVoicing.avgFret || 0));
        cost += fretDelta * 0.35;
        return cost;
    };

    const analyzeVoiceLeading = (fromVoicing, toVoicing, getFromSpelling, getToSpelling) => {
        const a = fromVoicing.notes || [];
        const b = toVoicing.notes || [];
        const voices = [];
        let maxDiff = 0;

        for (let i = 0; i < Math.min(a.length, b.length, 3); i++) {
            const diff = b[i].midi - a[i].midi;
            const abs = Math.abs(diff);
            if (abs > maxDiff) maxDiff = abs;
            voices.push({
                voiceName: VOICE_NAMES[i] || `V${i + 1}`,
                fromNote: getFromSpelling(a[i].note),
                toNote: getToSpelling(b[i].note),
                diff,
                label: formatIntervalStep(diff),
                isStepwise: abs <= 2,
                isCommon: abs === 0
            });
        }

        return {
            voices,
            maxDiff,
            allStepwise: maxDiff <= 2
        };
    };

    const createController = (deps) => {
        const {
            getVoicing,
            getShowFingering,
            getLabelDisplayMode,
            getVisualDisplayMode,
            getPlayStyle,
            getArpPattern,
            getBpm,
            setBpmExternal,
            onOpenInExplorer
        } = deps;

        const {
            SCALE_TYPES,
            SHARP_NOTES,
            NOTES_CHROMATIC,
            CLOSED_GMC_PAIRINGS,
            OPEN_GMC_PAIRINGS,
            getActiveTuning
        } = GMC.constants;
        const {
            generateScale,
            getDefaultSpellingsForScale,
            getIntervalLabel,
            findCanonicalNote,
            getPitchClass,
            applyInversion
        } = GMC.theory;
        const {
            playBassNote,
            playMetronomeClick,
            playAndHighlightMidi,
            playChord,
            playArpeggio,
            resolveArpPermutation,
            triggerMidiNote,
            stopAllSequences
        } = GMC.audio;
        const { findGuitarVoicings, createChordDiagramSVG } = GMC.chordDiagram;
        const { createStaffSVG, highlightStaffNote } = GMC.notation;
        const { createFretboard, updateFretboard, highlightSoundedNote } = GMC.fretboard;

        const STYLES = (GMC.jazzData && GMC.jazzData.JAZZ_STYLES) || [];

        // DOM Elements
        const styleSelect = document.getElementById('jazzStyleSelect');
        const tuneSelect = document.getElementById('jazzTuneSelect');
        const keySelect = document.getElementById('jazzKeySelect');
        const comboSelect = document.getElementById('jazzComboSelect');
        const zoneSelect = document.getElementById('jazzZoneSelect');
        const octaveSelect = document.getElementById('jazzOctaveSelect');
        const fretboardModeSelect = document.getElementById('jazzFretboardModeSelect');
        const playBtn = document.getElementById('jazzPlayBtn');
        const stopBtn = document.getElementById('jazzStopBtn');
        const loopBtn = document.getElementById('jazzLoopBtn');
        const metroBtn = document.getElementById('jazzMetroBtn');
        const muteTriadsBtn = document.getElementById('jazzMuteTriadsBtn');
        const openExplorerBtn = document.getElementById('jazzOpenExplorerBtn');

        const tuneMetaEl = document.getElementById('jazzTuneMeta');
        const chartGridEl = document.getElementById('jazzChartGrid');
        const beatDotsEl = document.getElementById('jazzBeatIndicator');
        const activeChordTitleEl = document.getElementById('jazzActiveChordTitle');
        const activeScaleBadgeEl = document.getElementById('jazzActiveScaleBadge');
        const activeComboBadgeEl = document.getElementById('jazzActiveComboBadge');
        const stickyChordEl = document.getElementById('jazzStickyChord');
        const stickyComboEl = document.getElementById('jazzStickyCombo');
        const stickyPlayModeEl = document.getElementById('jazzStickyPlayMode');
        const activeTipEl = document.getElementById('jazzActiveTip');
        const voiceLeadingBoxEl = document.getElementById('jazzVoiceLeadingBox');
        const livePairContainerEl = document.getElementById('jazzLivePairContainer');
        const fretboardContainerId = 'jazz-fretboard-container';

        if (!styleSelect || !tuneSelect || !chartGridEl || STYLES.length === 0) return null;

        const TRANSPOSE_KEYS = [
            { pc: 0, label: 'Do (C)', preferFlats: false },
            { pc: 1, label: 'Re♭ (D♭)', preferFlats: true },
            { pc: 2, label: 'Re (D)', preferFlats: false },
            { pc: 3, label: 'Mi♭ (E♭)', preferFlats: true },
            { pc: 4, label: 'Mi (E)', preferFlats: false },
            { pc: 5, label: 'Fa (F)', preferFlats: true },
            { pc: 6, label: 'Fa# / Sol♭ (F#)', preferFlats: false },
            { pc: 7, label: 'Sol (G)', preferFlats: false },
            { pc: 8, label: 'La♭ (A♭)', preferFlats: true },
            { pc: 9, label: 'La (A)', preferFlats: false },
            { pc: 10, label: 'Si♭ (B♭)', preferFlats: true },
            { pc: 11, label: 'Si (B)', preferFlats: false }
        ];

        const SPANISH_KEY_PREFIXES = [
            ['Do#', 1], ['Re♭', 1], ['Reb', 1], ['Re#', 3], ['Mi♭', 3], ['Mib', 3],
            ['Fa#', 6], ['Sol♭', 6], ['Solb', 6], ['Sol#', 8], ['La♭', 8], ['Lab', 8],
            ['La#', 10], ['Si♭', 10], ['Sib', 10],
            ['Do', 0], ['Re', 2], ['Mi', 4], ['Fa', 5], ['Sol', 7], ['La', 9], ['Si', 11]
        ];

        let currentStyle = STYLES[0];
        let currentTune = currentStyle.tunes[0];
        let currentKeySelection = 'original'; // 'original' | '0'..'11'
        let currentComboMode = '0';      // '0'..'9' exclusive, or 'mix'
        let currentOctaveShift = 0;      // -1 | 0 | 1
        let currentFretboardMode = 'sounding'; // 'sounding' | 'pair' | 'all'
        let solvedChain = [];
        let activeBarIdx = 0;
        let renderedPairStartIdx = -1;
        let activeCardNum = 1;           // 1 (G1) or 2 (G2) within activeBarIdx
        let currentBeat = 0;
        let isPlaying = false;
        let isLooping = true;
        let metronomeOn = true;
        let muteTriads = false;
        let beatTimer = null;
        let previewTimers = [];
        let arpStepCounter = 0;
        let lastMelodicMidi = null;
        let lastExecStyle = null;
        let execStyleStreak = 0;

        const chooseCombinedStyle = () => {
            // Musical Markov-like randomness: organic phrasing without monotonous repeats
            let useArp;
            if (execStyleStreak >= 2) {
                useArp = lastExecStyle !== 'arpeggio';
            } else if (lastExecStyle === null) {
                useArp = Math.random() < 0.55;
            } else {
                const arpProb = lastExecStyle === 'plaque' ? 0.68 : 0.48;
                useArp = Math.random() < arpProb;
            }
            const chosen = useArp ? 'arpeggio' : 'plaque';
            execStyleStreak = chosen === lastExecStyle ? execStyleStreak + 1 : 1;
            lastExecStyle = chosen;
            return useArp;
        };

        const updateStickyPlayModeBadge = (customText = null) => {
            if (!stickyPlayModeEl) return;
            const muteTag = muteTriads ? ' · Solo Bajo' : '';
            if (customText) {
                stickyPlayModeEl.textContent = `${customText}${muteTag}`;
                return;
            }
            const style = typeof getPlayStyle === 'function' ? getPlayStyle() : 'plaque';
            const pat = typeof getArpPattern === 'function' ? getArpPattern() : '123';
            if (style === 'plaque') {
                stickyPlayModeEl.textContent = `♫ Plaqué (Simultáneo)${muteTag}`;
            } else if (style === 'arpeggio') {
                const info = pat === 'mix'
                    ? 'Combinado (6 órdenes)'
                    : `${resolveArpPermutation(pat, 0).label} (${resolveArpPermutation(pat, 0).desc})`;
                stickyPlayModeEl.textContent = `♪ Arp ${info}${muteTag}`;
            } else {
                const info = pat === 'mix' ? 'Combinado' : resolveArpPermutation(pat, 0).label;
                stickyPlayModeEl.textContent = `♫+♪ Mix (${info})${muteTag}`;
            }
        };

        const getActiveCardEl = (barIdx = activeBarIdx, groupNum = activeCardNum) => (
            livePairContainerEl.querySelector(`.jazz-pair-card[data-bar-idx="${barIdx}"][data-group-num="${groupNum}"]`)
            || livePairContainerEl.querySelector(`.jazz-pair-card[data-group-num="${groupNum}"]`)
            || livePairContainerEl
        );

        const soundTriadByMode = (notes, windowMs, groupNum = 1, barIdx = activeBarIdx) => {
            // Always cancel any pending previous arpeggio timers so zero stray notes overlap!
            stopAllSequences();

            const style = typeof getPlayStyle === 'function' ? getPlayStyle() : 'plaque';
            const pat = typeof getArpPattern === 'function' ? getArpPattern() : '123';
            const useArp = style === 'arpeggio' || (style === 'combined' && chooseCombinedStyle());
            const cardEl = getActiveCardEl(barIdx, groupNum);
            const descBadge = cardEl ? cardEl.querySelector('.jazz-arp-desc-badge') : null;

            if (useArp) {
                // In Combined mode, link melodically by closest note using all 6 permutations when 'mix' is selected
                const perm = playArpeggio(notes, [], {
                    pattern: pat,
                    stepIdx: arpStepCounter++,
                    lastMidi: lastMelodicMidi,
                    stepMs: Math.max(95, windowMs / 3.15),
                    stopPrevious: true,
                    silent: muteTriads,
                    onEachNote: (info) => {
                        highlightSoundedNote(fretboardContainerId, {
                            midi: info.midi,
                            string: info.string,
                            fret: info.fret,
                            durationMs: info.durationMs
                        });
                        highlightStaffNote(info.midi, info.durationMs, cardEl, info.stepNum);
                    }
                });
                if (perm) {
                    if (typeof perm.endMidi === 'number') {
                        lastMelodicMidi = perm.endMidi;
                    }
                    const linkTag = pat === 'mix' ? ' · Enlace melódico' : '';
                    const descText = `♪ Arpegio ${perm.label} · ${perm.desc}${linkTag}`;
                    if (descBadge) descBadge.textContent = descText;
                    updateStickyPlayModeBadge(`♪ Arp ${perm.label}: ${perm.desc}`);
                }
            } else {
                if (descBadge) descBadge.textContent = '♫ Plaqué · Acorde simultáneo';
                updateStickyPlayModeBadge('♫ Plaqué (Simultáneo)');
                notes.forEach((n, i) => {
                    if (!muteTriads) {
                        triggerMidiNote(n.midi, Math.max(0.55, (windowMs / 1000) * 0.9), i * 0.022);
                    }
                    highlightSoundedNote(fretboardContainerId, { ...n, durationMs: windowMs * 0.88 });
                    highlightStaffNote(n.midi, windowMs * 0.88, cardEl, null);
                });
                // Track top melody note of the plaqué chord so the next arpeggio links from it!
                if (notes && notes.length > 0) {
                    lastMelodicMidi = notes[notes.length - 1].midi;
                }
            }
        };

        const clearPreviewTimers = () => {
            previewTimers.forEach(t => clearTimeout(t));
            previewTimers = [];
        };

        const parseZone = (zoneStr) => {
            if (!zoneStr || zoneStr === 'all') return null;
            const parts = zoneStr.split('-').map(Number);
            return parts.length === 2 ? { min: parts[0], max: parts[1] } : null;
        };

        const getInversionNotes = (compressed, indices, invIdx, singleVoicing) => {
            if (singleVoicing === 'open') {
                if (invIdx === 0) return indices.map(i => compressed[i]);
                if (invIdx === 1) return applyInversion(indices, '2', 'open').map(i => compressed[i]);
                return applyInversion(indices, '1', 'open').map(i => compressed[i]);
            }
            return applyInversion(indices, String(invIdx), 'closed').map(i => compressed[i]);
        };

        const collectGroupCandidates = (compressed, pairingIdx, groupKey, voicingMode, zoneRange, octaveShift) => {
            const modesToRun = voicingMode === 'mixed' ? ['closed', 'open'] : [voicingMode];
            const cands = [];
            const seenKeys = new Set();

            modesToRun.forEach(vMode => {
                const pairing = (vMode === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS)[pairingIdx];
                const indices = groupKey === 'group1' ? pairing.group1 : pairing.group2;

                [0, 1, 2].forEach(invIdx => {
                    const orderedNotes = getInversionNotes(compressed, indices, invIdx, vMode);
                    const voicings = findGuitarVoicings(orderedNotes, vMode, {
                        zone: zoneRange,
                        octaveShift
                    });
                    voicings.slice(0, 4).forEach(v => {
                        if (v && v.midis && v.midis.length === 3 && !seenKeys.has(v.key)) {
                            seenKeys.add(v.key);
                            cands.push({
                                invIdx,
                                inversionLabel: INVERSION_LABELS[invIdx],
                                voicingType: vMode === 'open' ? 'Abierto' : 'Cerrado',
                                orderedNotes,
                                voicing: v
                            });
                        }
                    });
                });
            });

            return cands;
        };

        const extractTuneBasePc = (tune) => {
            if (tune && tune.keyLabel) {
                for (const [prefix, pc] of SPANISH_KEY_PREFIXES) {
                    if (tune.keyLabel.startsWith(prefix)) return pc;
                }
            }
            if (tune && tune.bars && tune.bars[0]) {
                return getPitchClass(tune.bars[0].root);
            }
            return 0;
        };

        const getTranspositionInfo = () => {
            const basePc = extractTuneBasePc(currentTune);
            if (currentKeySelection === 'original') {
                return { shift: 0, preferFlats: null, label: currentTune.keyLabel };
            }
            const targetPc = parseInt(currentKeySelection, 10);
            if (Number.isNaN(targetPc)) {
                return { shift: 0, preferFlats: null, label: currentTune.keyLabel };
            }
            let shift = (targetPc - basePc + 12) % 12;
            if (shift > 6) shift -= 12; // Normalize to -5..+6 semitones
            const keyMeta = TRANSPOSE_KEYS.find(k => k.pc === targetPc) || TRANSPOSE_KEYS[0];
            const shiftTag = shift === 0 ? '' : ` (${shift > 0 ? '+' : ''}${shift} st)`;
            return {
                shift,
                preferFlats: keyMeta.preferFlats,
                label: `${keyMeta.label}${shiftTag}`
            };
        };

        const transposeBar = (bar, shift, preferFlats) => {
            if (!shift) return bar;
            const oldPc = getPitchClass(bar.root);
            const newPc = (oldPc + shift + 12) % 12;
            const newRootCanonical = SHARP_NOTES[newPc];
            const noteInfo = NOTES_CHROMATIC[newPc];
            // Avoid awkward enharmonic chord symbols like G#7#11 or D#7; prefer flats for bII/bVI/bVII dominants
            const useFlatForChord = preferFlats || [1, 3, 8, 10].includes(newPc);
            const newRootDisplay = useFlatForChord ? noteInfo.flat : noteInfo.sharp;
            const newSymbol = bar.symbol.replace(/^[A-G][#b♭]?/, newRootDisplay);

            let newBass = bar.bassMidi + shift;
            while (newBass < 40) newBass += 12;
            while (newBass > 51) newBass -= 12;

            const newCompMidis = (bar.compMidis || []).map(m => {
                let nm = m + shift;
                while (nm < 52) nm += 12;
                while (nm > 71) nm -= 12;
                return nm;
            }).sort((a, b) => a - b);

            return {
                ...bar,
                root: newRootCanonical,
                symbol: newSymbol,
                bassMidi: newBass,
                compMidis: newCompMidis
            };
        };

        const populateKeySelector = () => {
            if (!keySelect) return;
            keySelect.innerHTML = '';
            const origOpt = document.createElement('option');
            origOpt.value = 'original';
            origOpt.textContent = `Original (${currentTune.keyLabel})`;
            keySelect.appendChild(origOpt);

            TRANSPOSE_KEYS.forEach(k => {
                const opt = document.createElement('option');
                opt.value = String(k.pc);
                opt.textContent = k.label;
                keySelect.appendChild(opt);
            });
            keySelect.value = currentKeySelection;
        };

        const solveVoiceLeadingChain = () => {
            const voicingMode = getVoicing();
            const zoneRange = parseZone(zoneSelect.value);
            const octaveShift = currentOctaveShift;
            const isMix = currentComboMode === 'mix';
            const exclusiveIdx = isMix ? 0 : Math.max(0, Math.min(9, parseInt(currentComboMode, 10) || 0));
            const candidateIndices = isMix ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [exclusiveIdx];
            const { shift, preferFlats } = getTranspositionInfo();
            const activeBars = currentTune.bars.map(b => transposeBar(b, shift, preferFlats));

            const chain = [];

            activeBars.forEach((bar, barIdx) => {
                const fullScale = generateScale(bar.root, bar.scaleType);
                const compressed = fullScale.slice(1);
                const { spellings } = getDefaultSpellingsForScale(bar.root, bar.scaleType);
                const getSpelling = (n) => spellings[findCanonicalNote(n)] || n;

                let bestEntry = null;
                let bestScore = Infinity;
                const prevBar = barIdx > 0 ? chain[barIdx - 1] : null;

                candidateIndices.forEach(pIdx => {
                    const pairing = CLOSED_GMC_PAIRINGS[pIdx];
                    const g1Cands = collectGroupCandidates(compressed, pIdx, 'group1', voicingMode, zoneRange, octaveShift);
                    const g2Cands = collectGroupCandidates(compressed, pIdx, 'group2', voicingMode, zoneRange, octaveShift);
                    if (g1Cands.length === 0 || g2Cands.length === 0) return;

                    let chosenG1 = g1Cands[0];
                    let linkFromPrevCost = 0;

                    if (prevBar) {
                        let minLink = Infinity;
                        g1Cands.forEach(c1 => {
                            const cost = voiceLeadingCost(prevBar.g2.voicing, c1.voicing);
                            if (cost < minLink) {
                                minLink = cost;
                                chosenG1 = c1;
                            }
                        });
                        linkFromPrevCost = minLink;
                    } else {
                        let minInit = Infinity;
                        g1Cands.forEach(c1 => {
                            g2Cands.forEach(c2 => {
                                const c = voiceLeadingCost(c1.voicing, c2.voicing) + (c1.voicing.score || 0) * 0.12;
                                if (c < minInit) {
                                    minInit = c;
                                    chosenG1 = c1;
                                }
                            });
                        });
                    }

                    let chosenG2 = g2Cands[0];
                    let internalCost = Infinity;
                    g2Cands.forEach(c2 => {
                        let cost = voiceLeadingCost(chosenG1.voicing, c2.voicing);
                        // In mixed voicing mode, give tiny variety bonus when combining Cerrado + Abierto
                        if (voicingMode === 'mixed' && c2.voicingType !== chosenG1.voicingType) {
                            cost -= 0.35;
                        }
                        if (cost < internalCost) {
                            internalCost = cost;
                            chosenG2 = c2;
                        }
                    });

                    let totalScore = linkFromPrevCost * 1.35 + internalCost;
                    if (isMix && prevBar && pIdx !== prevBar.pairingIdx) {
                        totalScore -= 0.55;
                    }

                    if (totalScore < bestScore) {
                        bestScore = totalScore;
                        bestEntry = {
                            bar,
                            barIdx,
                            fullScale,
                            compressed,
                            getSpelling,
                            pairingIdx: pIdx,
                            pairing,
                            g1: chosenG1,
                            g2: chosenG2
                        };
                    }
                });

                if (bestEntry) {
                    bestEntry.internalVL = analyzeVoiceLeading(
                        bestEntry.g1.voicing,
                        bestEntry.g2.voicing,
                        bestEntry.getSpelling,
                        bestEntry.getSpelling
                    );
                    chain.push(bestEntry);
                }
            });

            chain.forEach((entry, idx) => {
                const nextEntry = chain[(idx + 1) % chain.length];
                entry.nextEntry = nextEntry;
                entry.nextVL = analyzeVoiceLeading(
                    entry.g2.voicing,
                    nextEntry.g1.voicing,
                    entry.getSpelling,
                    nextEntry.getSpelling
                );
            });

            solvedChain = chain;
        };

        const populateSelectors = () => {
            styleSelect.innerHTML = '';
            STYLES.forEach(st => {
                const opt = document.createElement('option');
                opt.value = st.id;
                opt.textContent = `${st.name} (${st.tunes.length})`;
                styleSelect.appendChild(opt);
            });

            comboSelect.innerHTML = '';
            CLOSED_GMC_PAIRINGS.forEach((p, idx) => {
                const opt = document.createElement('option');
                opt.value = String(idx);
                opt.textContent = `Exclusiva #${idx + 1}: ${p.family1} / ${p.family2}`;
                comboSelect.appendChild(opt);
            });
            const mixOpt = document.createElement('option');
            mixOpt.value = 'mix';
            mixOpt.textContent = '✨ Combinada (Todas — Enlace Óptimo ≤ 1T)';
            comboSelect.appendChild(mixOpt);
            comboSelect.value = currentComboMode;
        };

        const populateTunesForStyle = (styleObj) => {
            tuneSelect.innerHTML = '';
            styleObj.tunes.forEach((tune, idx) => {
                const opt = document.createElement('option');
                opt.value = tune.id;
                opt.textContent = `${String(idx + 1).padStart(2, '0')}. ${tune.title}`;
                tuneSelect.appendChild(opt);
            });
        };

        const renderBeatDots = (beatNum = 0) => {
            if (!beatDotsEl) return;
            beatDotsEl.innerHTML = '';
            for (let b = 1; b <= 4; b++) {
                const dot = document.createElement('span');
                const groupTag = b <= 2 ? 'g1-beat' : 'g2-beat';
                dot.className = `beat-dot ${groupTag} ${b === beatNum ? 'is-active' : ''} ${b === 1 ? 'is-downbeat' : ''}`;
                dot.textContent = String(b);
                beatDotsEl.appendChild(dot);
            }
        };

        const renderChart = () => {
            chartGridEl.innerHTML = '';
            solvedChain.forEach((entry, idx) => {
                const bar = entry.bar;
                const card = document.createElement('button');
                card.type = 'button';
                card.className = `jazz-bar-card ${idx === activeBarIdx ? 'is-active' : ''}`;
                card.dataset.barIdx = String(idx);

                const scaleDef = SCALE_TYPES[bar.scaleType] || SCALE_TYPES.id01;
                const vlOk = entry.nextVL && entry.nextVL.allStepwise;
                const vlTag = vlOk ? '≤1T ✓' : `Δ${entry.nextVL ? entry.nextVL.maxDiff : '?'}st`;

                card.innerHTML = `
                    <span class="jazz-bar-num">C.${idx + 1} · #${entry.pairingIdx + 1}</span>
                    <span class="jazz-bar-symbol">${bar.symbol}</span>
                    <span class="jazz-bar-mode">${scaleDef.name}</span>
                    <span class="jazz-bar-vl ${vlOk ? 'is-stepwise' : ''}">${vlTag}</span>
                `;

                card.addEventListener('click', () => {
                    activeBarIdx = idx;
                    activeCardNum = 1;
                    currentBeat = 0;
                    renderActiveBar(true);
                });

                chartGridEl.appendChild(card);
            });
        };

        // Horizontal-only smooth scroll (NEVER bounces the page vertically!)
        const scrollHorizontalOnly = (container, child) => {
            if (!container || !child || container.scrollWidth <= container.clientWidth) return;
            const targetLeft = child.offsetLeft - (container.clientWidth / 2) + (child.offsetWidth / 2);
            container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        };

        const updateChartHighlight = (autoScroll = false) => {
            chartGridEl.querySelectorAll('.jazz-bar-card').forEach((el, idx) => {
                const isAct = idx === activeBarIdx;
                el.classList.toggle('is-active', isAct);
                el.classList.toggle('is-playing-now', isAct && isPlaying);
                if (isAct && autoScroll) {
                    scrollHorizontalOnly(chartGridEl, el);
                }
            });
        };

        const voicingToExactPositions = (voicingObj, groupClass) => {
            const fingerMap = voicingObj.fingerMap || {};
            return (voicingObj.notes || [])
                .filter(n => n.string >= 0 && n.fret >= 0)
                .map(n => ({
                    string: n.string,
                    fret: n.fret,
                    note: n.note,
                    group: groupClass,
                    finger: fingerMap[`${n.string}:${n.fret}`] || (n.fret === 0 ? '0' : null)
                }));
        };

        const syncJazzFretboard = (entry, cardNum = activeCardNum) => {
            if (!entry) return;
            const { bar, fullScale, getSpelling, g1, g2, nextEntry } = entry;
            const showFingering = getShowFingering();
            const labelMode = getLabelDisplayMode();

            const getLabelFor = (targetEntry) => (n) => {
                if (labelMode === 'intervals') {
                    return getIntervalLabel(n, targetEntry.bar.root, targetEntry.bar.scaleType) || targetEntry.getSpelling(n);
                }
                return targetEntry.getSpelling(n);
            };

            if (currentFretboardMode === 'sounding') {
                // Show ONLY the exact 3 frets currently sounding (Card 1, Card 2, or Card 3)!
                let targetVoicing = g1.voicing;
                let groupKey = 'group1';
                let targetEntry = entry;
                if (cardNum === 2) {
                    targetVoicing = g2.voicing;
                    groupKey = 'group2';
                } else if (cardNum === 3 && nextEntry) {
                    targetVoicing = nextEntry.g1.voicing;
                    groupKey = 'group1';
                    targetEntry = nextEntry;
                }
                const exactPositions = voicingToExactPositions(targetVoicing, groupKey);
                updateFretboard(fretboardContainerId, {
                    rootNote: null,
                    scaleNotes: exactPositions.map(p => p.note),
                    getLabel: getLabelFor(targetEntry),
                    zone: 'all',
                    exactPositions,
                    showFingering
                });
            } else if (currentFretboardMode === 'pair') {
                // Show exact frets of G1 + G2 of active bar only
                const exactPositions = [
                    ...voicingToExactPositions(g1.voicing, 'group1'),
                    ...voicingToExactPositions(g2.voicing, 'group2')
                ];
                updateFretboard(fretboardContainerId, {
                    rootNote: null,
                    scaleNotes: exactPositions.map(p => p.note),
                    getLabel: getLabelFor(entry),
                    zone: 'all',
                    exactPositions,
                    showFingering
                });
            } else {
                // 'all': show all scale / GMC options across the fretboard
                updateFretboard(fretboardContainerId, {
                    rootNote: bar.root,
                    scaleNotes: fullScale,
                    getLabel: getLabelFor(entry),
                    group1Notes: g1.orderedNotes,
                    group2Notes: g2.orderedNotes,
                    zone: zoneSelect.value,
                    showFingering
                });
            }
        };

        const highlightActiveCard = (cardNum, autoScroll = false, targetBarIdx = activeBarIdx) => {
            activeCardNum = cardNum;
            livePairContainerEl.querySelectorAll('.jazz-pair-card').forEach(el => {
                const isSounding = Number(el.dataset.barIdx) === targetBarIdx && Number(el.dataset.groupNum) === cardNum;
                el.classList.toggle('is-sounding-group', isSounding);
                const pill = el.querySelector('.sounding-live-pill');
                if (pill) pill.classList.toggle('hidden', !isSounding);
                if (isSounding && autoScroll) {
                    scrollHorizontalOnly(livePairContainerEl, el);
                }
            });
            livePairContainerEl.querySelectorAll('.jazz-bar-block').forEach(blk => {
                blk.classList.toggle('is-active-bar-block', Number(blk.dataset.barIdx) === targetBarIdx);
            });
            const entry = solvedChain[targetBarIdx];
            if (entry) {
                syncJazzFretboard(entry, cardNum);
            }
        };

        const renderVoiceLeadingRow = (title, vlObj) => {
            const wrap = document.createElement('div');
            wrap.className = 'vl-bridge-col';

            const statusCls = vlObj.allStepwise ? 'vl-status-ok' : 'vl-status-jump';
            const statusText = vlObj.allStepwise ? 'Enlace Tono/Semitono ✓' : `Enlace suave (máx ${vlObj.maxDiff}st)`;

            const head = document.createElement('div');
            head.className = 'vl-bridge-head';
            head.innerHTML = `<span>${title}</span><span class="vl-status-pill ${statusCls}">${statusText}</span>`;
            wrap.appendChild(head);

            const voicesList = document.createElement('div');
            voicesList.className = 'vl-voices-list';
            vlObj.voices.forEach(v => {
                const item = document.createElement('div');
                item.className = `vl-voice-pill ${v.isCommon ? 'vl-common' : (v.isStepwise ? 'vl-step' : 'vl-jump')}`;
                item.innerHTML = `
                    <span class="vl-vname">${v.voiceName}:</span>
                    <strong>${v.fromNote} → ${v.toNote}</strong>
                    <span class="vl-vdelta">${v.label}</span>
                `;
                voicesList.appendChild(item);
            });
            wrap.appendChild(voicesList);
            return wrap;
        };

        const playBarPairPreview = (entry) => {
            clearPreviewTimers();
            stopAllSequences();
            const stepMs = Math.max(600, (60 / getBpm()) * 1000 * 1.65);

            // Triad 1: Current G1 (Card 1)
            highlightActiveCard(1, true);
            playBassNote(entry.bar.bassMidi, stepMs / 1000);
            soundTriadByMode(entry.g1.voicing.notes, stepMs, 1);

            // Triad 2: Current G2 (Card 2)
            const t1 = setTimeout(() => {
                highlightActiveCard(2, true);
                soundTriadByMode(entry.g2.voicing.notes, stepMs, 2);
            }, stepMs);

            previewTimers.push(t1);
        };

        const playVoiceLeadingTransition = (entry) => {
            clearPreviewTimers();
            stopAllSequences();
            const nextEntry = entry.nextEntry;
            const stepMs = Math.max(600, (60 / getBpm()) * 1000 * 1.65);

            // Step 1: Current bar G1
            highlightActiveCard(1, true);
            playBassNote(entry.bar.bassMidi, stepMs / 1000);
            soundTriadByMode(entry.g1.voicing.notes, stepMs, 1);

            // Step 2: Current bar G2
            const t1 = setTimeout(() => {
                highlightActiveCard(2, true);
                soundTriadByMode(entry.g2.voicing.notes, stepMs, 2);
            }, stepMs);

            // Step 3: Advance visibly to the next bar and play its G1!
            const t2 = setTimeout(() => {
                if (nextEntry) {
                    activeBarIdx = nextEntry.barIdx;
                    activeCardNum = 1;
                    renderActiveBar(false);
                    updateChartHighlight(true);
                    highlightActiveCard(1, true);
                    playBassNote(nextEntry.bar.bassMidi, stepMs / 1000);
                    soundTriadByMode(nextEntry.g1.voicing.notes, stepMs, 1);
                }
            }, stepMs * 2);

            previewTimers.push(t1, t2);
        };

        const renderActiveBar = (playPreview = false, forceRebuild = true) => {
            updateChartHighlight(false);
            const entry = solvedChain[activeBarIdx];
            if (!entry) return;

            const { bar, getSpelling, pairingIdx, pairing, internalVL, nextVL, nextEntry } = entry;
            const scaleDef = SCALE_TYPES[bar.scaleType] || SCALE_TYPES.id01;
            const showFingering = getShowFingering();
            const labelMode = getLabelDisplayMode();
            const visualMode = typeof getVisualDisplayMode === 'function' ? getVisualDisplayMode() : 'both';
            const showDiagram = visualMode === 'both' || visualMode === 'diagram';
            const showStaff = visualMode === 'both' || visualMode === 'staff';
            const tuning = getActiveTuning();

            const makeLabelFn = (targetEntry) => (n) => {
                if (labelMode === 'intervals') {
                    return getIntervalLabel(n, targetEntry.bar.root, targetEntry.bar.scaleType) || targetEntry.getSpelling(n);
                }
                return targetEntry.getSpelling(n);
            };

            const modeTag = currentComboMode === 'mix' ? 'Combinada' : 'Exclusiva';
            const comboText = `GMC #${pairingIdx + 1} (${modeTag}): ${pairing.family1} / ${pairing.family2}`;

            const pairStartIdx = Math.floor(activeBarIdx / 2) * 2;
            const barA = solvedChain[pairStartIdx];
            const barB = solvedChain[pairStartIdx + 1] || null;

            activeChordTitleEl.textContent = barB
                ? `Compases ${barA.barIdx + 1}–${barB.barIdx + 1}: ${barA.bar.symbol}  |  ${barB.bar.symbol}`
                : `Compás ${barA.barIdx + 1}: ${barA.bar.symbol}`;
            activeScaleBadgeEl.textContent = `Activo (C.${activeBarIdx + 1}): ${getSpelling(bar.root)} ${scaleDef.name}`;
            if (activeComboBadgeEl) {
                activeComboBadgeEl.textContent = comboText;
            }
            if (stickyChordEl) {
                stickyChordEl.textContent = `C.${activeBarIdx + 1}: ${bar.symbol}`;
            }
            if (stickyComboEl) {
                stickyComboEl.textContent = `#${pairingIdx + 1} ${pairing.family1}/${pairing.family2}`;
            }
            activeTipEl.textContent = bar.tip;

            if (voiceLeadingBoxEl) {
                voiceLeadingBoxEl.innerHTML = '';
                const vlGrid = document.createElement('div');
                vlGrid.className = 'vl-bridge-grid';
                vlGrid.appendChild(renderVoiceLeadingRow(`Enlace interno: ${bar.symbol} G1 → G2`, internalVL));
                vlGrid.appendChild(renderVoiceLeadingRow(`Enlace al compás ${nextEntry.barIdx + 1}: ${bar.symbol} G2 → ${nextEntry.bar.symbol} G1`, nextVL));
                voiceLeadingBoxEl.appendChild(vlGrid);

                const auditionBtn = document.createElement('button');
                auditionBtn.type = 'button';
                auditionBtn.className = 'btn btn-secondary btn-sm vl-audition-btn';
                auditionBtn.textContent = `♫ Escuchar enlace hacia ${nextEntry.bar.symbol} (Compás ${nextEntry.barIdx + 1})`;
                auditionBtn.addEventListener('click', () => playVoiceLeadingTransition(entry));
                voiceLeadingBoxEl.appendChild(auditionBtn);
            }

            // Only rebuild the 2-bar DOM when moving to a new 2-bar page or when forced!
            if (forceRebuild || renderedPairStartIdx !== pairStartIdx) {
                renderedPairStartIdx = pairStartIdx;
                livePairContainerEl.innerHTML = '';

                const buildTriadCard = ({ cardNum, title, subtitle, groupKey, solvedGroup, targetEntry }) => {
                    const visualSizeCls = visualMode === 'none'
                        ? 'visual-none'
                        : (showDiagram && showStaff ? '' : 'visual-single');
                    const isSounding = targetEntry.barIdx === activeBarIdx && activeCardNum === cardNum;
                    const box = document.createElement('div');
                    box.className = `jazz-pair-card ${visualSizeCls} ${isSounding ? 'is-sounding-group' : ''}`;
                    box.dataset.groupNum = String(cardNum);
                    box.dataset.barIdx = String(targetEntry.barIdx);

                    const header = document.createElement('div');
                    header.className = 'jazz-pair-header';
                    const notesStr = solvedGroup.orderedNotes.map(targetEntry.getSpelling).join(' – ');
                    const dotCls = groupKey === 'group1' ? 'g1' : 'g2';
                    header.innerHTML = `
                        <span class="jazz-pair-title">
                            <span class="group-dot ${dotCls}"></span>
                            ${title}
                            <span class="sounding-live-pill ${isSounding ? '' : 'hidden'}">▶ SONANDO</span>
                        </span>
                    `;

                    const playPairBtn = document.createElement('button');
                    playPairBtn.type = 'button';
                    playPairBtn.className = 'btn btn-play btn-sm';
                    playPairBtn.textContent = '♫';
                    playPairBtn.title = 'Probar esta tríada';
                    playPairBtn.addEventListener('click', () => {
                        clearPreviewTimers();
                        stopAllSequences();
                        activeBarIdx = targetEntry.barIdx;
                        highlightActiveCard(cardNum, true, targetEntry.barIdx);
                        playBassNote(targetEntry.bar.bassMidi, 0.9);
                        soundTriadByMode(solvedGroup.voicing.notes, 900, cardNum, targetEntry.barIdx);
                    });
                    header.appendChild(playPairBtn);
                    box.appendChild(header);

                    const comboChip = document.createElement('span');
                    comboChip.className = 'jazz-combo-chip';
                    comboChip.textContent = `GMC #${targetEntry.pairingIdx + 1}: ${targetEntry.pairing.family1} / ${targetEntry.pairing.family2}`;
                    box.appendChild(comboChip);

                    const subEl = document.createElement('div');
                    subEl.className = 'jazz-pair-sub';
                    subEl.textContent = `${solvedGroup.inversionLabel} · ${solvedGroup.voicingType} (${notesStr})`;
                    box.appendChild(subEl);

                    const arpDescEl = document.createElement('div');
                    arpDescEl.className = 'jazz-arp-desc-badge';
                    const curStyle = typeof getPlayStyle === 'function' ? getPlayStyle() : 'plaque';
                    const curPat = typeof getArpPattern === 'function' ? getArpPattern() : '123';
                    if (curStyle === 'arpeggio') {
                        const pInfo = curPat === 'mix'
                            ? { label: 'Enlace melódico', desc: 'Nota más cercana' }
                            : resolveArpPermutation(curPat, 0);
                        arpDescEl.textContent = `♪ Arp ${pInfo.label} · ${pInfo.desc}`;
                    } else if (curStyle === 'combined') {
                        arpDescEl.textContent = '♫+♪ Combinado musical';
                    } else {
                        arpDescEl.textContent = '♫ Plaqué · Simultáneo';
                    }
                    box.appendChild(arpDescEl);

                    if (showDiagram || showStaff) {
                        const visuals = document.createElement('div');
                        visuals.className = `jazz-pair-visuals ${showDiagram && showStaff ? '' : 'single-visual'}`;

                        if (showDiagram) {
                            visuals.appendChild(createChordDiagramSVG(solvedGroup.voicing, {
                                groupClass: groupKey,
                                getLabel: makeLabelFn(targetEntry),
                                showFingering,
                                onNoteClick: (noteInfo, el) => {
                                    activeBarIdx = targetEntry.barIdx;
                                    highlightActiveCard(cardNum, false, targetEntry.barIdx);
                                    playAndHighlightMidi(noteInfo.midi, el, 1.0, noteInfo);
                                    highlightSoundedNote(fretboardContainerId, { ...noteInfo, durationMs: 850 });
                                }
                            }));
                        }

                        if (showStaff) {
                            visuals.appendChild(createStaffSVG(solvedGroup.voicing.notes, {
                                groupClass: groupKey,
                                getNoteSpelling: targetEntry.getSpelling,
                                onNoteClick: (noteInfo, el) => {
                                    activeBarIdx = targetEntry.barIdx;
                                    highlightActiveCard(cardNum, false, targetEntry.barIdx);
                                    playAndHighlightMidi(noteInfo.midi, el, 1.0, noteInfo);
                                    highlightSoundedNote(fretboardContainerId, { ...noteInfo, durationMs: 850 });
                                }
                            }));
                        }

                        box.appendChild(visuals);
                    }

                    const footer = document.createElement('div');
                    footer.className = 'jazz-pair-footer';
                    footer.textContent = `${tuning.shortName} · Traste ${Math.max(1, solvedGroup.voicing.minFret || 1)} · ${subtitle}`;
                    box.appendChild(footer);

                    return box;
                };

                // Render 2 full consecutive bars side-by-side!
                [barA, barB].filter(Boolean).forEach(barEntry => {
                    const block = document.createElement('div');
                    block.className = `jazz-bar-block ${barEntry.barIdx === activeBarIdx ? 'is-active-bar-block' : ''}`;
                    block.dataset.barIdx = String(barEntry.barIdx);

                    const bScale = SCALE_TYPES[barEntry.bar.scaleType] || SCALE_TYPES.id01;
                    const blockHeader = document.createElement('div');
                    blockHeader.className = 'jazz-bar-block-header';
                    blockHeader.innerHTML = `
                        <span class="jazz-bar-block-title">Compás ${barEntry.barIdx + 1}: <strong>${barEntry.bar.symbol}</strong></span>
                        <span class="jazz-bar-block-mode">${barEntry.getSpelling(barEntry.bar.root)} ${bScale.name}</span>
                    `;
                    block.appendChild(blockHeader);

                    const cardsRow = document.createElement('div');
                    cardsRow.className = 'jazz-bar-cards-row';
                    cardsRow.appendChild(buildTriadCard({
                        cardNum: 1,
                        title: `G1 (${barEntry.pairing.family1})`,
                        subtitle: 'Pulsos 1–2',
                        groupKey: 'group1',
                        solvedGroup: barEntry.g1,
                        targetEntry: barEntry
                    }));
                    cardsRow.appendChild(buildTriadCard({
                        cardNum: 2,
                        title: `G2 (${barEntry.pairing.family2})`,
                        subtitle: 'Pulsos 3–4',
                        groupKey: 'group2',
                        solvedGroup: barEntry.g2,
                        targetEntry: barEntry
                    }));
                    block.appendChild(cardsRow);
                    livePairContainerEl.appendChild(block);
                });
            }

            highlightActiveCard(activeCardNum, false, activeBarIdx);

            if (playPreview) {
                playBarPairPreview(entry);
            }
        };

        const stopPlayback = () => {
            isPlaying = false;
            lastMelodicMidi = null;
            lastExecStyle = null;
            execStyleStreak = 0;
            clearPreviewTimers();
            stopAllSequences();
            if (beatTimer) {
                clearTimeout(beatTimer);
                beatTimer = null;
            }
            if (playBtn) {
                playBtn.textContent = '▶ Reproducir';
                playBtn.classList.remove('active-toggle');
            }
            updateStickyPlayModeBadge();
            updateChartHighlight(false);
            renderBeatDots(0);
        };

        const tickBeat = () => {
            if (!isPlaying) return;
            const entry = solvedChain[activeBarIdx];
            if (!entry) {
                stopPlayback();
                return;
            }

            const { bar, g1, g2, nextEntry } = entry;
            const beatInBar = (currentBeat % bar.beats) + 1;
            const bpm = getBpm();
            const quarterMs = (60 / bpm) * 1000;

            if (beatInBar === 1) {
                activeCardNum = 1;
                renderActiveBar(false, false);
                updateChartHighlight(true);
            }
            renderBeatDots(beatInBar);

            if (metronomeOn) {
                playMetronomeClick(beatInBar === 1);
            }

            // Clean harmonic audio: ONLY true chord root bass + GMC triad (zero clashing passing notes!)
            if (beatInBar === 1) {
                highlightActiveCard(1, true, activeBarIdx);
                playBassNote(bar.bassMidi, (quarterMs / 1000) * 1.9);
                soundTriadByMode(g1.voicing.notes, quarterMs * 1.85, 1, activeBarIdx);
            } else if (beatInBar === 3) {
                highlightActiveCard(2, true, activeBarIdx);
                playBassNote(bar.bassMidi, (quarterMs / 1000) * 1.85);
                soundTriadByMode(g2.voicing.notes, quarterMs * 1.85, 2, activeBarIdx);
            }

            currentBeat++;
            if (currentBeat >= bar.beats) {
                currentBeat = 0;
                activeBarIdx++;
                if (activeBarIdx >= solvedChain.length) {
                    if (isLooping) {
                        activeBarIdx = 0;
                    } else {
                        activeBarIdx = 0;
                        beatTimer = setTimeout(stopPlayback, quarterMs);
                        return;
                    }
                }
            }

            beatTimer = setTimeout(tickBeat, quarterMs);
        };

        const startPlayback = () => {
            if (isPlaying) {
                stopPlayback();
                return;
            }
            // Auto-collapse setup panel on mobile/tablet so Play + 2 Bars stay front and center
            const setupDetails = document.querySelector('.jazz-setup-details');
            if (setupDetails && global.innerWidth <= 900) {
                setupDetails.open = false;
            }
            clearPreviewTimers();
            isPlaying = true;
            currentBeat = 0;
            playBtn.textContent = '⏸ Pausar';
            playBtn.classList.add('active-toggle');
            tickBeat();
        };

        const recomputeAndRender = () => {
            solveVoiceLeadingChain();
            const stepwiseCount = solvedChain.filter(e => e.nextVL && e.nextVL.allStepwise).length;
            if (tuneMetaEl) {
                const comboLabel = currentComboMode === 'mix'
                    ? 'Todas combinadas (Enlace Óptimo)'
                    : `Exclusiva #${parseInt(currentComboMode, 10) + 1}`;
                const octLabel = currentOctaveShift === -1 ? 'Grave (-1 Oct)' : (currentOctaveShift === 1 ? 'Aguda (+1 Oct)' : 'Media');
                const keyInfo = getTranspositionInfo();
                tuneMetaEl.innerHTML = `
                    <span class="jazz-style-pill">${currentStyle.shortName}</span>
                    <span class="jazz-key-pill">${keyInfo.label}</span>
                    <span class="jazz-bpm-pill">${currentTune.defaultBpm} BPM</span>
                    <span class="jazz-key-pill">GMC: ${comboLabel}</span>
                    <span class="jazz-key-pill">Octava: ${octLabel}</span>
                    <span class="jazz-bpm-pill">Enlaces ≤ 1 tono: ${stepwiseCount}/${solvedChain.length}</span>
                    <p class="jazz-tune-desc">${currentTune.description}</p>
                `;
            }
            renderedPairStartIdx = -1;
            renderChart();
            renderActiveBar(false, true);
            updateStickyPlayModeBadge();
        };

        const loadTune = (tuneId, updateBpm = true) => {
            stopPlayback();
            currentTune = currentStyle.tunes.find(t => t.id === tuneId) || currentStyle.tunes[0];
            currentKeySelection = 'original';
            populateKeySelector();
            activeBarIdx = 0;
            activeCardNum = 1;
            currentBeat = 0;
            if (updateBpm && typeof setBpmExternal === 'function') {
                setBpmExternal(currentTune.defaultBpm);
            }
            recomputeAndRender();
            renderBeatDots(0);
        };

        const loadStyle = (styleId, updateBpm = true) => {
            stopPlayback();
            currentStyle = STYLES.find(s => s.id === styleId) || STYLES[0];
            populateTunesForStyle(currentStyle);
            loadTune(currentStyle.tunes[0].id, updateBpm);
        };

        const rebuildFretboard = () => {
            createFretboard(fretboardContainerId, 15, (midi, el, posMeta) => {
                playAndHighlightMidi(midi, el, 1.05, posMeta);
                highlightSoundedNote(fretboardContainerId, { midi, ...posMeta, durationMs: 750 });
            });
            recomputeAndRender();
        };

        // Wire events
        populateSelectors();
        populateTunesForStyle(currentStyle);
        rebuildFretboard();

        styleSelect.addEventListener('change', (e) => loadStyle(e.target.value, true));
        tuneSelect.addEventListener('change', (e) => loadTune(e.target.value, true));
        if (keySelect) {
            keySelect.addEventListener('change', (e) => {
                stopPlayback();
                currentKeySelection = e.target.value;
                activeBarIdx = 0;
                activeCardNum = 1;
                recomputeAndRender();
            });
        }
        comboSelect.addEventListener('change', (e) => {
            currentComboMode = e.target.value;
            recomputeAndRender();
        });
        zoneSelect.addEventListener('change', () => recomputeAndRender());
        if (octaveSelect) {
            octaveSelect.addEventListener('change', (e) => {
                currentOctaveShift = parseInt(e.target.value, 10) || 0;
                recomputeAndRender();
            });
        }
        if (fretboardModeSelect) {
            fretboardModeSelect.addEventListener('change', (e) => {
                currentFretboardMode = e.target.value;
                const entry = solvedChain[activeBarIdx];
                if (entry) syncJazzFretboard(entry, activeCardNum);
            });
        }

        playBtn.addEventListener('click', startPlayback);
        stopBtn.addEventListener('click', () => {
            stopPlayback();
            activeBarIdx = 0;
            activeCardNum = 1;
            renderActiveBar(false);
        });
        loopBtn.addEventListener('click', () => {
            isLooping = !isLooping;
            loopBtn.classList.toggle('active-toggle', isLooping);
            loopBtn.setAttribute('aria-pressed', String(isLooping));
        });
        metroBtn.addEventListener('click', () => {
            metronomeOn = !metronomeOn;
            metroBtn.classList.toggle('active-toggle', metronomeOn);
            metroBtn.setAttribute('aria-pressed', String(metronomeOn));
        });
        if (muteTriadsBtn) {
            muteTriadsBtn.addEventListener('click', () => {
                muteTriads = !muteTriads;
                muteTriadsBtn.classList.toggle('btn-muted', muteTriads);
                muteTriadsBtn.setAttribute('aria-pressed', String(muteTriads));
                muteTriadsBtn.textContent = muteTriads ? '🔇 Solo Bajo' : '🎸 Tríadas: On';
                updateStickyPlayModeBadge();
            });
        }
        openExplorerBtn.addEventListener('click', () => {
            const entry = solvedChain[activeBarIdx];
            if (entry && typeof onOpenInExplorer === 'function') {
                stopPlayback();
                onOpenInExplorer({
                    root: entry.bar.root,
                    scaleType: entry.bar.scaleType,
                    pairingIdx: entry.pairingIdx
                });
            }
        });

        loadStyle(STYLES[0].id, false);

        const loadLessonTarget = ({ styleId, tuneId, comboMode, zone }) => {
            stopPlayback();
            if (styleId) {
                currentStyle = STYLES.find(s => s.id === styleId) || STYLES[0];
                styleSelect.value = currentStyle.id;
                populateTunesForStyle(currentStyle);
            }
            if (comboMode !== undefined && comboSelect) {
                currentComboMode = String(comboMode);
                comboSelect.value = currentComboMode;
            }
            if (zone && zoneSelect) {
                zoneSelect.value = zone;
            }
            if (tuneId) {
                tuneSelect.value = tuneId;
                loadTune(tuneId, true);
            } else {
                recomputeAndRender();
            }
        };

        return {
            refresh: () => recomputeAndRender(),
            rebuildFretboard,
            stop: stopPlayback,
            loadLessonTarget
        };
    };

    GMC.jazzRepertoire = {
        createController
    };
})(window);
