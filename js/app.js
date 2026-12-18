(function (global) {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const GMC = global.GMC;
        const {
            NOTES_CHROMATIC,
            KEY_OPTIONS,
            SCALE_SYSTEMS,
            SCALE_TYPES,
            CLOSED_GMC_PAIRINGS,
            OPEN_GMC_PAIRINGS,
            getActiveTuning,
            setActiveTuning
        } = GMC.constants;
        const {
            findCanonicalNote,
            generateScale,
            getDefaultSpellingsForScale,
            getIntervalLabel,
            applyInversion,
            getPitchClass,
            midiToName,
            midiToFreq
        } = GMC.theory;
        const {
            setOnNoteSounded,
            setBpm,
            setInstrument,
            setMuted,
            stopAllSequences,
            playAndHighlightMidi,
            playChord,
            playArpeggio,
            playSequence,
            playChordSequence
        } = GMC.audio;
        const {
            findGuitarVoicings,
            createChordDiagramSVG,
            createMelodicZoneDiagramSVG
        } = GMC.chordDiagram;
        const { createStaffSVG, highlightStaffNote } = GMC.notation;
        const { createFretboard, updateFretboard, highlightSoundedNote } = GMC.fretboard;

        const SETTINGS_KEY = 'gmc_settings_v4';
        const CUSTOM_SCALES_KEY = 'gmc_custom_scales_v1';
        const INTRO_DURATION_MS = 5000;

        const FRET_ZONES = [
            { value: '0-4', label: 'Zona 1 (0–4)', min: 0, max: 4 },
            { value: '4-8', label: 'Zona 2 (4–8)', min: 4, max: 8 },
            { value: '7-11', label: 'Zona 3 (7–11)', min: 7, max: 11 },
            { value: '10-15', label: 'Zona 4 (10–15)', min: 10, max: 15 }
        ];

        // DOM Elements — Global & Navigation
        const introOverlay = document.getElementById('introOverlay');
        const introProgressBar = document.getElementById('introProgressBar');
        const showIntroBtn = document.getElementById('showIntroBtn');
        const themeToggleBtn = document.getElementById('themeToggleBtn');

        const tabExplorerBtn = document.getElementById('tabExplorerBtn');
        const tabJazzBtn = document.getElementById('tabJazzBtn');
        const tabStudyBtn = document.getElementById('tabStudyBtn');
        const explorerView = document.getElementById('explorerView');
        const jazzRepertoireView = document.getElementById('jazzRepertoireView');
        const studyPlanView = document.getElementById('studyPlanView');
        const toolControls = document.getElementById('toolControls');
        const explorerOnlyControls = document.getElementById('explorerOnlyControls');
        const moreToolsBtn = document.getElementById('moreToolsBtn');
        const secondaryToolsRow = document.getElementById('secondaryToolsRow');
        const mobileExplorerTabs = document.getElementById('mobileExplorerTabs');

        const modeSelect = document.getElementById('modeSelect');
        const scaleTypeGroup = document.getElementById('scaleTypeGroup');
        const keySelectGroup = document.getElementById('keySelectGroup');
        const scaleTypeSelect = document.getElementById('scaleTypeSelect');
        const scaleSelect = document.getElementById('scaleSelect');
        const tuningSelect = document.getElementById('tuningSelect');
        const triadVoicingSelect = document.getElementById('triadVoicingSelect');
        const labelDisplaySelect = document.getElementById('labelDisplaySelect');
        const visualDisplaySelect = document.getElementById('visualDisplaySelect');
        const positionsViewSelect = document.getElementById('positionsViewSelect');
        const fingeringToggleBtn = document.getElementById('fingeringToggleBtn');
        const playStyleSelect = document.getElementById('playStyleSelect');
        const arpPatternGroup = document.getElementById('arpPatternGroup');
        const arpPatternSelect = document.getElementById('arpPatternSelect');
        const instrumentSelect = document.getElementById('instrumentSelect');
        const bpmSlider = document.getElementById('bpmSlider');
        const bpmValue = document.getElementById('bpmValue');
        const muteBtn = document.getElementById('muteBtn');

        // Explorer DOM
        const majorModeSection = document.getElementById('majorMode');
        const customModeSection = document.getElementById('customMode');
        const scaleSystemBadge = document.getElementById('scaleSystemBadge');
        const scaleNameSpan = document.getElementById('scaleName');
        const originalNotesDisplay = document.getElementById('originalNotes');
        const selectableNotesContainer = document.getElementById('selectableNotes');
        const selectionMessage = document.getElementById('selectionMessage');
        const customScaleNameInput = document.getElementById('customScaleNameInput');
        const saveCustomScaleBtn = document.getElementById('saveCustomScaleBtn');
        const savedCustomScalesSelect = document.getElementById('savedCustomScalesSelect');
        const deleteCustomScaleBtn = document.getElementById('deleteCustomScaleBtn');

        const step2Section = document.getElementById('step2Section');
        const step3Section = document.getElementById('step3Section');
        const rootNoteSpan = document.getElementById('rootNote');
        const compressedNotesDisplay = document.getElementById('compressedNotesDisplay');
        const toggleEnharmonicBtn = document.getElementById('toggleEnharmonicBtn');
        const enharmonicBtnText = document.getElementById('enharmonicBtnText');
        const combinationButtonsContainer = document.getElementById('combinationButtons');
        const resetBtn = document.getElementById('resetBtn');

        const pairingDisplay = document.getElementById('pairingDisplay');
        const group1Display = document.getElementById('group1');
        const group2Display = document.getElementById('group2');
        const group1NotesDiv = group1Display.querySelector('.notes');
        const group2NotesDiv = group2Display.querySelector('.notes');
        const infoMessage = document.getElementById('infoMessage');

        // Group 3 Studio DOM
        const g3ModeMelodicBtn = document.getElementById('g3ModeMelodicBtn');
        const g3ModeHarmonicBtn = document.getElementById('g3ModeHarmonicBtn');
        const g3MelodicControls = document.getElementById('g3MelodicControls');
        const g3HarmonicControls = document.getElementById('g3HarmonicControls');
        const g3ContourSelect = document.getElementById('g3ContourSelect');
        const noteCountSelect = document.getElementById('noteCountSelect');
        const rhythmSelect = document.getElementById('rhythmSelect');
        const g3ChordCountSelect = document.getElementById('g3ChordCountSelect');
        const g3HarmonicPatternSelect = document.getElementById('g3HarmonicPatternSelect');
        const g3HarmonicRhythmSelect = document.getElementById('g3HarmonicRhythmSelect');
        const g3ZoneSelect = document.getElementById('g3ZoneSelect');
        const g3AllZonesBtn = document.getElementById('g3AllZonesBtn');
        const shuffleGroup3Btn = document.getElementById('shuffleGroup3Btn');
        const playGroup3Btn = document.getElementById('playGroup3Btn');
        const g3LoopBtn = document.getElementById('g3LoopBtn');
        const stopGroup3Btn = document.getElementById('stopGroup3Btn');
        const g3Output = document.getElementById('g3Output');

        // Fretboard DOM
        const fretboardSection = document.getElementById('fretboardSection');
        const fretboardTitle = document.getElementById('fretboardTitle');
        const fretboardControls = document.getElementById('fretboardControls');
        const fretboardZoneSelect = document.getElementById('fretboardZoneSelect');
        const soundingPitchBadge = document.getElementById('soundingPitchBadge');

        // Application State
        let fullScale = [];
        let compressedNotes = [];
        let selectedCustomNotes = [];
        let currentGmcPairings = CLOSED_GMC_PAIRINGS;
        let currentSelectedPairingIndex = -1;
        let currentRootNote = 'C';
        let currentScaleType = 'id01';
        let labelDisplayMode = 'notes';
        let visualDisplayMode = 'both'; // 'both' | 'diagram' | 'staff' | 'none'
        let positionsViewMode = 'single'; // 'single' | 'all'
        let showFingering = false;
        let playStyleMode = 'plaque'; // 'plaque' | 'arpeggio' | 'combined'
        let arpPatternMode = '123';   // '123'|'132'|'213'|'231'|'312'|'321'|'mix'
        let explorerArpCounter = 0;
        let currentTheme = 'light'; // Light mode default!
        let noteSpellings = {};
        let usingFlatsGlobally = false;
        let isMuted = false;
        let activeTab = 'explorer'; // 'explorer' | 'jazz'

        // Group 3 State
        let g3Mode = 'melodic'; // 'melodic' | 'harmonic'
        let g3ShowAllZones = false;
        let g3Loop = false;
        let g3GeneratedMelodic = []; // [{ note, group, midi, string, fret, element }]
        let g3GeneratedHarmonic = []; // [{ group, family, inversionTitle, orderedNotes, voicing, element }]
        let g3ExactFretPositions = []; // Only the exact frets currently used by Group 3

        let jazzController = null;
        let studyPlanController = null;
        let introTimer = null;
        let pitchBadgeTimer = null;
        const recentSoundedMidis = new Set();

        // ==================== INTRO (5s AUTOMATIC) ====================
        const closeIntro = () => {
            if (introTimer) {
                clearTimeout(introTimer);
                introTimer = null;
            }
            introOverlay.classList.add('fade-out');
            document.body.style.overflow = '';
        };

        const playIntro = () => {
            if (introTimer) clearTimeout(introTimer);
            introOverlay.classList.remove('fade-out');
            document.body.style.overflow = 'hidden';

            introProgressBar.classList.remove('running');
            void introProgressBar.offsetWidth;
            introProgressBar.classList.add('running');

            introTimer = setTimeout(closeIntro, INTRO_DURATION_MS);
        };

        showIntroBtn.addEventListener('click', playIntro);
        document.addEventListener('keydown', (e) => {
            if (!introOverlay.classList.contains('fade-out') && e.key === 'Escape') {
                closeIntro();
            }
        });

        // ==================== THEME (LIGHT DEFAULT / DARK) ====================
        const applyTheme = (theme) => {
            currentTheme = theme === 'dark' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', currentTheme);
            themeToggleBtn.textContent = currentTheme === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
        };

        themeToggleBtn.addEventListener('click', () => {
            applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
            saveSettings();
        });

        // ==================== VIEW TABS ====================
        const switchTab = (tab) => {
            activeTab = (tab === 'jazz' || tab === 'study') ? tab : 'explorer';
            stopAllSequences();
            if (jazzController && activeTab !== 'jazz') {
                jazzController.stop();
            }
            if (studyPlanController && activeTab !== 'study') {
                studyPlanController.stop();
            }

            const isExplorer = activeTab === 'explorer';
            const isJazz = activeTab === 'jazz';
            const isStudy = activeTab === 'study';

            explorerView.classList.toggle('hidden', !isExplorer);
            jazzRepertoireView.classList.toggle('hidden', !isJazz);
            if (studyPlanView) studyPlanView.classList.toggle('hidden', !isStudy);
            explorerOnlyControls.classList.toggle('hidden', !isExplorer);

            tabExplorerBtn.classList.toggle('is-active', isExplorer);
            tabExplorerBtn.setAttribute('aria-selected', String(isExplorer));
            tabJazzBtn.classList.toggle('is-active', isJazz);
            tabJazzBtn.setAttribute('aria-selected', String(isJazz));
            if (tabStudyBtn) {
                tabStudyBtn.classList.toggle('is-active', isStudy);
                tabStudyBtn.setAttribute('aria-selected', String(isStudy));
            }

            if (isJazz && jazzController) {
                jazzController.refresh();
            }
            if (isStudy && studyPlanController) {
                studyPlanController.refresh();
            }
        };

        tabExplorerBtn.addEventListener('click', () => switchTab('explorer'));
        tabJazzBtn.addEventListener('click', () => switchTab('jazz'));
        if (tabStudyBtn) {
            tabStudyBtn.addEventListener('click', () => switchTab('study'));
        }

        if (moreToolsBtn && secondaryToolsRow) {
            moreToolsBtn.addEventListener('click', () => {
                const open = secondaryToolsRow.classList.toggle('is-expanded');
                moreToolsBtn.setAttribute('aria-expanded', String(open));
                moreToolsBtn.classList.toggle('active-toggle', open);
                moreToolsBtn.textContent = open ? '⚙️ Ocultar' : '⚙️ Ajustes';
            });
        }

        // Mobile Explorer focused section switcher (G1 / G2 / Generador / Mástil)
        const applyMobileExplorerPanel = (panelName) => {
            if (!explorerView) return;
            explorerView.setAttribute('data-mobile-panel', panelName);
            if (mobileExplorerTabs) {
                mobileExplorerTabs.querySelectorAll('.mobile-subtab').forEach(btn => {
                    btn.classList.toggle('is-active', btn.dataset.mobilePanel === panelName);
                });
            }
        };

        if (mobileExplorerTabs) {
            mobileExplorerTabs.querySelectorAll('.mobile-subtab').forEach(btn => {
                btn.addEventListener('click', () => applyMobileExplorerPanel(btn.dataset.mobilePanel));
            });
            applyMobileExplorerPanel('group1');
        }

        // ==================== FINGERING TOGGLE ====================
        const updateFingeringButtonUI = () => {
            fingeringToggleBtn.setAttribute('aria-pressed', String(showFingering));
            fingeringToggleBtn.classList.toggle('active-toggle', showFingering);
            fingeringToggleBtn.textContent = showFingering ? '🖐️ Digitación: On' : '🖐️ Digitación: Off';
        };

        // ==================== PERSISTENCE ====================
        const saveSettings = () => {
            try {
                const data = {
                    theme: currentTheme,
                    mode: modeSelect.value,
                    scaleType: scaleTypeSelect.value,
                    key: scaleSelect.value,
                    tuning: tuningSelect.value,
                    voicing: triadVoicingSelect.value,
                    labelDisplay: labelDisplaySelect.value,
                    visualDisplay: visualDisplaySelect ? visualDisplaySelect.value : 'both',
                    positionsView: positionsViewSelect.value,
                    showFingering,
                    playStyle: playStyleSelect ? playStyleSelect.value : 'plaque',
                    arpPattern: arpPatternSelect ? arpPatternSelect.value : '123',
                    instrument: instrumentSelect.value,
                    bpm: parseInt(bpmSlider.value, 10),
                    zone: fretboardZoneSelect.value,
                    rhythm: rhythmSelect.value,
                    noteCount: noteCountSelect.value,
                    g3Mode,
                    g3Zone: g3ZoneSelect.value
                };
                localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
            } catch (_) {
                // Ignore storage errors
            }
        };

        const loadSettings = () => {
            try {
                const raw = localStorage.getItem(SETTINGS_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (_) {
                return null;
            }
        };

        const loadCustomScales = () => {
            try {
                const raw = localStorage.getItem(CUSTOM_SCALES_KEY);
                return raw ? JSON.parse(raw) : [];
            } catch (_) {
                return [];
            }
        };

        const saveCustomScalesList = (list) => {
            try {
                localStorage.setItem(CUSTOM_SCALES_KEY, JSON.stringify(list));
            } catch (_) {
                // Ignore storage errors
            }
        };

        const populateSavedCustomScales = () => {
            const list = loadCustomScales();
            savedCustomScalesSelect.innerHTML = '<option value="">— Escalas guardadas —</option>';
            list.forEach((item, idx) => {
                const opt = document.createElement('option');
                opt.value = String(idx);
                opt.textContent = `${item.name} (${item.notes.join(' ')})`;
                savedCustomScalesSelect.appendChild(opt);
            });
        };

        // ==================== SPELLING & LABEL HELPERS ====================
        const getNoteSpelling = (note) => {
            const canonicalNote = findCanonicalNote(note);
            return noteSpellings[canonicalNote] || note;
        };

        const getIntervalForNote = (note) => {
            const activeScaleType = modeSelect.value === 'major' ? currentScaleType : null;
            return getIntervalLabel(note, currentRootNote, activeScaleType);
        };

        const getCompactLabel = (note) => {
            if (labelDisplayMode === 'intervals') {
                return getIntervalForNote(note) || getNoteSpelling(note);
            }
            return getNoteSpelling(note);
        };

        const setNoteCircleContent = (el, note) => {
            const spelling = getNoteSpelling(note);
            const interval = getIntervalForNote(note);
            if (labelDisplayMode === 'intervals' && interval) {
                el.textContent = interval;
            } else if (labelDisplayMode === 'both' && interval) {
                el.innerHTML = `<span>${spelling}</span><span class="note-sub">${interval}</span>`;
            } else {
                el.textContent = spelling;
            }
        };

        const updateEnharmonicButtonText = () => {
            enharmonicBtnText.textContent = usingFlatsGlobally
                ? 'Cambiar a Sostenidos (♯)'
                : 'Cambiar a Bemoles (♭)';
        };

        const applyDefaultSpellings = (rootNote, scaleTypeKey) => {
            const { spellings, useFlats } = getDefaultSpellingsForScale(rootNote, scaleTypeKey);
            noteSpellings = spellings;
            usingFlatsGlobally = useFlats;
            updateEnharmonicButtonText();
        };

        const parseZoneStr = (zoneStr) => {
            const match = FRET_ZONES.find(z => z.value === zoneStr);
            if (match) return { min: match.min, max: match.max, label: match.label };
            return { min: 4, max: 8, label: 'Zona 2 (4–8)' };
        };

        // ==================== LIVE FRETBOARD & STAFF SOUND SYNC ====================
        const handleNoteSounded = (payload) => {
            highlightSoundedNote('fretboard-container', payload);
            highlightStaffNote(payload.midi, payload.durationMs || 750);

            recentSoundedMidis.add(payload.midi);
            const sortedMidis = Array.from(recentSoundedMidis).sort((a, b) => a - b);
            const labels = sortedMidis.map(m => midiToName(m, getNoteSpelling));
            const freqInfo = sortedMidis.length === 1
                ? ` (${midiToFreq(sortedMidis[0]).toFixed(1)} Hz)`
                : '';

            soundingPitchBadge.textContent = `🎵 Sonando: ${labels.join(' · ')}${freqInfo}`;
            soundingPitchBadge.classList.add('is-sounding');

            if (pitchBadgeTimer) clearTimeout(pitchBadgeTimer);
            pitchBadgeTimer = setTimeout(() => {
                recentSoundedMidis.clear();
                soundingPitchBadge.classList.remove('is-sounding');
                soundingPitchBadge.textContent = '🎵 Toca cualquier nota o acorde para verlo en el mástil';
            }, Math.max(950, payload.durationMs || 950));
        };

        // ==================== FRETBOARD SYNC ====================
        const updateFretboardView = () => {
            const tuning = getActiveTuning();
            if (fretboardTitle) {
                fretboardTitle.textContent = `Visualizador de Mástil Interactivo — ${tuning.name}`;
            }

            const checkedRadio = fretboardControls.querySelector('input:checked');
            const view = checkedRadio ? checkedRadio.value : 'full';
            let notesToShow = [];
            let rootToShow = null;
            let group1Notes = [];
            let group2Notes = [];
            let exactPositions = null;

            switch (view) {
                case 'full':
                    notesToShow = fullScale;
                    rootToShow = currentRootNote;
                    break;
                case 'compressed':
                    notesToShow = compressedNotes;
                    rootToShow = currentRootNote;
                    if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                        group1Notes = currentGmcPairings[currentSelectedPairingIndex].group1.map(i => compressedNotes[i]);
                        group2Notes = currentGmcPairings[currentSelectedPairingIndex].group2.map(i => compressedNotes[i]);
                    }
                    break;
                case 'group1':
                    if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                        notesToShow = currentGmcPairings[currentSelectedPairingIndex].group1.map(i => compressedNotes[i]);
                        group1Notes = [...notesToShow];
                        rootToShow = notesToShow[0];
                    }
                    break;
                case 'group2':
                    if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                        notesToShow = currentGmcPairings[currentSelectedPairingIndex].group2.map(i => compressedNotes[i]);
                        group2Notes = [...notesToShow];
                        rootToShow = notesToShow[0];
                    }
                    break;
                case 'group3':
                    if (g3ExactFretPositions.length > 0) {
                        exactPositions = g3ExactFretPositions;
                        notesToShow = g3ExactFretPositions.map(p => p.note);
                    }
                    break;
            }

            updateFretboard('fretboard-container', {
                rootNote: rootToShow,
                scaleNotes: notesToShow,
                getLabel: getCompactLabel,
                group1Notes,
                group2Notes,
                zone: view === 'group3' ? 'all' : fretboardZoneSelect.value,
                exactPositions,
                showFingering
            });
        };

        const rebuildMainFretboard = () => {
            createFretboard('fretboard-container', 15, (midi, el, posMeta) => {
                playAndHighlightMidi(midi, el, 1.05, posMeta);
            });
            updateFretboardView();
        };

        // ==================== SCALE RENDERERS ====================
        const renderSelectableCustomNotes = () => {
            selectableNotesContainer.innerHTML = '';
            NOTES_CHROMATIC.forEach(note => {
                const noteBtn = document.createElement('button');
                noteBtn.type = 'button';
                noteBtn.className = 'note-circle selectable';
                noteBtn.dataset.note = note.sharp;

                const selectedIdx = selectedCustomNotes.indexOf(note.sharp);
                if (selectedIdx > -1) {
                    noteBtn.classList.add('selected');
                    if (selectedIdx === 0) noteBtn.classList.add('selected-root');
                    noteBtn.setAttribute('aria-pressed', 'true');
                } else {
                    noteBtn.setAttribute('aria-pressed', 'false');
                }

                if (note.sharp === note.flat) {
                    noteBtn.innerHTML = `<span>${note.sharp}</span>`;
                } else {
                    noteBtn.innerHTML = `<span>${note.sharp}</span><span class="note-sub">${note.flat}</span>`;
                }

                if (selectedIdx > -1) {
                    const badge = document.createElement('span');
                    badge.className = 'order-badge';
                    badge.textContent = String(selectedIdx + 1);
                    noteBtn.appendChild(badge);
                }

                noteBtn.addEventListener('click', () => {
                    const idx = selectedCustomNotes.indexOf(note.sharp);
                    if (idx === -1 && selectedCustomNotes.length < 7) {
                        selectedCustomNotes.push(note.sharp);
                        playAndHighlightMidi(60 + note.pc, noteBtn, 0.7);
                    } else if (idx > -1) {
                        selectedCustomNotes.splice(idx, 1);
                    }
                    renderSelectableCustomNotes();
                    updateAppCustom();
                });

                selectableNotesContainer.appendChild(noteBtn);
            });
        };

        const renderScaleMode = (rootNote, scaleTypeKey, resetSpellings = false) => {
            currentRootNote = rootNote;
            currentScaleType = SCALE_TYPES[scaleTypeKey] ? scaleTypeKey : 'id01';
            if (resetSpellings) {
                applyDefaultSpellings(rootNote, currentScaleType);
            }

            fullScale = generateScale(rootNote, currentScaleType);
            compressedNotes = fullScale.slice(1);
            originalNotesDisplay.innerHTML = '';

            const tuning = getActiveTuning();
            const baseStartMidi = tuning.id === 'requinto' ? 57 : 52;
            let prevMidi = baseStartMidi - 1;
            fullScale.forEach((note, index) => {
                const pc = getPitchClass(note);
                let midi = baseStartMidi + pc;
                if (index === 0) {
                    if (midi > baseStartMidi + 8) midi -= 12;
                } else {
                    while (midi <= prevMidi) midi += 12;
                }
                prevMidi = midi;

                const noteBtn = document.createElement('button');
                noteBtn.type = 'button';
                noteBtn.className = `note-circle ${index === 0 ? 'root' : 'uncompressed'}`;
                noteBtn.dataset.note = note;
                setNoteCircleContent(noteBtn, note);
                noteBtn.setAttribute('aria-label', `Nota ${getNoteSpelling(note)}`);
                noteBtn.addEventListener('click', () => playAndHighlightMidi(midi, noteBtn, 0.95));
                originalNotesDisplay.appendChild(noteBtn);
            });

            const keyInfo = KEY_OPTIONS.find(k => k.value === rootNote);
            const scaleDef = SCALE_TYPES[currentScaleType];
            const keyLabel = keyInfo ? keyInfo.label.split(' ')[0] : getNoteSpelling(rootNote);
            scaleSystemBadge.textContent = `${scaleDef.system} · ID ${scaleDef.id}`;
            scaleNameSpan.textContent = `${keyLabel} ${scaleDef.name}`;

            step2Section.classList.remove('hidden');
            step3Section.classList.remove('hidden');
            fretboardSection.classList.remove('hidden');
            rootNoteSpan.textContent = getNoteSpelling(rootNote);

            updateCompressedNotesDisplay();
            updateCombinationButtonsAndRenderPairing();
        };

        const updateAppCustom = () => {
            currentRootNote = selectedCustomNotes.length > 0 ? selectedCustomNotes[0] : null;
            fullScale = [...selectedCustomNotes];
            compressedNotes = selectedCustomNotes.slice(1);

            if (currentRootNote) {
                rootNoteSpan.textContent = getNoteSpelling(currentRootNote);
            }

            if (selectedCustomNotes.length === 7) {
                selectionMessage.textContent = '¡7 notas seleccionadas! Explora las combinaciones abajo.';
                selectionMessage.classList.add('complete-msg');
                step2Section.classList.remove('hidden');
                step3Section.classList.remove('hidden');
                fretboardSection.classList.remove('hidden');
                updateCompressedNotesDisplay();
                updateCombinationButtonsAndRenderPairing();
            } else {
                step2Section.classList.add('hidden');
                step3Section.classList.add('hidden');
                fretboardSection.classList.add('hidden');
                selectionMessage.textContent = `Selecciona 7 notas en el orden deseado. La primera nota será la raíz (${selectedCustomNotes.length}/7).`;
                selectionMessage.classList.remove('complete-msg');
                renderPairing();
            }
        };

        const updateCompressedNotesDisplay = () => {
            compressedNotesDisplay.innerHTML = '';
            if (compressedNotes.length > 0) {
                compressedNotes.forEach(note => {
                    const noteBtn = document.createElement('button');
                    noteBtn.type = 'button';
                    noteBtn.className = 'note-circle compressed';
                    noteBtn.dataset.note = note;
                    noteBtn.title = 'Clic para alternar enarmonía (♯/♭)';
                    setNoteCircleContent(noteBtn, note);
                    noteBtn.addEventListener('click', () => handleNoteEnharmonicClick(note));
                    compressedNotesDisplay.appendChild(noteBtn);
                });
            }
            updateFretboardView();
        };

        const updateCombinationButtonsAndRenderPairing = () => {
            combinationButtonsContainer.innerHTML = '';
            if (compressedNotes.length === 6) {
                currentGmcPairings.forEach((pairing, index) => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'combination-button';
                    button.textContent = `${index + 1}. ${pairing.family1} / ${pairing.family2}`;
                    button.dataset.index = index;
                    button.addEventListener('click', handleCombinationSelection);
                    combinationButtonsContainer.appendChild(button);
                });

                const pairingToSelect = currentSelectedPairingIndex > -1 ? currentSelectedPairingIndex : 0;
                const btnToActivate = combinationButtonsContainer.querySelector(`[data-index="${pairingToSelect}"]`);
                if (btnToActivate) {
                    btnToActivate.click();
                } else {
                    renderPairing();
                }
            } else {
                renderPairing();
            }
        };

        // ==================== PAIRING + CHORD DIAGRAMS + STAFF ====================
        const renderInversionCard = (indices, inversionTitle, groupKey, currentVoicing) => {
            const orderedNotes = indices.map(idx => compressedNotes[idx]);
            const playableVoicings = findGuitarVoicings(orderedNotes, currentVoicing);
            const tuning = getActiveTuning();
            let activeVoicingIdx = 0;
            let showAllPositions = positionsViewMode === 'all';

            const card = document.createElement('div');
            card.className = 'triad-inversion-group';

            const topBar = document.createElement('div');
            topBar.className = 'inversion-top-bar';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'inversion-title';
            titleSpan.textContent = inversionTitle;
            topBar.appendChild(titleSpan);

            const controls = document.createElement('div');
            controls.className = 'inversion-controls';

            const playChordBtn = document.createElement('button');
            playChordBtn.type = 'button';
            playChordBtn.className = 'btn btn-play btn-sm';
            playChordBtn.textContent = '♫ Acorde';

            const playArpBtn = document.createElement('button');
            playArpBtn.type = 'button';
            playArpBtn.className = 'btn btn-secondary btn-sm';
            playArpBtn.textContent = '♪ Arpegio';

            controls.appendChild(playChordBtn);
            controls.appendChild(playArpBtn);

            let posLabel = null;
            let pager = null;
            let toggleAllBtn = null;

            if (playableVoicings.length > 1) {
                pager = document.createElement('div');
                pager.className = 'voicing-pager';
                pager.title = 'Cambiar posición en el mástil';

                const prevBtn = document.createElement('button');
                prevBtn.type = 'button';
                prevBtn.textContent = '◀';
                prevBtn.setAttribute('aria-label', 'Posición anterior');

                posLabel = document.createElement('span');
                posLabel.textContent = `Pos 1/${playableVoicings.length}`;

                const nextBtn = document.createElement('button');
                nextBtn.type = 'button';
                nextBtn.textContent = '▶';
                nextBtn.setAttribute('aria-label', 'Siguiente posición');

                prevBtn.addEventListener('click', () => {
                    activeVoicingIdx = (activeVoicingIdx - 1 + playableVoicings.length) % playableVoicings.length;
                    renderVoicingVisuals();
                });

                nextBtn.addEventListener('click', () => {
                    activeVoicingIdx = (activeVoicingIdx + 1) % playableVoicings.length;
                    renderVoicingVisuals();
                });

                pager.appendChild(prevBtn);
                pager.appendChild(posLabel);
                pager.appendChild(nextBtn);
                controls.appendChild(pager);

                toggleAllBtn = document.createElement('button');
                toggleAllBtn.type = 'button';
                toggleAllBtn.className = 'btn btn-secondary btn-sm';
                toggleAllBtn.addEventListener('click', () => {
                    showAllPositions = !showAllPositions;
                    renderVoicingVisuals();
                });
                controls.appendChild(toggleAllBtn);
            }

            topBar.appendChild(controls);
            card.appendChild(topBar);

            const notesDiv = document.createElement('div');
            notesDiv.className = 'inversion-notes-row';
            let noteButtons = [];
            card.appendChild(notesDiv);

            const renderNoteCirclesForVoicing = (voicingObj) => {
                notesDiv.innerHTML = '';
                noteButtons = [];
                const activeNotes = (voicingObj && voicingObj.notes && voicingObj.notes.length === 3)
                    ? voicingObj.notes
                    : orderedNotes.map((n, i) => ({ note: n, midi: 60 + i, string: -1, fret: -1 }));

                activeNotes.forEach((nObj) => {
                    const noteBtn = document.createElement('button');
                    noteBtn.type = 'button';
                    noteBtn.className = `note-circle ${groupKey}-note`;
                    noteBtn.dataset.note = nObj.note;
                    setNoteCircleContent(noteBtn, nObj.note);
                    noteBtn.addEventListener('click', () => {
                        playAndHighlightMidi(nObj.midi, noteBtn, 1.05, nObj);
                    });
                    notesDiv.appendChild(noteBtn);
                    noteButtons.push(noteBtn);
                });
            };

            const visualsContainer = document.createElement('div');
            card.appendChild(visualsContainer);

            const renderVoicingVisuals = () => {
                const voicingObj = playableVoicings[activeVoicingIdx];
                renderNoteCirclesForVoicing(voicingObj);
                if (posLabel) {
                    posLabel.textContent = `Pos ${activeVoicingIdx + 1}/${playableVoicings.length}`;
                }
                if (pager) {
                    pager.classList.toggle('hidden', showAllPositions);
                }
                if (toggleAllBtn) {
                    toggleAllBtn.textContent = showAllPositions ? '1 a 1' : `Todas (${playableVoicings.length})`;
                    toggleAllBtn.classList.toggle('active-toggle', showAllPositions);
                }

                visualsContainer.innerHTML = '';

                if (visualDisplayMode === 'none') {
                    return;
                }

                const showDiagram = visualDisplayMode === 'both' || visualDisplayMode === 'diagram';
                const showStaff = visualDisplayMode === 'both' || visualDisplayMode === 'staff';

                if (!showAllPositions) {
                    const visualsRow = document.createElement('div');
                    visualsRow.className = `chord-visuals-row ${showDiagram && showStaff ? '' : 'single-visual'}`;

                    if (showDiagram) {
                        const guitarBox = document.createElement('div');
                        guitarBox.className = 'visual-box';
                        const guitarLabel = document.createElement('span');
                        guitarLabel.className = 'visual-box-label';
                        const vTag = voicingObj.voicingType && currentVoicing === 'mixed' ? ` · ${voicingObj.voicingType}` : '';
                        guitarLabel.textContent = `${tuning.shortName} (Pos ${activeVoicingIdx + 1}${vTag})`;
                        guitarBox.appendChild(guitarLabel);
                        guitarBox.appendChild(createChordDiagramSVG(voicingObj, {
                            groupClass: groupKey,
                            getLabel: getCompactLabel,
                            showFingering,
                            onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 1.1, noteInfo)
                        }));
                        visualsRow.appendChild(guitarBox);
                    }

                    if (showStaff) {
                        const staffBox = document.createElement('div');
                        staffBox.className = 'visual-box';
                        const staffLabel = document.createElement('span');
                        staffLabel.className = 'visual-box-label';
                        staffLabel.textContent = `Partitura (${tuning.clefLabel})`;
                        staffBox.appendChild(staffLabel);
                        staffBox.appendChild(createStaffSVG(voicingObj.notes, {
                            groupClass: groupKey,
                            getNoteSpelling,
                            onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 1.1, noteInfo)
                        }));
                        visualsRow.appendChild(staffBox);
                    }

                    visualsContainer.appendChild(visualsRow);
                } else {
                    if (showDiagram) {
                        const strip = document.createElement('div');
                        strip.className = 'all-positions-strip';

                        playableVoicings.forEach((vObj, vIdx) => {
                            const miniCard = document.createElement('div');
                            miniCard.className = `position-mini-card ${vIdx === activeVoicingIdx ? 'is-active' : ''}`;
                            miniCard.title = 'Clic para escuchar esta posición y verla en la partitura y mástil';

                            const miniHeader = document.createElement('div');
                            miniHeader.className = 'position-mini-header';
                            const fretTag = vObj.minFret <= 1 ? 'Traste 1' : `Traste ${vObj.minFret}`;
                            const vTag = vObj.voicingType && currentVoicing === 'mixed' ? ` · ${vObj.voicingType[0]}` : '';
                            miniHeader.innerHTML = `<span>Pos ${vIdx + 1}${vTag}</span><span>${fretTag}</span>`;
                            miniCard.appendChild(miniHeader);

                            miniCard.appendChild(createChordDiagramSVG(vObj, {
                                groupClass: groupKey,
                                getLabel: getCompactLabel,
                                showFingering,
                                onNoteClick: (noteInfo, el) => {
                                    activeVoicingIdx = vIdx;
                                    playAndHighlightMidi(noteInfo.midi, el, 1.1, noteInfo);
                                }
                            }));

                            miniCard.addEventListener('click', () => {
                                activeVoicingIdx = vIdx;
                                playChord(vObj.notes, noteButtons);
                                renderVoicingVisuals();
                            });

                            strip.appendChild(miniCard);
                        });

                        visualsContainer.appendChild(strip);
                    }

                    if (showStaff) {
                        const staffWrap = document.createElement('div');
                        staffWrap.className = 'all-positions-staff-wrap';
                        const staffLabel = document.createElement('span');
                        staffLabel.className = 'visual-box-label';
                        staffLabel.textContent = `Partitura — Posición ${activeVoicingIdx + 1} (${tuning.clefLabel})`;
                        staffWrap.appendChild(staffLabel);
                        staffWrap.appendChild(createStaffSVG(voicingObj.notes, {
                            groupClass: groupKey,
                            getNoteSpelling,
                            onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 1.1, noteInfo)
                        }));
                        visualsContainer.appendChild(staffWrap);
                    }
                }
            };

            playChordBtn.addEventListener('click', () => {
                const voicingObj = playableVoicings[activeVoicingIdx];
                playChord(voicingObj.notes, noteButtons);
            });

            playArpBtn.addEventListener('click', () => {
                const voicingObj = playableVoicings[activeVoicingIdx];
                playArpeggio(voicingObj.notes, noteButtons, {
                    pattern: arpPatternMode,
                    stepIdx: explorerArpCounter++,
                    onEachNote: (info) => {
                        highlightStaffNote(info.midi, info.durationMs, card, info.stepNum);
                    }
                });
            });

            renderVoicingVisuals();
            return card;
        };

        const renderPairing = (pairing = null) => {
            group1NotesDiv.innerHTML = '';
            group2NotesDiv.innerHTML = '';
            g3Output.innerHTML = '';
            pairingDisplay.classList.add('hidden');
            infoMessage.classList.remove('hidden');
            infoMessage.innerHTML = '<p>Selecciona una combinación para ver los emparejamientos, diagramas y partituras.</p>';

            if (pairing && compressedNotes.length === 6) {
                infoMessage.classList.add('hidden');
                pairingDisplay.classList.remove('hidden');
                const currentVoicing = triadVoicingSelect.value;

                const renderGroup = (notesContainer, indices, groupKey) => {
                    notesContainer.innerHTML = '';
                    const inversionNames = ['Fundamental', '1ra inversión', '2da inversión'];
                    const shortInvNames = ['Fundamental', '1ra inv.', '2da inv.'];

                    // Mobile-friendly segmented switcher for the 3 inversions (no awkward horizontal scroll!)
                    const invTabs = document.createElement('div');
                    invTabs.className = 'mobile-inv-tabs';
                    const cards = [];

                    ['0', '1', '2'].forEach((inversionType, idx) => {
                        let title;
                        let invertedIndices;
                        if (currentVoicing === 'open') {
                            if (idx === 0) {
                                title = inversionNames[0];
                                invertedIndices = indices;
                            } else if (idx === 1) {
                                title = inversionNames[2];
                                invertedIndices = applyInversion(indices, '2', 'open');
                            } else {
                                title = inversionNames[1];
                                invertedIndices = applyInversion(indices, '1', 'open');
                            }
                        } else {
                            title = inversionNames[idx];
                            invertedIndices = applyInversion(indices, inversionType, 'closed');
                        }

                        const card = renderInversionCard(invertedIndices, title, groupKey, currentVoicing);
                        if (idx === 0) card.classList.add('mobile-inv-active');
                        cards.push(card);

                        const tabBtn = document.createElement('button');
                        tabBtn.type = 'button';
                        tabBtn.className = `mobile-inv-btn ${idx === 0 ? 'is-active' : ''}`;
                        tabBtn.textContent = currentVoicing === 'open'
                            ? (idx === 0 ? shortInvNames[0] : (idx === 1 ? shortInvNames[2] : shortInvNames[1]))
                            : shortInvNames[idx];
                        tabBtn.addEventListener('click', () => {
                            invTabs.querySelectorAll('.mobile-inv-btn').forEach((b, bIdx) => b.classList.toggle('is-active', bIdx === idx));
                            cards.forEach((c, cIdx) => c.classList.toggle('mobile-inv-active', cIdx === idx));
                        });
                        invTabs.appendChild(tabBtn);
                    });

                    notesContainer.appendChild(invTabs);
                    cards.forEach(c => notesContainer.appendChild(c));
                };

                renderGroup(group1NotesDiv, pairing.group1, 'group1');
                group1Display.querySelector('.group-title-text').textContent = `Acorde A (G1): ${pairing.family1} · 3 inversiones`;

                renderGroup(group2NotesDiv, pairing.group2, 'group2');
                group2Display.querySelector('.group-title-text').textContent = `Acorde B (G2): ${pairing.family2} · 3 inversiones`;

                generateGroup3();
            }

            updateFretboardView();
        };

        // ==================== GROUP 3: MELODIC & HARMONIC GMC STUDIO ====================
        const setGroup3Mode = (mode) => {
            g3Mode = mode === 'harmonic' ? 'harmonic' : 'melodic';
            const isHarmonic = g3Mode === 'harmonic';
            g3ModeMelodicBtn.classList.toggle('active-toggle', !isHarmonic);
            g3ModeHarmonicBtn.classList.toggle('active-toggle', isHarmonic);
            g3MelodicControls.classList.toggle('hidden', isHarmonic);
            g3HarmonicControls.classList.toggle('hidden', !isHarmonic);
            generateGroup3();
            saveSettings();
        };

        const findBestPositionInZone = (note, zone, prevPos = null) => {
            const tuning = getActiveTuning();
            const targetPc = getPitchClass(note);
            const candidates = [];

            for (let s = 0; s < 6; s++) {
                const openMidi = tuning.openMidi[s];
                for (let f = zone.min; f <= zone.max; f++) {
                    if ((openMidi + f) % 12 === targetPc) {
                        const midi = openMidi + f;
                        let score = 0;
                        if (prevPos) {
                            score += Math.abs(midi - prevPos.midi) * 1.4;
                            score += Math.abs(s - prevPos.string) * 2.2;
                            score += Math.abs(f - prevPos.fret) * 0.9;
                            if (midi === prevPos.midi) score += 8;
                        } else {
                            // Prefer middle strings (strings 2, 3, 4) for initial note
                            score += Math.abs(s - 2.5) * 3;
                        }
                        candidates.push({ string: s, fret: f, midi, note, score });
                    }
                }
            }

            if (candidates.length === 0) {
                // Fallback: closest fret on any string
                for (let s = 0; s < 6; s++) {
                    const openMidi = tuning.openMidi[s];
                    for (let f = 0; f <= 15; f++) {
                        if ((openMidi + f) % 12 === targetPc) {
                            const dist = f < zone.min ? zone.min - f : (f > zone.max ? f - zone.max : 0);
                            candidates.push({ string: s, fret: f, midi: openMidi + f, note, score: dist * 5 });
                        }
                    }
                }
            }

            candidates.sort((a, b) => a.score - b.score);
            return candidates[0];
        };

        const mapPhraseToZone = (phraseDefs, zone) => {
            const mapped = [];
            let prev = null;
            phraseDefs.forEach(def => {
                const pos = findBestPositionInZone(def.note, zone, prev);
                if (pos) {
                    const item = { ...pos, group: def.group };
                    mapped.push(item);
                    prev = item;
                }
            });
            return mapped;
        };

        const buildMelodicPhraseDefs = (g1Notes, g2Notes, count, contour) => {
            const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
            const combined = [
                ...g1Notes.map(n => ({ note: n, group: 'group1' })),
                ...g2Notes.map(n => ({ note: n, group: 'group2' }))
            ];
            const result = [];

            if (contour === 'alternate') {
                // Musical G1 <-> G2 triad pair alternation (e.g., 2 notes from G1, 2 from G2 or 1-1)
                const g1Shuf = [...g1Notes].sort(() => Math.random() - 0.5);
                const g2Shuf = [...g2Notes].sort(() => Math.random() - 0.5);
                let i1 = 0, i2 = 0;
                for (let i = 0; i < count; i++) {
                    if (i % 2 === 0) {
                        result.push({ note: g1Shuf[i1 % g1Shuf.length], group: 'group1' });
                        i1++;
                    } else {
                        result.push({ note: g2Shuf[i2 % g2Shuf.length], group: 'group2' });
                        i2++;
                    }
                }
            } else if (contour === 'ascending' || contour === 'descending') {
                const rootPc = getPitchClass(currentRootNote || compressedNotes[0]);
                const sorted = [...combined].sort((a, b) => {
                    const da = (getPitchClass(a.note) - rootPc + 12) % 12;
                    const db = (getPitchClass(b.note) - rootPc + 12) % 12;
                    return contour === 'ascending' ? da - db : db - da;
                });
                const startOffset = Math.floor(Math.random() * sorted.length);
                for (let i = 0; i < count; i++) {
                    result.push(sorted[(startOffset + i) % sorted.length]);
                }
            } else if (contour === 'pivot') {
                // Pivot note from G1 alternating with moving tones from G2
                const pivot = pick(g1Notes);
                const movers = [...g2Notes, ...g1Notes.filter(n => n !== pivot)];
                for (let i = 0; i < count; i++) {
                    if (i % 2 === 0) {
                        result.push({ note: pivot, group: 'group1' });
                    } else {
                        const m = movers[Math.floor(i / 2) % movers.length];
                        result.push({ note: m, group: g2Notes.includes(m) ? 'group2' : 'group1' });
                    }
                }
            } else {
                // Musical Random: avoids immediate repeats and favors smooth stepwise/triadic motion
                let lastNote = null;
                for (let i = 0; i < count; i++) {
                    const pool = combined.filter(c => c.note !== lastNote);
                    const chosen = pick(pool.length ? pool : combined);
                    result.push(chosen);
                    lastNote = chosen.note;
                }
            }

            return result;
        };

        const generateGroup3Melodic = (pairing) => {
            const g1Notes = pairing.group1.map(i => compressedNotes[i]);
            const g2Notes = pairing.group2.map(i => compressedNotes[i]);
            const count = parseInt(noteCountSelect.value, 10) || 6;
            const contour = g3ContourSelect.value;
            const activeZone = parseZoneStr(g3ZoneSelect.value);
            const tuning = getActiveTuning();

            const phraseDefs = buildMelodicPhraseDefs(g1Notes, g2Notes, count, contour);
            const mappedActive = mapPhraseToZone(phraseDefs, activeZone);

            g3GeneratedMelodic = [];
            g3ExactFretPositions = mappedActive.map(m => ({
                string: m.string,
                fret: m.fret,
                note: m.note,
                group: m.group
            }));

            g3Output.innerHTML = '';

            // Compact summary showing ONLY active configuration
            const summary = document.createElement('div');
            summary.className = 'g3-summary-bar';
            summary.innerHTML = `
                <span class="g3-pill">Modo Melódico</span>
                <span class="g3-pill">${tuning.shortName}</span>
                <span class="g3-pill">${g3ShowAllZones ? 'Todas las Zonas (1–4)' : activeZone.label}</span>
                <span class="g3-pill">${count} notas activas</span>
            `;
            g3Output.appendChild(summary);

            const layout = document.createElement('div');
            layout.className = `g3-melodic-layout ${g3ShowAllZones ? '' : 'single-zone'}`;

            // Left / Top: Phrase note buttons (showing ONLY used notes)
            const phraseBox = document.createElement('div');
            phraseBox.className = 'g3-phrase-box';
            const phraseLabel = document.createElement('span');
            phraseLabel.className = 'visual-box-label';
            phraseLabel.textContent = `Frase GMC Activa (${activeZone.label})`;
            phraseBox.appendChild(phraseLabel);

            const phraseNotesRow = document.createElement('div');
            phraseNotesRow.className = 'g3-phrase-notes';

            mappedActive.forEach((item, idx) => {
                const chip = document.createElement('div');
                chip.className = 'g3-note-chip';

                const noteBtn = document.createElement('button');
                noteBtn.type = 'button';
                noteBtn.className = `note-circle ${item.group}-note`;
                noteBtn.dataset.note = item.note;
                setNoteCircleContent(noteBtn, item.note);
                noteBtn.addEventListener('click', () => {
                    playAndHighlightMidi(item.midi, noteBtn, 0.9, { string: item.string, fret: item.fret });
                });

                const meta = document.createElement('span');
                meta.className = 'g3-note-meta';
                const strName = tuning.stringNames[item.string];
                meta.textContent = `${idx + 1}. ${strName}·tr${item.fret}`;

                chip.appendChild(noteBtn);
                chip.appendChild(meta);
                phraseNotesRow.appendChild(chip);

                g3GeneratedMelodic.push({ ...item, element: noteBtn });
            });

            phraseBox.appendChild(phraseNotesRow);
            layout.appendChild(phraseBox);

            // Right / Bottom: Zone diagram(s) showing ONLY the used frets
            if (!g3ShowAllZones) {
                const diagBox = document.createElement('div');
                diagBox.className = 'visual-box g3-phrase-box';
                const diagLabel = document.createElement('span');
                diagLabel.className = 'visual-box-label';
                diagLabel.textContent = `Mapa de Notas Usadas (${activeZone.label})`;
                diagBox.appendChild(diagLabel);
                diagBox.appendChild(createMelodicZoneDiagramSVG(mappedActive, {
                    getLabel: getCompactLabel,
                    showFingering,
                    zone: activeZone,
                    onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 0.95, noteInfo)
                }));
                layout.appendChild(diagBox);
                g3Output.appendChild(layout);
            } else {
                g3Output.appendChild(layout);
                const zonesGrid = document.createElement('div');
                zonesGrid.className = 'g3-zones-grid';

                FRET_ZONES.forEach(z => {
                    const zMapped = mapPhraseToZone(phraseDefs, z);
                    const zCard = document.createElement('div');
                    zCard.className = `g3-zone-card ${z.value === g3ZoneSelect.value ? 'is-active' : ''}`;
                    zCard.title = 'Clic para escuchar la frase en esta zona';

                    const zTitle = document.createElement('span');
                    zTitle.className = 'g3-zone-title';
                    zTitle.textContent = z.label;
                    zCard.appendChild(zTitle);

                    zCard.appendChild(createMelodicZoneDiagramSVG(zMapped, {
                        getLabel: getCompactLabel,
                        showFingering,
                        zone: z,
                        onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 0.95, noteInfo)
                    }));

                    zCard.addEventListener('click', () => {
                        g3ZoneSelect.value = z.value;
                        playSequence(zMapped, rhythmSelect.value, { loop: false });
                        zonesGrid.querySelectorAll('.g3-zone-card').forEach(c => c.classList.remove('is-active'));
                        zCard.classList.add('is-active');
                    });

                    zonesGrid.appendChild(zCard);
                });

                g3Output.appendChild(zonesGrid);
            }
        };

        const generateGroup3Harmonic = (pairing) => {
            const currentVoicing = triadVoicingSelect.value;
            const chordCount = parseInt(g3ChordCountSelect.value, 10) || 4;
            const pattern = g3HarmonicPatternSelect.value;
            const activeZone = parseZoneStr(g3ZoneSelect.value);
            const tuning = getActiveTuning();
            const inversionNames = ['Fund.', '1ra inv.', '2da inv.'];

            const getInversionNotes = (indices, invIdx) => {
                if (currentVoicing === 'open') {
                    if (invIdx === 0) return indices.map(i => compressedNotes[i]);
                    if (invIdx === 1) return applyInversion(indices, '2', 'open').map(i => compressedNotes[i]);
                    return applyInversion(indices, '1', 'open').map(i => compressedNotes[i]);
                }
                return applyInversion(indices, String(invIdx), 'closed').map(i => compressedNotes[i]);
            };

            const buildChordsForZone = (zone) => {
                const chords = [];
                let prevAvgMidi = null;

                for (let step = 0; step < chordCount; step++) {
                    const useG1 = pattern === 'randomPair'
                        ? (step === 0 ? true : Math.random() < 0.5)
                        : (step % 2 === 0);
                    const groupKey = useG1 ? 'group1' : 'group2';
                    const indices = useG1 ? pairing.group1 : pairing.group2;
                    const family = useG1 ? pairing.family1 : pairing.family2;

                    let chosenInvIdx = step % 3;
                    let chosenVoicing = null;
                    let chosenNotes = null;

                    if (pattern === 'voiceLeading' && prevAvgMidi !== null) {
                        // Pick inversion + voicing with smallest voice-leading jump inside this zone
                        let bestDist = Infinity;
                        [0, 1, 2].forEach(invIdx => {
                            const ord = getInversionNotes(indices, invIdx);
                            const vList = findGuitarVoicings(ord, currentVoicing, { zone });
                            const v = vList[0];
                            if (!v) return;
                            const avgMidi = v.midis.reduce((a, b) => a + b, 0) / v.midis.length;
                            const dist = Math.abs(avgMidi - prevAvgMidi);
                            if (dist < bestDist) {
                                bestDist = dist;
                                chosenInvIdx = invIdx;
                                chosenVoicing = v;
                                chosenNotes = ord;
                            }
                        });
                    } else if (pattern === 'ascending') {
                        chosenInvIdx = Math.floor(step / 2) % 3;
                        chosenNotes = getInversionNotes(indices, chosenInvIdx);
                        chosenVoicing = findGuitarVoicings(chosenNotes, currentVoicing, { zone })[0];
                    } else {
                        chosenInvIdx = Math.floor(Math.random() * 3);
                        chosenNotes = getInversionNotes(indices, chosenInvIdx);
                        chosenVoicing = findGuitarVoicings(chosenNotes, currentVoicing, { zone })[0];
                    }

                    if (!chosenVoicing) {
                        chosenNotes = getInversionNotes(indices, 0);
                        chosenVoicing = findGuitarVoicings(chosenNotes, currentVoicing, { zone })[0];
                    }

                    prevAvgMidi = chosenVoicing.midis.reduce((a, b) => a + b, 0) / chosenVoicing.midis.length;
                    chords.push({
                        step: step + 1,
                        group: groupKey,
                        family,
                        inversionTitle: inversionNames[chosenInvIdx],
                        orderedNotes: chosenNotes,
                        voicing: chosenVoicing
                    });
                }
                return chords;
            };

            const activeChords = buildChordsForZone(activeZone);
            g3GeneratedHarmonic = [];
            g3ExactFretPositions = [];
            activeChords.forEach(c => {
                (c.voicing.notes || []).forEach(n => {
                    if (n.string >= 0 && n.fret >= 0) {
                        g3ExactFretPositions.push({
                            string: n.string,
                            fret: n.fret,
                            note: n.note,
                            group: c.group,
                            finger: c.voicing.fingerMap ? c.voicing.fingerMap[`${n.string}:${n.fret}`] : null
                        });
                    }
                });
            });

            g3Output.innerHTML = '';

            const summary = document.createElement('div');
            summary.className = 'g3-summary-bar';
            summary.innerHTML = `
                <span class="g3-pill">Modo Armónico</span>
                <span class="g3-pill">${tuning.shortName}</span>
                <span class="g3-pill">${g3ShowAllZones ? 'Comparativa 4 Zonas' : activeZone.label}</span>
                <span class="g3-pill">${chordCount} acordes GMC</span>
            `;
            g3Output.appendChild(summary);

            if (!g3ShowAllZones) {
                const strip = document.createElement('div');
                strip.className = 'g3-harmonic-strip';

                activeChords.forEach(c => {
                    const card = document.createElement('div');
                    card.className = 'g3-chord-card';
                    card.title = 'Clic para escuchar este acorde';

                    const hdr = document.createElement('div');
                    hdr.className = 'g3-chord-header';
                    hdr.innerHTML = `
                        <span><span class="group-dot ${c.group === 'group1' ? 'g1' : 'g2'}"></span> #${c.step} ${c.family}</span>
                        <span>${c.inversionTitle}</span>
                    `;
                    card.appendChild(hdr);

                    const sub = document.createElement('div');
                    sub.className = 'g3-chord-sub';
                    sub.textContent = c.orderedNotes.map(getNoteSpelling).join(' – ');
                    card.appendChild(sub);

                    card.appendChild(createChordDiagramSVG(c.voicing, {
                        groupClass: c.group,
                        getLabel: getCompactLabel,
                        showFingering,
                        onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 1.0, noteInfo)
                    }));

                    card.addEventListener('click', () => {
                        playChord(c.voicing.notes);
                    });

                    strip.appendChild(card);
                    g3GeneratedHarmonic.push({ ...c, element: card });
                });

                g3Output.appendChild(strip);
            } else {
                // Show the first 2 chords (G1 + G2 pair) transposed across all 4 zones of the neck!
                const zonesGrid = document.createElement('div');
                zonesGrid.className = 'g3-zones-grid';

                FRET_ZONES.forEach(z => {
                    const zChords = buildChordsForZone(z);
                    const firstChord = zChords[0];
                    const zCard = document.createElement('div');
                    zCard.className = `g3-zone-card ${z.value === g3ZoneSelect.value ? 'is-active' : ''}`;
                    zCard.title = 'Clic para escuchar la progresión en esta zona';

                    const zTitle = document.createElement('span');
                    zTitle.className = 'g3-zone-title';
                    zTitle.textContent = `${z.label} · ${firstChord.family} (${firstChord.inversionTitle})`;
                    zCard.appendChild(zTitle);

                    zCard.appendChild(createChordDiagramSVG(firstChord.voicing, {
                        groupClass: firstChord.group,
                        getLabel: getCompactLabel,
                        showFingering,
                        onNoteClick: (noteInfo, el) => playAndHighlightMidi(noteInfo.midi, el, 1.0, noteInfo)
                    }));

                    const sub = document.createElement('span');
                    sub.className = 'g3-chord-sub';
                    sub.textContent = `${zChords.length} acordes enlazados`;
                    zCard.appendChild(sub);

                    zCard.addEventListener('click', () => {
                        g3ZoneSelect.value = z.value;
                        playChordSequence(zChords, g3HarmonicRhythmSelect.value, { loop: false });
                        zonesGrid.querySelectorAll('.g3-zone-card').forEach(el => el.classList.remove('is-active'));
                        zCard.classList.add('is-active');
                    });

                    zonesGrid.appendChild(zCard);
                });

                g3GeneratedHarmonic = activeChords;
                g3Output.appendChild(zonesGrid);
            }
        };

        const generateGroup3 = () => {
            stopAllSequences();
            if (currentSelectedPairingIndex < 0 || compressedNotes.length !== 6) {
                g3Output.innerHTML = '';
                g3ExactFretPositions = [];
                return;
            }
            const pairing = currentGmcPairings[currentSelectedPairingIndex];
            if (!pairing) return;

            if (g3Mode === 'harmonic') {
                generateGroup3Harmonic(pairing);
            } else {
                generateGroup3Melodic(pairing);
            }

            const checkedRadio = fretboardControls.querySelector('input:checked');
            if (checkedRadio && checkedRadio.value === 'group3') {
                updateFretboardView();
            }
        };

        const playGroup3 = () => {
            if (g3Mode === 'harmonic') {
                playChordSequence(g3GeneratedHarmonic, g3HarmonicRhythmSelect.value, {
                    loop: g3Loop,
                    playStyle: playStyleMode,
                    arpPattern: arpPatternMode
                });
            } else {
                playSequence(g3GeneratedMelodic, rhythmSelect.value, { loop: g3Loop });
            }
        };

        // ==================== EVENT HANDLERS ====================
        const renderAllNotes = () => {
            if (modeSelect.value === 'major') {
                renderScaleMode(currentRootNote, currentScaleType, false);
            } else {
                renderSelectableCustomNotes();
                updateAppCustom();
            }
            if (jazzController) {
                jazzController.refresh();
            }
        };

        const renderApp = (mode) => {
            stopAllSequences();
            selectedCustomNotes = [];
            currentSelectedPairingIndex = -1;

            if (mode === 'major') {
                majorModeSection.classList.remove('hidden');
                customModeSection.classList.add('hidden');
                scaleTypeGroup.classList.remove('hidden');
                keySelectGroup.classList.remove('hidden');
                renderScaleMode(scaleSelect.value, scaleTypeSelect.value, true);
            } else {
                majorModeSection.classList.add('hidden');
                customModeSection.classList.remove('hidden');
                scaleTypeGroup.classList.add('hidden');
                keySelectGroup.classList.add('hidden');
                applyDefaultSpellings('C', 'id01');
                renderSelectableCustomNotes();
                updateAppCustom();
            }
        };

        const handleNoteEnharmonicClick = (note) => {
            const canonicalNote = findCanonicalNote(note);
            const noteObject = NOTES_CHROMATIC.find(n => n.sharp === canonicalNote);
            if (noteObject && noteObject.sharp !== noteObject.flat) {
                noteSpellings[canonicalNote] = getNoteSpelling(note) === noteObject.sharp
                    ? noteObject.flat
                    : noteObject.sharp;
                renderAllNotes();
            }
        };

        const handleCombinationSelection = (event) => {
            const button = event.currentTarget;
            currentSelectedPairingIndex = parseInt(button.dataset.index, 10);
            document.querySelectorAll('.combination-button').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            renderPairing(currentGmcPairings[currentSelectedPairingIndex]);
        };

        // ==================== INITIALIZATION ====================
        const populateDropdowns = () => {
            scaleTypeSelect.innerHTML = '';
            SCALE_SYSTEMS.forEach(sys => {
                const group = document.createElement('optgroup');
                group.label = sys.label;
                sys.keys.forEach(key => {
                    const def = SCALE_TYPES[key];
                    const opt = document.createElement('option');
                    opt.value = key;
                    opt.textContent = `${def.id} ${def.name}`;
                    group.appendChild(opt);
                });
                scaleTypeSelect.appendChild(group);
            });

            scaleSelect.innerHTML = '';
            KEY_OPTIONS.forEach(k => {
                const opt = document.createElement('option');
                opt.value = k.value;
                opt.textContent = k.label;
                scaleSelect.appendChild(opt);
            });
        };

        const init = () => {
            populateDropdowns();
            populateSavedCustomScales();

            const saved = loadSettings();
            if (saved) {
                applyTheme(saved.theme || 'light');
                if (saved.mode) modeSelect.value = saved.mode;
                if (saved.scaleType && SCALE_TYPES[saved.scaleType]) scaleTypeSelect.value = saved.scaleType;
                if (saved.key) scaleSelect.value = saved.key;
                if (saved.tuning) tuningSelect.value = saved.tuning;
                if (saved.voicing) triadVoicingSelect.value = saved.voicing;
                if (saved.labelDisplay) labelDisplaySelect.value = saved.labelDisplay;
                if (saved.visualDisplay && visualDisplaySelect) visualDisplaySelect.value = saved.visualDisplay;
                if (saved.positionsView) positionsViewSelect.value = saved.positionsView;
                if (typeof saved.showFingering === 'boolean') showFingering = saved.showFingering;
                if (saved.playStyle && playStyleSelect) playStyleSelect.value = saved.playStyle;
                if (saved.arpPattern && arpPatternSelect) arpPatternSelect.value = saved.arpPattern;
                if (saved.instrument) instrumentSelect.value = saved.instrument;
                if (saved.bpm) bpmSlider.value = String(saved.bpm);
                if (saved.zone) fretboardZoneSelect.value = saved.zone;
                if (saved.rhythm) rhythmSelect.value = saved.rhythm;
                if (saved.noteCount) noteCountSelect.value = saved.noteCount;
                if (saved.g3Mode) g3Mode = saved.g3Mode;
                if (saved.g3Zone) g3ZoneSelect.value = saved.g3Zone;
            } else {
                applyTheme('light');
            }

            setActiveTuning(tuningSelect.value);
            currentGmcPairings = triadVoicingSelect.value === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS;
            labelDisplayMode = labelDisplaySelect.value;
            visualDisplayMode = visualDisplaySelect ? visualDisplaySelect.value : 'both';
            positionsViewMode = positionsViewSelect.value;
            playStyleMode = playStyleSelect ? playStyleSelect.value : 'plaque';
            arpPatternMode = arpPatternSelect ? arpPatternSelect.value : '123';
            if (arpPatternGroup) {
                arpPatternGroup.classList.toggle('hidden', playStyleMode === 'plaque');
            }
            updateFingeringButtonUI();
            setInstrument(instrumentSelect.value);
            setBpm(bpmSlider.value);
            bpmValue.textContent = `${bpmSlider.value} BPM`;

            // Sync Group 3 mode UI
            const isHarm = g3Mode === 'harmonic';
            g3ModeMelodicBtn.classList.toggle('active-toggle', !isHarm);
            g3ModeHarmonicBtn.classList.toggle('active-toggle', isHarm);
            g3MelodicControls.classList.toggle('hidden', isHarm);
            g3HarmonicControls.classList.toggle('hidden', !isHarm);

            setOnNoteSounded(handleNoteSounded);

            // Global Toolbar Listeners
            modeSelect.addEventListener('change', (e) => {
                currentSelectedPairingIndex = -1;
                renderApp(e.target.value);
                saveSettings();
            });

            scaleTypeSelect.addEventListener('change', (e) => {
                renderScaleMode(scaleSelect.value, e.target.value, true);
                saveSettings();
            });

            scaleSelect.addEventListener('change', (e) => {
                renderScaleMode(e.target.value, scaleTypeSelect.value, true);
                saveSettings();
            });

            tuningSelect.addEventListener('change', (e) => {
                setActiveTuning(e.target.value);
                rebuildMainFretboard();
                renderAllNotes();
                if (jazzController) {
                    jazzController.rebuildFretboard();
                }
                if (studyPlanController) {
                    studyPlanController.refresh();
                }
                saveSettings();
            });

            triadVoicingSelect.addEventListener('change', (e) => {
                currentGmcPairings = e.target.value === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS;
                if (compressedNotes.length === 6) {
                    updateCombinationButtonsAndRenderPairing();
                }
                if (jazzController) jazzController.refresh();
                saveSettings();
            });

            labelDisplaySelect.addEventListener('change', (e) => {
                labelDisplayMode = e.target.value;
                renderAllNotes();
                saveSettings();
            });

            if (visualDisplaySelect) {
                visualDisplaySelect.addEventListener('change', (e) => {
                    visualDisplayMode = e.target.value;
                    if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                        renderPairing(currentGmcPairings[currentSelectedPairingIndex]);
                    }
                    if (jazzController) jazzController.refresh();
                    saveSettings();
                });
            }

            positionsViewSelect.addEventListener('change', (e) => {
                positionsViewMode = e.target.value;
                if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                    renderPairing(currentGmcPairings[currentSelectedPairingIndex]);
                }
                saveSettings();
            });

            fingeringToggleBtn.addEventListener('click', () => {
                showFingering = !showFingering;
                updateFingeringButtonUI();
                if (currentSelectedPairingIndex > -1 && compressedNotes.length === 6) {
                    renderPairing(currentGmcPairings[currentSelectedPairingIndex]);
                } else {
                    updateFretboardView();
                }
                if (jazzController) jazzController.refresh();
                if (studyPlanController) studyPlanController.refresh();
                saveSettings();
            });

            if (playStyleSelect) {
                playStyleSelect.addEventListener('change', (e) => {
                    playStyleMode = e.target.value;
                    if (arpPatternGroup) {
                        arpPatternGroup.classList.toggle('hidden', playStyleMode === 'plaque');
                    }
                    if (jazzController) jazzController.refresh();
                    saveSettings();
                });
            }

            if (arpPatternSelect) {
                arpPatternSelect.addEventListener('change', (e) => {
                    arpPatternMode = e.target.value;
                    if (jazzController) jazzController.refresh();
                    saveSettings();
                });
            }

            instrumentSelect.addEventListener('change', (e) => {
                setInstrument(e.target.value);
                saveSettings();
            });

            bpmSlider.addEventListener('input', (e) => {
                setBpm(e.target.value);
                bpmValue.textContent = `${e.target.value} BPM`;
                saveSettings();
            });

            muteBtn.addEventListener('click', () => {
                isMuted = !isMuted;
                setMuted(isMuted);
                muteBtn.setAttribute('aria-pressed', String(isMuted));
                muteBtn.classList.toggle('btn-muted', isMuted);
                muteBtn.textContent = isMuted ? '🔇 Silenciado' : '🔊 Audio Activo';
            });

            toggleEnharmonicBtn.addEventListener('click', () => {
                usingFlatsGlobally = !usingFlatsGlobally;
                NOTES_CHROMATIC.forEach(note => {
                    noteSpellings[note.sharp] = usingFlatsGlobally ? note.flat : note.sharp;
                });
                updateEnharmonicButtonText();
                renderAllNotes();
            });

            resetBtn.addEventListener('click', () => {
                currentSelectedPairingIndex = -1;
                renderApp(modeSelect.value);
            });

            // Custom scale save/load/delete
            saveCustomScaleBtn.addEventListener('click', () => {
                if (selectedCustomNotes.length !== 7) {
                    selectionMessage.textContent = 'Debes seleccionar exactamente 7 notas antes de guardar.';
                    return;
                }
                const name = (customScaleNameInput.value || '').trim() || `Escala ${selectedCustomNotes[0]}`;
                const list = loadCustomScales();
                list.push({ name, notes: [...selectedCustomNotes] });
                saveCustomScalesList(list);
                customScaleNameInput.value = '';
                populateSavedCustomScales();
                savedCustomScalesSelect.value = String(list.length - 1);
            });

            savedCustomScalesSelect.addEventListener('change', (e) => {
                const idx = parseInt(e.target.value, 10);
                if (Number.isNaN(idx)) return;
                const list = loadCustomScales();
                if (list[idx]) {
                    selectedCustomNotes = [...list[idx].notes];
                    renderSelectableCustomNotes();
                    updateAppCustom();
                }
            });

            deleteCustomScaleBtn.addEventListener('click', () => {
                const idx = parseInt(savedCustomScalesSelect.value, 10);
                if (Number.isNaN(idx)) return;
                const list = loadCustomScales();
                list.splice(idx, 1);
                saveCustomScalesList(list);
                populateSavedCustomScales();
            });

            // Group 3 Listeners
            g3ModeMelodicBtn.addEventListener('click', () => setGroup3Mode('melodic'));
            g3ModeHarmonicBtn.addEventListener('click', () => setGroup3Mode('harmonic'));
            g3ContourSelect.addEventListener('change', generateGroup3);
            noteCountSelect.addEventListener('change', () => {
                generateGroup3();
                saveSettings();
            });
            rhythmSelect.addEventListener('change', saveSettings);
            g3ChordCountSelect.addEventListener('change', generateGroup3);
            g3HarmonicPatternSelect.addEventListener('change', generateGroup3);
            g3ZoneSelect.addEventListener('change', () => {
                generateGroup3();
                saveSettings();
            });
            g3AllZonesBtn.addEventListener('click', () => {
                g3ShowAllZones = !g3ShowAllZones;
                g3AllZonesBtn.setAttribute('aria-pressed', String(g3ShowAllZones));
                g3AllZonesBtn.classList.toggle('active-toggle', g3ShowAllZones);
                generateGroup3();
            });
            shuffleGroup3Btn.addEventListener('click', generateGroup3);
            playGroup3Btn.addEventListener('click', playGroup3);
            g3LoopBtn.addEventListener('click', () => {
                g3Loop = !g3Loop;
                g3LoopBtn.setAttribute('aria-pressed', String(g3Loop));
                g3LoopBtn.classList.toggle('active-toggle', g3Loop);
            });
            stopGroup3Btn.addEventListener('click', stopAllSequences);

            // Fretboard listeners
            fretboardControls.addEventListener('change', updateFretboardView);
            fretboardZoneSelect.addEventListener('change', () => {
                updateFretboardView();
                saveSettings();
            });

            // Initialize Main Fretboard & Explorer
            rebuildMainFretboard();
            renderApp(modeSelect.value);

            // Initialize Jazz Repertoire Controller
            if (GMC.jazzRepertoire && typeof GMC.jazzRepertoire.createController === 'function') {
                jazzController = GMC.jazzRepertoire.createController({
                    getVoicing: () => triadVoicingSelect.value,
                    getShowFingering: () => showFingering,
                    getLabelDisplayMode: () => labelDisplayMode,
                    getVisualDisplayMode: () => visualDisplayMode,
                    getPlayStyle: () => playStyleMode,
                    getArpPattern: () => arpPatternMode,
                    getBpm: () => parseInt(bpmSlider.value, 10) || 110,
                    setBpmExternal: (newBpm) => {
                        bpmSlider.value = String(newBpm);
                        bpmValue.textContent = `${newBpm} BPM`;
                        setBpm(newBpm);
                    },
                    onOpenInExplorer: ({ root, scaleType, pairingIdx }) => {
                        switchTab('explorer');
                        modeSelect.value = 'major';
                        scaleSelect.value = root;
                        scaleTypeSelect.value = scaleType;
                        currentSelectedPairingIndex = typeof pairingIdx === 'number' ? pairingIdx : 0;
                        renderApp('major');
                        saveSettings();
                    }
                });
            }

            // Initialize Study Plan Controller
            if (GMC.studyPlan && typeof GMC.studyPlan.createController === 'function') {
                studyPlanController = GMC.studyPlan.createController({
                    getBpm: () => parseInt(bpmSlider.value, 10) || 100,
                    getShowFingering: () => showFingering,
                    getLabelDisplayMode: () => labelDisplayMode,
                    onPracticeInExplorer: ({ root, scaleType, pairingIdx, voicing, playStyle, arpPattern }) => {
                        if (voicing) {
                            triadVoicingSelect.value = voicing;
                            currentGmcPairings = voicing === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS;
                        }
                        if (playStyle && playStyleSelect) {
                            playStyleSelect.value = playStyle;
                            playStyleMode = playStyle;
                            if (arpPatternGroup) arpPatternGroup.classList.toggle('hidden', playStyle === 'plaque');
                        }
                        if (arpPattern && arpPatternSelect) {
                            arpPatternSelect.value = arpPattern;
                            arpPatternMode = arpPattern;
                        }
                        switchTab('explorer');
                        modeSelect.value = 'major';
                        scaleSelect.value = root;
                        scaleTypeSelect.value = scaleType;
                        currentSelectedPairingIndex = typeof pairingIdx === 'number' ? pairingIdx : 0;
                        renderApp('major');
                        saveSettings();
                    },
                    onApplyInRepertoire: ({ styleId, tuneId, comboMode, voicing, playStyle, arpPattern, zone }) => {
                        if (voicing) {
                            triadVoicingSelect.value = voicing;
                            currentGmcPairings = voicing === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS;
                        }
                        if (playStyle && playStyleSelect) {
                            playStyleSelect.value = playStyle;
                            playStyleMode = playStyle;
                            if (arpPatternGroup) arpPatternGroup.classList.toggle('hidden', playStyle === 'plaque');
                        }
                        if (arpPattern && arpPatternSelect) {
                            arpPatternSelect.value = arpPattern;
                            arpPatternMode = arpPattern;
                        }
                        switchTab('jazz');
                        if (jazzController && typeof jazzController.loadLessonTarget === 'function') {
                            jazzController.loadLessonTarget({ styleId, tuneId, comboMode, zone });
                        }
                        saveSettings();
                    }
                });
            }

            playIntro();
        };

        init();
    });
})(window);
