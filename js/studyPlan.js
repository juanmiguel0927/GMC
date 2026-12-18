(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const STORAGE_KEY = 'gmc_study_progress_v2';

    const RECURRENT_SCALES = [
        { scaleType: 'id01', label: 'Jónico (Mayor)', context: 'Tónica mayor (maj7)' },
        { scaleType: 'id02', label: 'Dórico', context: 'Acorde menor II / Modal (m7)' },
        { scaleType: 'id04', label: 'Lidio', context: 'Tónica o IV grado brillante (maj7#11)' },
        { scaleType: 'id05', label: 'Mixolidio', context: 'Dominante diatónico (7 / 13)' },
        { scaleType: 'id12', label: 'Mix b2b6 (Menor Armónica)', context: 'Dominante hacia menor (7b9b13)' },
        { scaleType: 'id15', label: 'Dórico ♮7 (Menor Melódica)', context: 'Tónica menor moderna (m(maj7))' },
        { scaleType: 'id18', label: 'Mixo #4 (Lidio Dominante)', context: 'Dominante sustituto / Bossa (7#11)' },
        { scaleType: 'id20', label: 'Locrio ♮2', context: 'Semidisminuido moderno (m7b5)' },
        { scaleType: 'id21', label: 'Mixo Alt (Alterada)', context: 'Dominante alterado (7alt)' }
    ];

    const RECURRENT_KEYS = ['C', 'F', 'A#', 'D#', 'G', 'D', 'A'];
    const KEY_DISPLAY = { C: 'Do (C)', F: 'Fa (F)', 'A#': 'Si♭ (B♭)', 'D#': 'Mi♭ (E♭)', G: 'Sol (G)', D: 'Re (D)', A: 'La (A)' };
    const VOICING_POOL = ['closed', 'open', 'mixed'];
    const VOICING_LABELS = { closed: 'Cerrado', open: 'Abierto (Drop-2)', mixed: 'Combinado (Cerrado + Abierto)' };
    const INVERSION_NAMES = ['Fundamental', '1ra inversión', '2da inversión'];
    const EXEC_POOL = [
        { style: 'plaque', pat: '123', label: 'Plaqué (Acorde)' },
        { style: 'arpeggio', pat: '123', label: 'Arpegio 1–2–3' },
        { style: 'arpeggio', pat: '132', label: 'Arpegio 1–3–2' },
        { style: 'arpeggio', pat: '321', label: 'Arpegio 3–2–1' },
        { style: 'combined', pat: 'mix', label: 'Combinado Musical (Plaqué + Arpegio)' }
    ];

    const STUDY_LESSONS = [
        {
            id: 'lesson_01',
            number: 1,
            level: 'Nivel 1 · Fundamentos',
            comboMode: '0',
            comboName: '#1 Triada / Triada',
            title: 'Pares de Tríadas Diatónicas',
            goal: 'Domina la alternancia de 2 tríadas vecinas sin la raíz para proyectar tensiones 9ª, 11ª y 13ª.',
            scalePool: ['id01', 'id02', 'id05'],
            repertoire: { styleId: 'turnarounds_iivi', tuneId: 'iivi_01', section: 'II–V–I Mayor en Do (Compases 1–4)' },
            quiz: {
                question: 'Al aplicar GMC en Do Jónico, ¿qué nota se elimina para formar los pares de tríadas?',
                options: ['La nota raíz (Do)', 'La quinta justa (Sol)', 'La tercera mayor (Mi)'],
                correctIdx: 0,
                explanation: 'GMC comprime la escala de 7 notas a 6 eliminando la raíz, permitiendo dos estructuras de 3 notas sin duplicaciones.'
            }
        },
        {
            id: 'lesson_02',
            number: 2,
            level: 'Nivel 1 · Fundamentos',
            comboMode: '1',
            comboName: '#2 Triada / 7th no 5',
            title: 'Contraste Tríada y Séptima sin 5ª',
            goal: 'Enlaza la estabilidad de una tríada con los tonos guía (1–3–7) de la familia 7th no 5.',
            scalePool: ['id02', 'id05', 'id04'],
            repertoire: { styleId: 'swing_standard', tuneId: 'sw_01', section: 'Autumn Leaves (Compases 1–4)' },
            quiz: {
                question: '¿Qué caracteriza a la estructura "7th no 5" en el sistema GMC?',
                options: ['Contiene fundamental, 3ª y 7ª (tonos guía)', 'Tiene dos cuartas seguidas', 'Agrupa tres notas por segundas'],
                correctIdx: 0,
                explanation: 'La familia 7th no 5 usa 1–3–7, creando un contraste claro frente a la tríada.'
            }
        },
        {
            id: 'lesson_03',
            number: 3,
            level: 'Nivel 1 · Fundamentos',
            comboMode: '2',
            comboName: '#3 Triada / 7th no 3',
            title: 'Tríada y Séptima sin 3ª (Color Abierto)',
            goal: 'Aplica la apertura modal de 7th no 3 (1–5–7) para sonoridades modernas en Bossa y Jazz.',
            scalePool: ['id01', 'id04', 'id02'],
            repertoire: { styleId: 'bossa_nova', tuneId: 'bn_02', section: 'Blue Bossa (Compases 1–4)' },
            quiz: {
                question: '¿Por qué "7th no 3" suena tan moderna y abierta en Bossa Nova y Jazz?',
                options: ['Omite la 3ª dejando espacio armónico entre 1, 5 y 7', 'Porque duplica la fundamental', 'Porque solo sirve en Locrio'],
                correctIdx: 0,
                explanation: 'Omitir la 3ª evita densidad en el registro medio y proyecta un color lírico y abierto.'
            }
        },
        {
            id: 'lesson_04',
            number: 4,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '3',
            comboName: '#4 Sus4 / Sus4',
            title: 'Pares Cuartales y Suspendidos',
            goal: 'Practica comping modal estilo McCoy Tyner y Bill Evans enlazando dos Sus4 por tono y semitono.',
            scalePool: ['id02', 'id05', 'id04'],
            repertoire: { styleId: 'jazz_modal', tuneId: 'md_01', section: 'So What (Compases 1–4 · Re Dórico)' },
            quiz: {
                question: '¿En qué estilo destaca especialmente la combinación #4 (Sus4 / Sus4)?',
                options: ['Jazz Modal (ej. So What, Maiden Voyage)', 'Solo en acordes disminuidos', 'Exclusivamente en tríadas cerradas'],
                correctIdx: 0,
                explanation: 'Los voicings Sus4 generan sonoridad cuartal (4tas superpuestas), sello del Jazz Modal.'
            }
        },
        {
            id: 'lesson_05',
            number: 5,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '4',
            comboName: '#5 Sus4 / 7th no 5',
            title: 'Enlace Sus4 hacia Tonos Guía',
            goal: 'Resuelve la tensión suspendida del Sus4 hacia la definición armónica del 7th no 5 en Jazz Blues.',
            scalePool: ['id05', 'id18', 'id02'],
            repertoire: { styleId: 'jazz_blues', tuneId: 'jb_01', section: 'Jazz Blues en Si♭ (Compases 1–4)' },
            quiz: {
                question: 'Al enlazar Sus4 hacia 7th no 5, ¿qué movimiento buscamos en cada voz?',
                options: ['Nota común, semitono o tono (≤ 1T)', 'Saltar una octava en todas las voces', 'Cambiar de zona en cada compás'],
                correctIdx: 0,
                explanation: 'Movimientos de 0, ½ o 1 tono producen una conducción de voces fluida y profesional.'
            }
        },
        {
            id: 'lesson_06',
            number: 6,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '5',
            comboName: '#6 Sus4 / 7th no 3',
            title: 'Texturas Abiertas (Sus4 / 7th no 3)',
            goal: 'Domina voicings flotantes sobre Lidio y Dominante #11 en Bossa Nova.',
            scalePool: ['id04', 'id18', 'id02'],
            repertoire: { styleId: 'bossa_nova', tuneId: 'bn_01', section: 'The Girl from Ipanema (Compases 1–4)' },
            quiz: {
                question: '¿Qué modo de la Menor Melódica se aplica al acorde II7#11 de Bossa Nova (ej. G7#11)?',
                options: ['Mixo #4 (Lidio Dominante)', 'Frigio', 'Eólico'],
                correctIdx: 0,
                explanation: 'Mixo #4 (ID #18) une 3ª mayor y b7 de dominante con la #11 característica de la Bossa.'
            }
        },
        {
            id: 'lesson_07',
            number: 7,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '6',
            comboName: '#7 Cluster / Cluster',
            title: 'Clusters Cerrados y Drop-2 Abiertos',
            goal: 'Interioriza la tensión de segundas (Clusters) y su apertura en Drop-2 sobre acordes modales.',
            scalePool: ['id02', 'id15', 'id21'],
            repertoire: { styleId: 'jazz_modal', tuneId: 'md_03', section: 'Maiden Voyage (Compases 1–4)' },
            quiz: {
                question: '¿Cómo se obtiene una disposición Abierta (Drop-2) desde una estructura cerrada?',
                options: ['Bajando la 2da voz (intermedia) una octava', 'Subiendo el bajo dos octavas', 'Eliminando la nota más aguda'],
                correctIdx: 0,
                explanation: 'Drop-2 baja una octava la 2da voz, transformando segundas y terceras en quintas, sextas y séptimas.'
            }
        },
        {
            id: 'lesson_08',
            number: 8,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '7',
            comboName: '#8 Cluster / 7th no 5',
            title: 'Resolución de Cluster a Tonos Guía',
            goal: 'Usa la fricción del Cluster como impulso hacia la claridad del 7th no 5 en II–V–I menor.',
            scalePool: ['id20', 'id21', 'id12'],
            repertoire: { styleId: 'turnarounds_iivi', tuneId: 'iivi_08', section: 'II–V–I Menor en Re menor (Compases 1–4)' },
            quiz: {
                question: 'En un II–V–I menor (Em7♭5 → A7alt → Dm7), ¿qué modo moderno se usa en el V7alt?',
                options: ['Mixo Alt (ID #21 · Menor Melódica)', 'Jónico (ID #01)', 'Lidio (ID #04)'],
                correctIdx: 0,
                explanation: 'Mixo Alt aporta b9, #9, b5 y #5 para resolver por semitono hacia la tónica menor.'
            }
        },
        {
            id: 'lesson_09',
            number: 9,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '8',
            comboName: '#9 Cluster / 7th no 3',
            title: 'Fricción Armónica y Apertura en Balada',
            goal: 'Combina tensión cromática y amplitud en acordes de Menor Melódica.',
            scalePool: ['id15', 'id18', 'id21'],
            repertoire: { styleId: 'ballad_modern', tuneId: 'bm_01', section: 'Balada Menor Melódica en Re (Compases 1–4)' },
            quiz: {
                question: '¿Qué escala corresponde a un acorde de tónica menor moderna Dm(maj7)?',
                options: ['Dórico ♮7 (Menor Melódica · ID #15)', 'Locrio (ID #07)', 'Mixolidio (ID #05)'],
                correctIdx: 0,
                explanation: 'Dórico ♮7 une b3 menor con 6ª y 7ª mayores, creando un color moderno expresivo.'
            }
        },
        {
            id: 'lesson_10',
            number: 10,
            level: 'Nivel 4 · Maestría GMC',
            comboMode: '9',
            comboName: '#10 7th no 5 / 7th no 3',
            title: 'Dúo de Séptimas en Bebop',
            goal: 'Alterna las dos familias de séptimas incompletas con agilidad sobre cambios rápidos de Bebop.',
            scalePool: ['id02', 'id21', 'id01'],
            repertoire: { styleId: 'bebop_hardbop', tuneId: 'bp_01', section: 'Confirmation (Compases 1–4)' },
            quiz: {
                question: 'Al combinar 7th no 5 y 7th no 3 en un acorde, ¿cuántas notas de la escala comprimida cubren?',
                options: ['Las 6 notas completas (3 + 3 sin repetir)', 'Solo 4 notas', 'Las 7 notas con la raíz'],
                correctIdx: 0,
                explanation: 'Cada combinación GMC divide las 6 notas de la escala comprimida en dos grupos complementarios de 3.'
            }
        },
        {
            id: 'lesson_11',
            number: 11,
            level: 'Nivel 4 · Integración Final',
            comboMode: 'mix',
            comboName: '✨ Combinada (Todas las 10)',
            title: 'Integración Total: Enlace Óptimo en Repertorio',
            goal: 'Mezcla libremente las 10 combinaciones GMC con enlace óptimo en un estándar de jazz completo.',
            scalePool: ['id01', 'id02', 'id05', 'id18', 'id20', 'id21'],
            repertoire: { styleId: 'swing_standard', tuneId: 'sw_02', section: 'All the Things You Are (Compases 1–4)' },
            quiz: {
                question: '¿Cuál es la mayor ventaja de combinar todas las familias GMC sobre un estándar?',
                options: ['Lograr enlaces de ≤ 1 tono sin saltar de zona en el mástil', 'Tocar siempre las mismas 3 notas', 'Evitar las inversiones'],
                correctIdx: 0,
                explanation: 'Combinar las 10 familias garantiza la conducción de voces más fluida en cualquier progresión.'
            }
        }
    ];

    const LEVELS = [
        { minXp: 0, name: 'Nivel 1 · Aprendiz Modal' },
        { minXp: 150, name: 'Nivel 2 · Explorador de Tríadas' },
        { minXp: 380, name: 'Nivel 3 · Arquitecto de Voicings' },
        { minXp: 700, name: 'Nivel 4 · Improvisador GMC' },
        { minXp: 1050, name: 'Nivel 5 · Maestro de Armonía Moderna' }
    ];

    const BADGES = [
        { id: 'first_lesson', icon: '🌱', title: 'Primera Práctica', desc: 'Completa tu primera lección guiada', check: (p) => countCompletedLessons(p) >= 1 },
        { id: 'three_lessons', icon: '🎸', title: 'Arquitecto GMC', desc: 'Completa 3 lecciones guiadas', check: (p) => countCompletedLessons(p) >= 3 },
        { id: 'quiz_ace', icon: '🧠', title: 'Oído & Teoría', desc: 'Supera 4 retos bonus', check: (p) => countQuizzesPassed(p) >= 4 },
        { id: 'quartal_master', icon: '✨', title: 'Dominio Moderno', desc: 'Completa Sus4 y Clusters (L4–L9)', check: (p) => ['lesson_04', 'lesson_05', 'lesson_06', 'lesson_07', 'lesson_08', 'lesson_09'].every(id => isLessonComplete(p, id)) },
        { id: 'gmc_master', icon: '🏆', title: 'Maestro GMC', desc: 'Completa las 11 lecciones del plan', check: (p) => countCompletedLessons(p) >= STUDY_LESSONS.length }
    ];

    const todayStr = () => new Date().toISOString().slice(0, 10);

    const loadProgress = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    xp: parsed.xp || 0,
                    streak: parsed.streak || 0,
                    lastPracticeDate: parsed.lastPracticeDate || null,
                    lessons: parsed.lessons || {}
                };
            }
        } catch (_) { /* ignore */ }
        return { xp: 0, streak: 0, lastPracticeDate: null, lessons: {} };
    };

    const saveProgress = (prog) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
        } catch (_) { /* ignore */ }
    };

    const getLessonState = (prog, lessonId) => {
        if (!prog.lessons[lessonId]) {
            prog.lessons[lessonId] = { guidedDone: false, quizPassed: false, stagesDone: 0, visitedStages: [1] };
        }
        if (!Array.isArray(prog.lessons[lessonId].visitedStages)) {
            prog.lessons[lessonId].visitedStages = prog.lessons[lessonId].guidedDone ? [1, 2, 3, 4] : [1];
        }
        return prog.lessons[lessonId];
    };

    const isLessonComplete = (prog, lessonId) => Boolean(prog.lessons[lessonId] && prog.lessons[lessonId].guidedDone);
    const countCompletedLessons = (prog) => STUDY_LESSONS.filter(l => isLessonComplete(prog, l.id)).length;
    const countQuizzesPassed = (prog) => STUDY_LESSONS.filter(l => prog.lessons[l.id] && prog.lessons[l.id].quizPassed).length;

    const getLevelForXp = (xp) => {
        let current = LEVELS[0];
        let next = LEVELS[1];
        for (let i = 0; i < LEVELS.length; i++) {
            if (xp >= LEVELS[i].minXp) {
                current = LEVELS[i];
                next = LEVELS[i + 1] || null;
            }
        }
        return { current, next };
    };

    const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const parseZone = (zoneStr) => {
        const parts = (zoneStr || '4-8').split('-').map(Number);
        return parts.length === 2 ? { min: parts[0], max: parts[1] } : { min: 4, max: 8 };
    };

    const createController = (deps) => {
        const {
            getBpm,
            getShowFingering,
            getLabelDisplayMode,
            onPracticeInExplorer,
            onApplyInRepertoire
        } = deps;

        const {
            CLOSED_GMC_PAIRINGS,
            OPEN_GMC_PAIRINGS,
            SCALE_TYPES,
            getActiveTuning
        } = GMC.constants;
        const {
            generateScale,
            getDefaultSpellingsForScale,
            applyInversion,
            findCanonicalNote,
            getIntervalLabel
        } = GMC.theory;
        const { findGuitarVoicings, createChordDiagramSVG } = GMC.chordDiagram;
        const { createStaffSVG, highlightStaffNote } = GMC.notation;
        const {
            playBassNote,
            playMetronomeClick,
            playArpeggio,
            triggerMidiNote,
            stopAllSequences
        } = GMC.audio;
        const { createFretboard, updateFretboard, highlightSoundedNote } = GMC.fretboard;

        const container = document.getElementById('studyPlanView');
        if (!container) return null;

        const FRETBOARD_ID = 'study-guided-fretboard';

        let progress = loadProgress();
        let activeLessonIdx = 0;
        const randomAssignments = {};

        // Guided Automatic Runner State
        let isRunning = false;
        let muteTriads = false;
        let metronomeOn = true;
        let stepTimer = null;
        let queue = [];
        let queueIdx = 0;
        let manualIdx = 0;
        let lastGuidedMidi = null;
        let completionBannerMsg = '';

        const markStageVisited = (lessonId, stageNum) => {
            const st = getLessonState(progress, lessonId);
            if (!st.visitedStages.includes(stageNum)) {
                st.visitedStages.push(stageNum);
                st.visitedStages.sort((a, b) => a - b);
                saveProgress(progress);
            }
            return st;
        };

        const isPlayUnlocked = (lessonId) => {
            const st = getLessonState(progress, lessonId);
            return st.guidedDone || [1, 2, 3, 4].every(n => st.visitedStages.includes(n));
        };

        const updatePlayUnlockUI = () => {
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            const st = getLessonState(progress, activeLesson.id);
            const unlocked = isPlayUnlocked(activeLesson.id);
            const startBtn = document.getElementById('studyStartGuidedBtn');
            if (startBtn && !isRunning) {
                startBtn.disabled = !unlocked;
                startBtn.classList.toggle('is-locked', !unlocked);
                startBtn.textContent = unlocked
                    ? '▶ Iniciar Play Automático (4/4 ✓)'
                    : `🔒 Play Automático (Repasa 4 etapas: ${st.visitedStages.length}/4)`;
            }
            container.querySelectorAll('.guided-stepper-item').forEach(el => {
                const stNum = Number(el.dataset.stage);
                const visited = st.visitedStages.includes(stNum);
                el.classList.toggle('is-visited', visited);
                const base = el.dataset.baseLabel || el.textContent;
                el.textContent = visited ? `${base} ✓` : base;
            });
        };

        const firstIncomplete = STUDY_LESSONS.findIndex(l => !isLessonComplete(progress, l.id));
        if (firstIncomplete >= 0) activeLessonIdx = firstIncomplete;

        const bumpStreakAndXp = (xpGain) => {
            const today = todayStr();
            if (progress.lastPracticeDate !== today) {
                if (progress.lastPracticeDate) {
                    const prev = new Date(progress.lastPracticeDate);
                    const now = new Date(today);
                    const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
                    progress.streak = diffDays === 1 ? (progress.streak + 1) : 1;
                } else {
                    progress.streak = 1;
                }
                progress.lastPracticeDate = today;
            }
            progress.xp += xpGain;
            saveProgress(progress);
        };

        const getAssignment = (lesson, forceNew = false) => {
            if (!forceNew && randomAssignments[lesson.id]) return randomAssignments[lesson.id];
            const scaleType = pickRandom(lesson.scalePool);
            const scaleMeta = RECURRENT_SCALES.find(s => s.scaleType === scaleType) || RECURRENT_SCALES[0];
            const rootKey = pickRandom(RECURRENT_KEYS);
            const voicing = pickRandom(VOICING_POOL);
            const exec = pickRandom(EXEC_POOL);
            const zone = pickRandom(['0-4', '4-8', '7-11', '10-15']);

            const assignment = {
                scaleType,
                scaleLabel: scaleMeta.label,
                scaleContext: scaleMeta.context,
                rootKey,
                keyLabel: KEY_DISPLAY[rootKey] || rootKey,
                voicing,
                voicingLabel: VOICING_LABELS[voicing],
                exec,
                zone
            };
            randomAssignments[lesson.id] = assignment;
            return assignment;
        };

        const getInversionNotes = (compressed, indices, invIdx, voicingMode) => {
            if (voicingMode === 'open') {
                if (invIdx === 0) return indices.map(i => compressed[i]);
                if (invIdx === 1) return applyInversion(indices, '2', 'open').map(i => compressed[i]);
                return applyInversion(indices, '1', 'open').map(i => compressed[i]);
            }
            return applyInversion(indices, String(invIdx), 'closed').map(i => compressed[i]);
        };

        const pickBestVoicingAcrossInversions = (compressed, indices, voicingMode, zoneRange, prevMidis) => {
            let best = null;
            let bestScore = Infinity;
            let bestInvIdx = 0;

            [0, 1, 2].forEach(invIdx => {
                const ord = getInversionNotes(compressed, indices, invIdx, voicingMode);
                const vList = findGuitarVoicings(ord, voicingMode, { zone: zoneRange });
                (vList || []).slice(0, 4).forEach(v => {
                    if (!v || !v.midis || v.midis.length !== 3) return;
                    let score = (v.score || 0) * 0.08;
                    if (prevMidis) {
                        for (let i = 0; i < 3; i++) {
                            const d = Math.abs(v.midis[i] - prevMidis[i]);
                            score += d === 0 ? 0.5 : (d <= 2 ? d * 1.2 : 9 + d * 3);
                        }
                    }
                    if (score < bestScore) {
                        bestScore = score;
                        best = v;
                        bestInvIdx = invIdx;
                    }
                });
            });

            if (!best) return null;
            return { voicing: best, invIdx: bestInvIdx, invLabel: INVERSION_NAMES[bestInvIdx] };
        };

        /**
         * Builds a 100% cohesive 4-stage guided practice queue where Stages 1, 2, and 3
         * practice the EXACT same voicings (across all tones/chords of the tune) that are
         * then applied in Stage 4 (Repertorio Real) — zero new shapes or surprises!
         */
        const buildGuidedQueue = (lesson, assign) => {
            const pIdx = lesson.comboMode === 'mix' ? 0 : Math.max(0, Math.min(9, parseInt(lesson.comboMode, 10) || 0));
            const zoneRange = parseZone(assign.zone);
            const styles = (GMC.jazzData && GMC.jazzData.JAZZ_STYLES) || [];
            const stObj = styles.find(s => s.id === lesson.repertoire.styleId) || styles[0];
            const tuneObj = stObj && (stObj.tunes.find(t => t.id === lesson.repertoire.tuneId) || stObj.tunes[0]);
            const targetBars = (tuneObj && Array.isArray(tuneObj.bars)) ? tuneObj.bars.slice(0, 4) : [];

            // 1) Solve the EXACT linked G1 & G2 voicings for the 4 repertoire bars FIRST
            const solvedBars = [];
            let prevMidis = null;

            targetBars.forEach((bar, bIdx) => {
                const bScale = generateScale(bar.root, bar.scaleType);
                const bComp = bScale.slice(1);
                const { spellings: bSpell } = getDefaultSpellingsForScale(bar.root, bar.scaleType);
                const bGetSpell = (n) => bSpell[findCanonicalNote(n)] || n;
                const barPairIdx = lesson.comboMode === 'mix' ? (bIdx % 4) : pIdx;
                const barPairing = (assign.voicing === 'open' ? OPEN_GMC_PAIRINGS : CLOSED_GMC_PAIRINGS)[barPairIdx];

                const g1Res = pickBestVoicingAcrossInversions(bComp, barPairing.group1, assign.voicing, zoneRange, prevMidis);
                if (!g1Res) return;
                prevMidis = g1Res.voicing.midis;

                const g2Res = pickBestVoicingAcrossInversions(bComp, barPairing.group2, assign.voicing, zoneRange, prevMidis);
                if (!g2Res) return;
                prevMidis = g2Res.voicing.midis;

                solvedBars.push({
                    bar,
                    bIdx,
                    getSpelling: bGetSpell,
                    barPairIdx,
                    pairing: barPairing,
                    comboText: `#${barPairIdx + 1} ${barPairing.family1} / ${barPairing.family2}`,
                    g1: g1Res,
                    g2: g2Res
                });
            });

            // 2) Deduplicate identical (symbol + G1 key + G2 key) bars for Stages 1, 2, 3
            const uniqueSolved = [];
            const seenSig = new Set();
            solvedBars.forEach(sb => {
                const sig = `${sb.bar.symbol}|${sb.g1.voicing.key}|${sb.g2.voicing.key}`;
                if (!seenSig.has(sig)) {
                    seenSig.add(sig);
                    uniqueSolved.push(sb);
                }
            });

            const steps = [];

            // Stage 1: Acorde A (G1) — 1st chord of the GMC complementary pair for each chord in the tune
            uniqueSolved.forEach(sb => {
                const notesStr = sb.g1.voicing.notes.map(n => sb.getSpelling(n.note)).join('–');
                steps.push({
                    stage: 1,
                    stageLabel: 'Etapa 1/4 · Acorde A (G1) de cada compás',
                    coachText: `Par GMC de ${sb.bar.symbol} — 1er acorde (G1: ${sb.pairing.family1}, ${sb.g1.invLabel}: ${notesStr})`,
                    chipLabel: `${sb.bar.symbol} · G1`,
                    chordSymbol: sb.bar.symbol,
                    groupKey: 'group1',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g1.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 4,
                    comboText: sb.comboText
                });
            });

            // Stage 2: Acorde B (G2) — 2nd chord of the GMC complementary pair for each chord in the tune
            uniqueSolved.forEach(sb => {
                const notesStr = sb.g2.voicing.notes.map(n => sb.getSpelling(n.note)).join('–');
                steps.push({
                    stage: 2,
                    stageLabel: 'Etapa 2/4 · Acorde B (G2) de cada compás',
                    coachText: `Par GMC de ${sb.bar.symbol} — 2do acorde (G2: ${sb.pairing.family2}, ${sb.g2.invLabel}: ${notesStr})`,
                    chipLabel: `${sb.bar.symbol} · G2`,
                    chordSymbol: sb.bar.symbol,
                    groupKey: 'group2',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g2.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 4,
                    comboText: sb.comboText
                });
            });

            // Stage 3: Enlace G1 ↔ G2 — linking the EXACT same G1 -> G2 voicings on each chord of the tune
            uniqueSolved.forEach(sb => {
                const g1Notes = sb.g1.voicing.notes.map(n => sb.getSpelling(n.note)).join('–');
                const g2Notes = sb.g2.voicing.notes.map(n => sb.getSpelling(n.note)).join('–');
                steps.push({
                    stage: 3,
                    stageLabel: 'Etapa 3/4 · Enlace G1 → G2 por Acorde',
                    coachText: `Enlaza ${sb.bar.symbol}: G1 (${g1Notes}) hacia G2 en la misma zona`,
                    chipLabel: `${sb.bar.symbol} · G1`,
                    chordSymbol: sb.bar.symbol,
                    groupKey: 'group1',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g1.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 2,
                    comboText: sb.comboText
                });
                steps.push({
                    stage: 3,
                    stageLabel: 'Etapa 3/4 · Enlace G1 → G2 por Acorde',
                    coachText: `Resuelve ${sb.bar.symbol} en G2 (${g2Notes}) preparando el siguiente acorde`,
                    chipLabel: `${sb.bar.symbol} · G2`,
                    chordSymbol: sb.bar.symbol,
                    groupKey: 'group2',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g2.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 2,
                    comboText: sb.comboText
                });
            });

            // Stage 4: Aplicación Completa en el Repertorio (Compases 1–4 con los MISMOS voicings!)
            solvedBars.forEach(sb => {
                steps.push({
                    stage: 4,
                    stageLabel: `Etapa 4/4 · Repertorio: ${tuneObj ? tuneObj.title : lesson.repertoire.section}`,
                    coachText: `Compás ${sb.bIdx + 1}: ${sb.bar.symbol} — toca tu G1 (${sb.pairing.family1}) ya practicado`,
                    chipLabel: `C.${sb.bIdx + 1} ${sb.bar.symbol} G1`,
                    chordSymbol: `C.${sb.bIdx + 1}: ${sb.bar.symbol}`,
                    groupKey: 'group1',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g1.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 2,
                    barIdx: sb.bIdx,
                    tuneBars: targetBars,
                    comboText: sb.comboText
                });
                steps.push({
                    stage: 4,
                    stageLabel: `Etapa 4/4 · Repertorio: ${tuneObj ? tuneObj.title : lesson.repertoire.section}`,
                    coachText: `Compás ${sb.bIdx + 1}: ${sb.bar.symbol} — enlaza con tu G2 (${sb.pairing.family2}) ya practicado`,
                    chipLabel: `C.${sb.bIdx + 1} ${sb.bar.symbol} G2`,
                    chordSymbol: `C.${sb.bIdx + 1}: ${sb.bar.symbol}`,
                    groupKey: 'group2',
                    bassMidi: sb.bar.bassMidi,
                    voicing: sb.g2.voicing,
                    getSpelling: sb.getSpelling,
                    root: sb.bar.root,
                    scaleType: sb.bar.scaleType,
                    beats: 2,
                    barIdx: sb.bIdx,
                    tuneBars: targetBars,
                    comboText: sb.comboText
                });
            });

            return steps;
        };

        const stopGuided = () => {
            isRunning = false;
            lastGuidedMidi = null;
            if (stepTimer) {
                clearTimeout(stepTimer);
                stepTimer = null;
            }
            stopAllSequences();
            const startBtn = document.getElementById('studyStartGuidedBtn');
            if (startBtn) {
                startBtn.classList.remove('active-toggle');
            }
            updatePlayUnlockUI();
        };

        const auditionSingleStep = (step, stepIdx) => {
            if (!step) return;
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            const assign = getAssignment(activeLesson, false);
            const stageEl = document.getElementById('studyLiveStageBox');
            const windowMs = 950;

            stopAllSequences();
            playBassNote(step.bassMidi, 0.95);

            const useArp = assign.exec.style === 'arpeggio';
            if (useArp) {
                playArpeggio(step.voicing.notes, [], {
                    pattern: assign.exec.pat,
                    stepIdx,
                    stepMs: 280,
                    stopPrevious: true,
                    silent: muteTriads,
                    onEachNote: (info) => {
                        highlightSoundedNote(FRETBOARD_ID, { ...info, durationMs: info.durationMs });
                        highlightStaffNote(info.midi, info.durationMs, stageEl, info.stepNum);
                    }
                });
            } else {
                step.voicing.notes.forEach((n, i) => {
                    if (!muteTriads) triggerMidiNote(n.midi, 0.95, i * 0.024);
                    highlightSoundedNote(FRETBOARD_ID, { ...n, durationMs: windowMs });
                    highlightStaffNote(n.midi, windowMs, stageEl, null);
                });
            }
        };

        const renderLiveStep = (step, stepIndex, totalSteps, allSteps = queue) => {
            const stageEl = document.getElementById('studyLiveStageBox');
            if (!stageEl || !step) return;

            manualIdx = stepIndex;
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            markStageVisited(activeLesson.id, step.stage);
            updatePlayUnlockUI();

            const showFingering = typeof getShowFingering === 'function' ? getShowFingering() : false;
            const labelMode = typeof getLabelDisplayMode === 'function' ? getLabelDisplayMode() : 'notes';
            const tuning = getActiveTuning();
            const getLabel = (n) => labelMode === 'intervals'
                ? (getIntervalLabel(n, step.root, step.scaleType) || step.getSpelling(n))
                : step.getSpelling(n);

            const pct = Math.round(((stepIndex + 1) / totalSteps) * 100);
            const scaleDef = SCALE_TYPES[step.scaleType] || SCALE_TYPES.id01;

            // Update stepper highlight
            container.querySelectorAll('.guided-stepper-item').forEach(el => {
                const stNum = Number(el.dataset.stage);
                el.classList.toggle('is-active', stNum === step.stage);
            });

            // Collect all items belonging to this stage for quick manual jumping
            const stageItems = (allSteps || []).map((s, idx) => ({ s, idx })).filter(x => x.s.stage === step.stage);
            const posInStage = Math.max(0, stageItems.findIndex(x => x.idx === stepIndex));

            const getItemChipLabel = (s, i) => s.chipLabel || `${i + 1}. ${s.chordSymbol}`;

            stageEl.innerHTML = `
                <div class="guided-live-banner">
                    <div class="guided-banner-top">
                        <span class="step-badge">${step.stageLabel}</span>
                        <span class="system-badge">${step.comboText} · ${step.chordSymbol} (${scaleDef.name})</span>
                    </div>
                    <p class="guided-coach-text">🎙️ ${step.coachText}</p>
                    <div class="study-progress-track" style="height:6px;margin:0.35rem 0 0;">
                        <div class="study-progress-fill" style="width:${pct}%"></div>
                    </div>
                </div>

                <!-- Navegación manual pausada por cada tríada/item de la etapa -->
                <div class="guided-manual-nav">
                    <button id="studyPrevItemBtn" type="button" class="btn btn-secondary btn-sm">◀ Anterior</button>
                    <button id="studyHearItemBtn" type="button" class="btn btn-play btn-sm">♫ Escuchar (${posInStage + 1}/${stageItems.length})</button>
                    <button id="studyNextItemBtn" type="button" class="btn btn-secondary btn-sm">Siguiente ▶</button>
                </div>

                <div class="guided-stage-chips">
                    ${stageItems.map((x, i) => `
                        <button type="button" class="guided-item-chip ${x.idx === stepIndex ? 'is-active' : ''}" data-step-idx="${x.idx}">
                            ${getItemChipLabel(x.s, i)}
                        </button>
                    `).join('')}
                </div>

                <div class="guided-visuals-row" id="studyGuidedVisuals"></div>
            `;

            // Bind manual step controls (works cleanly without Play!)
            const prevBtn = document.getElementById('studyPrevItemBtn');
            const nextBtn = document.getElementById('studyNextItemBtn');
            const hearBtn = document.getElementById('studyHearItemBtn');
            if (prevBtn) {
                prevBtn.addEventListener('click', () => {
                    if (isRunning) stopGuided();
                    const prevIdx = (stepIndex - 1 + allSteps.length) % allSteps.length;
                    renderLiveStep(allSteps[prevIdx], prevIdx, allSteps.length, allSteps);
                    auditionSingleStep(allSteps[prevIdx], prevIdx);
                });
            }
            if (nextBtn) {
                nextBtn.addEventListener('click', () => {
                    if (isRunning) stopGuided();
                    const nextIdx = (stepIndex + 1) % allSteps.length;
                    renderLiveStep(allSteps[nextIdx], nextIdx, allSteps.length, allSteps);
                    auditionSingleStep(allSteps[nextIdx], nextIdx);
                });
            }
            if (hearBtn) {
                hearBtn.addEventListener('click', () => {
                    if (isRunning) stopGuided();
                    auditionSingleStep(step, stepIndex);
                });
            }
            stageEl.querySelectorAll('.guided-item-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    if (isRunning) stopGuided();
                    const idx = parseInt(chip.dataset.stepIdx, 10) || 0;
                    renderLiveStep(allSteps[idx], idx, allSteps.length, allSteps);
                    auditionSingleStep(allSteps[idx], idx);
                });
            });

            const visualsEl = document.getElementById('studyGuidedVisuals');
            if (visualsEl) {
                const diagWrap = document.createElement('div');
                diagWrap.className = 'visual-box';
                diagWrap.innerHTML = `<span class="visual-box-label">${tuning.shortName} · ${step.groupKey === 'group1' ? 'Grupo 1' : 'Grupo 2'}</span>`;
                diagWrap.appendChild(createChordDiagramSVG(step.voicing, {
                    groupClass: step.groupKey,
                    getLabel,
                    showFingering
                }));

                const staffWrap = document.createElement('div');
                staffWrap.className = 'visual-box';
                staffWrap.innerHTML = `<span class="visual-box-label">Partitura (${tuning.clefLabel})</span>`;
                staffWrap.appendChild(createStaffSVG(step.voicing.notes, {
                    groupClass: step.groupKey,
                    getNoteSpelling: step.getSpelling
                }));

                visualsEl.appendChild(diagWrap);
                visualsEl.appendChild(staffWrap);
            }

            // Update guided fretboard showing ONLY exact sounding frets!
            const fingerMap = step.voicing.fingerMap || {};
            const exactPositions = (step.voicing.notes || [])
                .filter(n => n.string >= 0 && n.fret >= 0)
                .map(n => ({
                    string: n.string,
                    fret: n.fret,
                    note: n.note,
                    group: step.groupKey,
                    finger: fingerMap[`${n.string}:${n.fret}`] || (n.fret === 0 ? '0' : null)
                }));

            updateFretboard(FRETBOARD_ID, {
                rootNote: null,
                scaleNotes: exactPositions.map(p => p.note),
                getLabel,
                zone: 'all',
                exactPositions,
                showFingering
            });
        };

        const runNextQueueStep = () => {
            if (!isRunning) return;
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            const assign = getAssignment(activeLesson, false);

            if (queueIdx >= queue.length) {
                // Lesson automatically completed!
                stopGuided();
                const st = getLessonState(progress, activeLesson.id);
                const firstTime = !st.guidedDone;
                st.guidedDone = true;
                st.stagesDone = 4;
                if (firstTime) {
                    bumpStreakAndXp(100);
                    completionBannerMsg = `🎉 ¡Lección ${activeLesson.number} (${activeLesson.comboName}) completada automáticamente! +100 XP`;
                } else {
                    bumpStreakAndXp(25);
                    completionBannerMsg = `🔥 ¡Práctica de repaso completada! +25 XP`;
                }
                render();
                return;
            }

            const step = queue[queueIdx];
            const bpm = typeof getBpm === 'function' ? getBpm() : 100;
            const quarterMs = (60 / bpm) * 1000;
            const stepWindowMs = quarterMs * step.beats;

            renderLiveStep(step, queueIdx, queue.length, queue);

            if (metronomeOn) playMetronomeClick(true);
            playBassNote(step.bassMidi, (stepWindowMs / 1000) * 0.95);

            const stageEl = document.getElementById('studyLiveStageBox');
            const useArp = assign.exec.style === 'arpeggio' || (assign.exec.style === 'combined' && (queueIdx % 2 === 1));

            if (useArp) {
                const res = playArpeggio(step.voicing.notes, [], {
                    pattern: assign.exec.pat,
                    stepIdx: queueIdx,
                    lastMidi: lastGuidedMidi,
                    stepMs: Math.max(120, stepWindowMs / 3.2),
                    stopPrevious: true,
                    silent: muteTriads,
                    onEachNote: (info) => {
                        highlightSoundedNote(FRETBOARD_ID, {
                            midi: info.midi,
                            string: info.string,
                            fret: info.fret,
                            durationMs: info.durationMs
                        });
                        highlightStaffNote(info.midi, info.durationMs, stageEl, info.stepNum);
                    }
                });
                if (res && typeof res.endMidi === 'number') lastGuidedMidi = res.endMidi;
            } else {
                step.voicing.notes.forEach((n, i) => {
                    if (!muteTriads) {
                        triggerMidiNote(n.midi, (stepWindowMs / 1000) * 0.9, i * 0.024);
                    }
                    highlightSoundedNote(FRETBOARD_ID, { ...n, durationMs: stepWindowMs * 0.88 });
                    highlightStaffNote(n.midi, stepWindowMs * 0.88, stageEl, null);
                });
                if (step.voicing.notes.length > 0) {
                    lastGuidedMidi = step.voicing.notes[step.voicing.notes.length - 1].midi;
                }
            }

            queueIdx++;
            stepTimer = setTimeout(runNextQueueStep, stepWindowMs);
        };

        const startGuided = () => {
            if (isRunning) {
                stopGuided();
                return;
            }
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            if (!isPlayUnlocked(activeLesson.id)) {
                return;
            }
            completionBannerMsg = '';
            const assign = getAssignment(activeLesson, false);
            queue = buildGuidedQueue(activeLesson, assign);
            queueIdx = 0;
            lastGuidedMidi = null;
            isRunning = true;

            const startBtn = document.getElementById('studyStartGuidedBtn');
            if (startBtn) {
                startBtn.textContent = '⏸ Pausar Play Automático';
                startBtn.classList.add('active-toggle');
            }
            runNextQueueStep();
        };

        const skipToNextStage = () => {
            if (!isRunning || queue.length === 0) return;
            const currentStage = queue[Math.max(0, queueIdx - 1)] ? queue[Math.max(0, queueIdx - 1)].stage : 1;
            const nextIdx = queue.findIndex(s => s.stage > currentStage);
            if (stepTimer) clearTimeout(stepTimer);
            stopAllSequences();
            queueIdx = nextIdx >= 0 ? nextIdx : queue.length;
            runNextQueueStep();
        };

        const render = () => {
            const completedCount = countCompletedLessons(progress);
            const pct = Math.round((completedCount / STUDY_LESSONS.length) * 100);
            const { current: lvl, next: nextLvl } = getLevelForXp(progress.xp);
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            const lState = getLessonState(progress, activeLesson.id);
            const assign = getAssignment(activeLesson, false);
            const previewQueue = buildGuidedQueue(activeLesson, assign);
            queue = previewQueue;
            const unlocked = isPlayUnlocked(activeLesson.id);
            const lessonChordsList = [...new Set(previewQueue.filter(s => s.stage === 1).map(s => s.chordSymbol))].join(' → ');

            container.innerHTML = `
                <!-- Gamificación y Seguimiento -->
                <div class="step-card study-gamify-card">
                    <div class="study-gamify-top">
                        <div class="study-level-block">
                            <span class="step-badge">${lvl.name}</span>
                            <h2 class="step-title">Entrenador Guiado GMC (Automático)</h2>
                        </div>
                        <div class="study-stats-row">
                            <span class="study-stat-pill xp-pill">⭐ ${progress.xp} XP</span>
                            <span class="study-stat-pill streak-pill">🔥 Racha: ${progress.streak}d</span>
                            <span class="study-stat-pill pct-pill">📊 ${completedCount}/${STUDY_LESSONS.length} (${pct}%)</span>
                        </div>
                    </div>
                    <div class="study-progress-track"><div class="study-progress-fill" style="width:${pct}%"></div></div>
                    <p class="study-next-level-hint">
                        ${nextLvl ? `Faltan <strong>${Math.max(0, nextLvl.minXp - progress.xp)} XP</strong> para <em>${nextLvl.name}</em>.` : '🏆 ¡Nivel máximo de Maestría GMC alcanzado!'}
                    </p>
                    <div class="study-badges-row">
                        ${BADGES.map(b => `<span class="study-badge-chip ${b.check(progress) ? 'is-unlocked' : ''}" title="${b.desc}">${b.icon} ${b.title}</span>`).join('')}
                    </div>
                </div>

                <!-- Ruta de 11 Lecciones -->
                <div class="step-card jazz-compact-card">
                    <div class="study-map-header">
                        <h3 class="step-title">Ruta Sistematizada (10 Combinaciones + Integración)</h3>
                        <button id="studyResetProgressBtn" type="button" class="btn btn-secondary btn-sm">↺ Reiniciar</button>
                    </div>
                    <div class="jazz-horizontal-strip study-lesson-strip">
                        ${STUDY_LESSONS.map((l, idx) => {
                            const done = isLessonComplete(progress, l.id);
                            return `
                                <button type="button" class="study-lesson-pill ${idx === activeLessonIdx ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-lesson-idx="${idx}">
                                    <span class="study-pill-num">Lección ${l.number} ${done ? '✅' : ''}</span>
                                    <span class="study-pill-name">${l.comboName}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Estudio Guiado Automático Paso a Paso -->
                <div class="step-card study-active-lesson">
                    <div class="study-lesson-header">
                        <div>
                            <span class="step-badge">${activeLesson.level} · ${activeLesson.comboName}</span>
                            <h3 class="step-title" style="margin-top:0.3rem;">Lección ${activeLesson.number}: ${activeLesson.title}</h3>
                            <p class="step-desc" style="margin-bottom:0;">${activeLesson.goal}</p>
                        </div>
                        <button id="studyRandomizeBtn" type="button" class="btn btn-secondary btn-sm">🎲 Nueva Práctica Aleatoria</button>
                    </div>

                    ${completionBannerMsg ? `
                        <div class="guided-complete-banner">
                            <span>${completionBannerMsg}</span>
                            ${activeLessonIdx < STUDY_LESSONS.length - 1 ? `<button id="studyNextLessonBtn" type="button" class="btn btn-primary btn-sm">⏭ Siguiente Lección (${activeLesson.number + 1})</button>` : ''}
                        </div>
                    ` : ''}

                    <div class="study-assignment-box">
                        <div class="study-assign-pills">
                            <span class="g3-pill">Tema: <strong>${activeLesson.repertoire.section}</strong></span>
                            <span class="g3-pill">Acordes (mismas tríadas en 1–4): <strong>${lessonChordsList}</strong></span>
                            <span class="g3-pill">Voicing: <strong>${assign.voicingLabel}</strong></span>
                            <span class="g3-pill">Ejecución: <strong>${assign.exec.label}</strong></span>
                            <span class="g3-pill">Zona: <strong>Trastes ${assign.zone}</strong></span>
                        </div>
                    </div>

                    <!-- Stepper interactivo de las 4 Etapas (clic para repasar pausadamente) -->
                    <div class="guided-stepper" role="tablist" aria-label="Etapas de la lección">
                        <button type="button" class="guided-stepper-item is-active" data-stage="1" data-base-label="1. Acorde A (G1)">1. Acorde A (G1)</button>
                        <button type="button" class="guided-stepper-item" data-stage="2" data-base-label="2. Acorde B (G2)">2. Acorde B (G2)</button>
                        <button type="button" class="guided-stepper-item" data-stage="3" data-base-label="3. Par (G1+G2)">3. Par (G1+G2)</button>
                        <button type="button" class="guided-stepper-item" data-stage="4" data-base-label="4. Repertorio">4. Repertorio</button>
                    </div>

                    <!-- Controles de Práctica Automática (Play se desbloquea al repasar las 4 etapas) -->
                    <div class="guided-transport-bar">
                        <button id="studyStartGuidedBtn" type="button" class="btn btn-play btn-sm ${unlocked ? '' : 'is-locked'}" ${unlocked ? '' : 'disabled'} title="Repasa primero las 4 etapas (1–4) para desbloquear el Play automático">
                            ${unlocked ? '▶ Iniciar Play Automático (4/4 ✓)' : `🔒 Play Automático (Repasa 4 etapas: ${lState.visitedStages.length}/4)`}
                        </button>
                        <button id="studyStopGuidedBtn" type="button" class="btn btn-secondary btn-sm">■ Detener</button>
                        <button id="studyMuteTriadsBtn" type="button" class="btn btn-secondary btn-sm ${muteTriads ? 'btn-muted' : ''}">${muteTriads ? '🔇 Solo Bajo' : '🎸 Tríadas: On'}</button>
                        <button id="studyMetroBtn" type="button" class="btn btn-secondary btn-sm ${metronomeOn ? 'active-toggle' : ''}">🥁</button>
                        <button id="studyOpenRepBtn" type="button" class="btn btn-primary btn-sm">🎷 Ver Tema Completo</button>
                        <button id="studyOpenExpBtn" type="button" class="btn btn-secondary btn-sm">🔬 Explorador</button>
                    </div>

                    <!-- Escenario en Vivo (Diagrama + Partitura + Progreso) -->
                    <div id="studyLiveStageBox" class="guided-live-stage"></div>

                    <!-- Mástil Guiado en Tiempo Real -->
                    <div id="${FRETBOARD_ID}" class="visualizer-container" style="margin-top:0.65rem;"></div>

                    <!-- Reto Bonus de Conocimiento (+35 XP) -->
                    <div class="study-step-box ${lState.quizPassed ? 'is-done' : ''}" style="margin-top:0.85rem;">
                        <div class="study-step-top">
                            <span class="study-step-num">🧠 Reto Bonus de Conocimiento · +35 XP</span>
                            <span class="study-step-check">${lState.quizPassed ? '✅ Superado' : '⏳ Opcional'}</span>
                        </div>
                        <p class="study-quiz-q">${activeLesson.quiz.question}</p>
                        <div class="study-quiz-options">
                            ${activeLesson.quiz.options.map((opt, oIdx) => `
                                <button type="button" class="btn btn-secondary btn-sm study-quiz-opt" data-opt-idx="${oIdx}">${opt}</button>
                            `).join('')}
                        </div>
                        <p id="studyQuizFeedback" class="study-quiz-feedback">${lState.quizPassed ? `✅ ${activeLesson.quiz.explanation}` : ''}</p>
                    </div>
                </div>
            `;

            // Initialize guided fretboard & preview Step 1
            createFretboard(FRETBOARD_ID, 15, (midi, el, posMeta) => {
                GMC.audio.playAndHighlightMidi(midi, el, 1.0, posMeta);
                highlightSoundedNote(FRETBOARD_ID, { midi, ...posMeta, durationMs: 700 });
            });
            if (previewQueue.length > 0) {
                const startIdx = Math.min(manualIdx, previewQueue.length - 1);
                renderLiveStep(previewQueue[startIdx], startIdx, previewQueue.length, previewQueue);
            }

            // Clickable 4-stage stepper: jump straight to Stage 1, 2, 3, or 4 in paused manual study mode!
            container.querySelectorAll('.guided-stepper-item').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (isRunning) stopGuided();
                    const targetStage = Number(btn.dataset.stage) || 1;
                    const firstOfStage = previewQueue.findIndex(s => s.stage === targetStage);
                    if (firstOfStage >= 0) {
                        renderLiveStep(previewQueue[firstOfStage], firstOfStage, previewQueue.length, previewQueue);
                        auditionSingleStep(previewQueue[firstOfStage], firstOfStage);
                    }
                });
            });

            // Wire Events
            container.querySelectorAll('.study-lesson-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    stopGuided();
                    completionBannerMsg = '';
                    manualIdx = 0;
                    activeLessonIdx = parseInt(btn.dataset.lessonIdx, 10) || 0;
                    render();
                });
            });

            const randBtn = document.getElementById('studyRandomizeBtn');
            if (randBtn) {
                randBtn.addEventListener('click', () => {
                    stopGuided();
                    getAssignment(activeLesson, true);
                    render();
                });
            }

            const startBtn = document.getElementById('studyStartGuidedBtn');
            if (startBtn) startBtn.addEventListener('click', startGuided);

            const stopBtn = document.getElementById('studyStopGuidedBtn');
            if (stopBtn) stopBtn.addEventListener('click', stopGuided);

            const skipBtn = document.getElementById('studySkipStageBtn');
            if (skipBtn) skipBtn.addEventListener('click', skipToNextStage);

            const muteBtn = document.getElementById('studyMuteTriadsBtn');
            if (muteBtn) {
                muteBtn.addEventListener('click', () => {
                    muteTriads = !muteTriads;
                    muteBtn.classList.toggle('btn-muted', muteTriads);
                    muteBtn.textContent = muteTriads ? '🔇 Solo Bajo' : '🎸 Tríadas: On';
                });
            }

            const metroBtn = document.getElementById('studyMetroBtn');
            if (metroBtn) {
                metroBtn.addEventListener('click', () => {
                    metronomeOn = !metronomeOn;
                    metroBtn.classList.toggle('active-toggle', metronomeOn);
                });
            }

            const nextLessonBtn = document.getElementById('studyNextLessonBtn');
            if (nextLessonBtn) {
                nextLessonBtn.addEventListener('click', () => {
                    stopGuided();
                    completionBannerMsg = '';
                    activeLessonIdx = Math.min(STUDY_LESSONS.length - 1, activeLessonIdx + 1);
                    render();
                    startGuided();
                });
            }

            const openExpBtn = document.getElementById('studyOpenExpBtn');
            if (openExpBtn) {
                openExpBtn.addEventListener('click', () => {
                    stopGuided();
                    if (typeof onPracticeInExplorer === 'function') {
                        onPracticeInExplorer({
                            root: assign.rootKey,
                            scaleType: assign.scaleType,
                            pairingIdx: activeLesson.comboMode === 'mix' ? 0 : parseInt(activeLesson.comboMode, 10),
                            voicing: assign.voicing,
                            playStyle: assign.exec.style,
                            arpPattern: assign.exec.pat
                        });
                    }
                });
            }

            const openRepBtn = document.getElementById('studyOpenRepBtn');
            if (openRepBtn) {
                openRepBtn.addEventListener('click', () => {
                    stopGuided();
                    if (typeof onApplyInRepertoire === 'function') {
                        onApplyInRepertoire({
                            styleId: activeLesson.repertoire.styleId,
                            tuneId: activeLesson.repertoire.tuneId,
                            comboMode: activeLesson.comboMode,
                            voicing: assign.voicing,
                            playStyle: assign.exec.style,
                            arpPattern: assign.exec.pat,
                            zone: assign.zone
                        });
                    }
                });
            }

            const feedbackEl = document.getElementById('studyQuizFeedback');
            container.querySelectorAll('.study-quiz-opt').forEach(optBtn => {
                optBtn.addEventListener('click', () => {
                    const chosen = parseInt(optBtn.dataset.optIdx, 10);
                    if (chosen === activeLesson.quiz.correctIdx) {
                        const st = getLessonState(progress, activeLesson.id);
                        if (!st.quizPassed) {
                            st.quizPassed = true;
                            bumpStreakAndXp(35);
                        }
                        if (feedbackEl) {
                            feedbackEl.textContent = `✅ ¡Correcto! ${activeLesson.quiz.explanation}`;
                            feedbackEl.className = 'study-quiz-feedback is-correct';
                        }
                        setTimeout(render, 650);
                    } else if (feedbackEl) {
                        feedbackEl.textContent = '❌ Intenta de nuevo. Piensa en la estructura de la escala comprimida GMC.';
                        feedbackEl.className = 'study-quiz-feedback is-wrong';
                    }
                });
            });

            const resetBtn = document.getElementById('studyResetProgressBtn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    if (global.confirm('¿Deseas reiniciar todo tu progreso y XP del Plan de Estudio?')) {
                        stopGuided();
                        progress = { xp: 0, streak: 0, lastPracticeDate: null, lessons: {} };
                        saveProgress(progress);
                        activeLessonIdx = 0;
                        completionBannerMsg = '';
                        render();
                    }
                });
            }
        };

        render();

        return {
            refresh: () => {
                if (!isRunning) render();
            },
            stop: stopGuided
        };
    };

    GMC.studyPlan = {
        STUDY_LESSONS,
        createController
    };
})(window);
