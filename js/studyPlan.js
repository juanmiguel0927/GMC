(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const STORAGE_KEY = 'gmc_study_progress_v1';

    // Most recurrent scales in real jazz/modern guitar practice (curated subset of the 28 modes)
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

    const RECURRENT_KEYS = ['C', 'F', 'A#', 'D#', 'G', 'D', 'A']; // C, F, Bb, Eb, G, D, A
    const KEY_DISPLAY = { C: 'Do (C)', F: 'Fa (F)', 'A#': 'Si♭ (B♭)', 'D#': 'Mi♭ (E♭)', G: 'Sol (G)', D: 'Re (D)', A: 'La (A)' };
    const VOICING_POOL = ['closed', 'open', 'mixed'];
    const VOICING_LABELS = { closed: 'Cerrado', open: 'Abierto (Drop-2)', mixed: 'Combinado (Cerrado + Abierto)' };
    const EXEC_POOL = [
        { style: 'plaque', pat: '123', label: 'Plaqué (Acorde)' },
        { style: 'arpeggio', pat: '123', label: 'Arpegio 1–2–3' },
        { style: 'arpeggio', pat: '132', label: 'Arpegio 1–3–2' },
        { style: 'arpeggio', pat: '321', label: 'Arpegio 3–2–1' },
        { style: 'combined', pat: 'mix', label: 'Combinado Musical (Plaqué + Arpegio)' }
    ];

    // 11 Systematic Lessons: 1 for each of the 10 GMC Combinations + Final Mastery Integration
    const STUDY_LESSONS = [
        {
            id: 'lesson_01',
            number: 1,
            level: 'Nivel 1 · Fundamentos',
            comboMode: '0',
            comboName: '#1 Triada / Triada',
            title: 'Pares de Tríadas Diatónicas',
            goal: 'Dominar la alternancia de 2 tríadas vecinas sin la nota raíz para proyectar tensiones 9ª, 11ª y 13ª.',
            scalePool: ['id01', 'id02', 'id05'],
            repertoire: { styleId: 'turnarounds_iivi', tuneId: 'iivi_01', section: 'Compases 1–4 (II–V–I Mayor en Do)' },
            quiz: {
                question: 'Al aplicar GMC en la escala de Do Jónico, ¿qué nota se elimina para formar los pares de tríadas?',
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
            goal: 'Enlazar la estabilidad de una tríada con la sonoridad abierta de un acorde de 7ª sin 5ª.',
            scalePool: ['id02', 'id05', 'id04'],
            repertoire: { styleId: 'swing_standard', tuneId: 'sw_01', section: 'Compases 1–4 (Autumn Leaves · II–V–I Mayor)' },
            quiz: {
                question: '¿Qué caracteriza a la estructura "7th no 5" en el sistema GMC?',
                options: ['Contiene fundamental, 3ª y 7ª (guías armónicas)', 'Tiene dos cuartas seguidas', 'Agrupa tres notas consecutivas por segundas'],
                correctIdx: 0,
                explanation: 'La familia 7th no 5 usa 1–3–7 (los tonos guía esenciales del jazz), creando un contraste ideal frente a la tríada.'
            }
        },
        {
            id: 'lesson_03',
            number: 3,
            level: 'Nivel 1 · Fundamentos',
            comboMode: '2',
            comboName: '#3 Triada / 7th no 3',
            title: 'Tríada y Séptima sin 3ª (Color Abierto)',
            goal: 'Usar la ambigüedad modal de la estructura 7th no 3 (1–5–7) para enriquecer acordes mayores y menores.',
            scalePool: ['id01', 'id04', 'id02'],
            repertoire: { styleId: 'bossa_nova', tuneId: 'bn_02', section: 'Compases 1–4 (Blue Bossa · Menor)' },
            quiz: {
                question: '¿Por qué la familia "7th no 3" suena tan moderna y abierta en Bossa Nova y Jazz?',
                options: ['Al omitir la 3ª, destaca la 5ª y la 7ª dejando espacio armónico', 'Porque duplica la fundamental', 'Porque solo funciona en modo Locrio'],
                correctIdx: 0,
                explanation: 'La ausencia de la 3ª evita densidad en el registro medio y proyecta un color lírico y espacioso.'
            }
        },
        {
            id: 'lesson_04',
            number: 4,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '3',
            comboName: '#4 Sus4 / Sus4',
            title: 'Pares Cuartales y Suspendidos',
            goal: 'Crear comping modal estilo McCoy Tyner y Bill Evans enlazando dos estructuras Sus4 por tono y semitono.',
            scalePool: ['id02', 'id05', 'id04'],
            repertoire: { styleId: 'jazz_modal', tuneId: 'md_01', section: 'Compases 1–4 (So What · Re Dórico)' },
            quiz: {
                question: '¿En qué estilo destaca especialmente la combinación #4 (Sus4 / Sus4)?',
                options: ['Jazz Modal (ej. So What, Maiden Voyage)', 'Solo en acordes disminuidos', 'Exclusivamente en tríadas cerradas'],
                correctIdx: 0,
                explanation: 'Los voicings Sus4 generan sonoridad cuartal (4tas superpuestas), firma clásica del Jazz Modal.'
            }
        },
        {
            id: 'lesson_05',
            number: 5,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '4',
            comboName: '#5 Sus4 / 7th no 5',
            title: 'Enlace Sus4 hacia Tonos Guía',
            goal: 'Resolver la tensión suspendida del Sus4 hacia la definición armónica del 7th no 5.',
            scalePool: ['id05', 'id18', 'id02'],
            repertoire: { styleId: 'jazz_blues', tuneId: 'jb_01', section: 'Compases 1–4 (Jazz Blues en Si♭)' },
            quiz: {
                question: 'Al enlazar un voicing Sus4 hacia un 7th no 5 en el mismo acorde, ¿qué buscamos en la conducción de voces?',
                options: ['Mover cada voz por nota común, semitono o tono (≤ 1T)', 'Saltar una octava en todas las voces', 'Cambiar de zona en cada compás'],
                correctIdx: 0,
                explanation: 'Mantener movimientos de 0, ½ o 1 tono logra una conducción de voces fluida y profesional.'
            }
        },
        {
            id: 'lesson_06',
            number: 6,
            level: 'Nivel 2 · Sonoridad Cuartal',
            comboMode: '5',
            comboName: '#6 Sus4 / 7th no 3',
            title: 'Texturas Abiertas (Sus4 / 7th no 3)',
            goal: 'Construir voicings modernos y flotantes para acordes Lidio, Dórico y Dominante #11.',
            scalePool: ['id04', 'id18', 'id02'],
            repertoire: { styleId: 'bossa_nova', tuneId: 'bn_01', section: 'Compases 1–4 (The Girl from Ipanema · Fmaj7 → G7#11)' },
            quiz: {
                question: '¿Qué modo de la Menor Melódica se usa sobre el acorde II7#11 de Bossa Nova (ej. G7#11)?',
                options: ['Mixo #4 (Lidio Dominante)', 'Frigio', 'Eólico'],
                correctIdx: 0,
                explanation: 'Mixo #4 (ID #18) combina la 3ª mayor y b7 de dominante con la #4 (#11) característica de la Bossa Nova.'
            }
        },
        {
            id: 'lesson_07',
            number: 7,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '6',
            comboName: '#7 Cluster / Cluster',
            title: 'Clusters Cerrados y Drop-2 Abiertos',
            goal: 'Dominar la sonoridad percusiva de segundas (Clusters) y su transformación en voicings abiertos Drop-2.',
            scalePool: ['id02', 'id15', 'id21'],
            repertoire: { styleId: 'jazz_modal', tuneId: 'md_03', section: 'Compases 1–4 (Maiden Voyage)' },
            quiz: {
                question: '¿Cómo se obtiene una disposición Abierta (Drop-2) a partir de una estructura cerrada de 3 notas?',
                options: ['Bajando la 2da voz (voz intermedia) una octava', 'Subiendo el bajo dos octavas', 'Eliminando la nota más aguda'],
                correctIdx: 0,
                explanation: 'En Drop-2 se desciende una octava la segunda voz, abriendo los intervalos a quintas, sextas y décimas.'
            }
        },
        {
            id: 'lesson_08',
            number: 8,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '7',
            comboName: '#8 Cluster / 7th no 5',
            title: 'Resolución de Cluster a Tonos Guía',
            goal: 'Usar la densidad del Cluster como tensión rítmica que resuelve en la claridad del 7th no 5.',
            scalePool: ['id20', 'id21', 'id12'],
            repertoire: { styleId: 'turnarounds_iivi', tuneId: 'iivi_08', section: 'Compases 1–4 (II–V–I Menor en Re menor)' },
            quiz: {
                question: 'En un II–V–I menor (Em7♭5 → A7alt → Dm7), ¿qué modo moderno suele aplicarse al V7 alterado?',
                options: ['Mixo Alt (ID #21 · Menor Melódica)', 'Jónico (ID #01)', 'Lidio (ID #04)'],
                correctIdx: 0,
                explanation: 'Mixo Alt aporta b9, #9, b5 y #5, ideales para resolver por semitono hacia la tónica menor.'
            }
        },
        {
            id: 'lesson_09',
            number: 9,
            level: 'Nivel 3 · Tensión Moderna',
            comboMode: '8',
            comboName: '#9 Cluster / 7th no 3',
            title: 'Fricción Armónica y Apertura',
            goal: 'Equilibrar segundas tensas con intervalos amplios en baladas modernas y acordes de Menor Melódica.',
            scalePool: ['id15', 'id18', 'id21'],
            repertoire: { styleId: 'ballad_modern', tuneId: 'bm_01', section: 'Compases 1–4 (Balada Menor Melódica en Re)' },
            quiz: {
                question: '¿Qué escala corresponde a un acorde de tónica menor moderna Dm(maj7)?',
                options: ['Dórico ♮7 (Menor Melódica · ID #15)', 'Locrio (ID #07)', 'Mixolidio (ID #05)'],
                correctIdx: 0,
                explanation: 'Dórico ♮7 combina la b3 menor con la 6ª mayor y la 7ª mayor, dando un color cinematográfico.'
            }
        },
        {
            id: 'lesson_10',
            number: 10,
            level: 'Nivel 4 · Maestría GMC',
            comboMode: '9',
            comboName: '#10 7th no 5 / 7th no 3',
            title: 'Dúo de Séptimas (Sin 5ª y Sin 3ª)',
            goal: 'Combinar las dos familias de séptimas incompletas para un comping transparente y ágil en Bebop.',
            scalePool: ['id02', 'id21', 'id01'],
            repertoire: { styleId: 'bebop_hardbop', tuneId: 'bp_01', section: 'Compases 1–4 (Confirmation · Bebop)' },
            quiz: {
                question: 'Al combinar 7th no 5 y 7th no 3 en un mismo acorde, ¿cuántas notas distintas de la escala comprimida se cubren?',
                options: ['Las 6 notas completas (3 + 3 sin repetir)', 'Solo 4 notas', 'Las 7 notas incluyendo la raíz'],
                correctIdx: 0,
                explanation: 'Cada emparejamiento GMC divide exactamente las 6 notas de la escala comprimida en dos grupos complementarios de 3.'
            }
        },
        {
            id: 'lesson_11',
            number: 11,
            level: 'Nivel 4 · Integración Final',
            comboMode: 'mix',
            comboName: '✨ Combinada (Todas las 10)',
            title: 'Integración Total: Enlace Óptimo en Repertorio',
            goal: 'Mezclar libremente las 10 combinaciones GMC, voicings cerrados/abiertos y arpegios melódicos en un estándar completo.',
            scalePool: ['id01', 'id02', 'id05', 'id18', 'id20', 'id21'],
            repertoire: { styleId: 'swing_standard', tuneId: 'sw_02', section: 'Compases 1–8 (All the Things You Are)' },
            quiz: {
                question: 'En la práctica real sobre un estándar de jazz, ¿cuál es la mayor ventaja de combinar todas las familias GMC?',
                options: ['Encontrar siempre el enlace más suave (≤ 1 tono) sin saltar de posición', 'Tocar siempre las mismas 3 notas', 'Evitar el uso de inversiones'],
                correctIdx: 0,
                explanation: 'Combinar las 10 familias permite enlazar cualquier cambio armónico por nota común, semitono o tono en una sola zona del mástil.'
            }
        }
    ];

    const LEVELS = [
        { minXp: 0, name: 'Nivel 1 · Aprendiz Modal' },
        { minXp: 150, name: 'Nivel 2 · Explorador de Tríadas' },
        { minXp: 350, name: 'Nivel 3 · Arquitecto de Voicings' },
        { minXp: 650, name: 'Nivel 4 · Improvisador GMC' },
        { minXp: 1000, name: 'Nivel 5 · Maestro de Armonía Moderna' }
    ];

    const BADGES = [
        { id: 'first_lesson', icon: '🌱', title: 'Primera Tríada', desc: 'Completa tu primera lección', check: (p) => countCompletedLessons(p) >= 1 },
        { id: 'three_lessons', icon: '🎸', title: 'Arquitecto de Pares', desc: 'Completa 3 lecciones', check: (p) => countCompletedLessons(p) >= 3 },
        { id: 'quiz_ace', icon: '🧠', title: 'Oído & Teoría', desc: 'Acierta 4 retos de conocimiento', check: (p) => countQuizzesPassed(p) >= 4 },
        { id: 'jazz_player', icon: '🎷', title: 'Intérprete de Jazz', desc: 'Aplica 4 lecciones en repertorio', check: (p) => countRepertoireDone(p) >= 4 },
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
        } catch (_) {
            // ignore
        }
        return { xp: 0, streak: 0, lastPracticeDate: null, lessons: {} };
    };

    const saveProgress = (prog) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
        } catch (_) {
            // ignore
        }
    };

    const getLessonState = (prog, lessonId) => {
        if (!prog.lessons[lessonId]) {
            prog.lessons[lessonId] = { explored: false, quizPassed: false, applied: false };
        }
        return prog.lessons[lessonId];
    };

    const isLessonComplete = (prog, lessonId) => {
        const st = prog.lessons[lessonId];
        return Boolean(st && st.explored && st.quizPassed && st.applied);
    };

    const countCompletedLessons = (prog) => STUDY_LESSONS.filter(l => isLessonComplete(prog, l.id)).length;
    const countQuizzesPassed = (prog) => STUDY_LESSONS.filter(l => prog.lessons[l.id] && prog.lessons[l.id].quizPassed).length;
    const countRepertoireDone = (prog) => STUDY_LESSONS.filter(l => prog.lessons[l.id] && prog.lessons[l.id].applied).length;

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

    const createController = (deps) => {
        const { onPracticeInExplorer, onApplyInRepertoire } = deps;
        const container = document.getElementById('studyPlanView');
        if (!container) return null;

        let progress = loadProgress();
        let activeLessonIdx = 0;
        const randomAssignments = {};

        // Jump to first incomplete lesson on load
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
            const zones = ['0-4', '4-8', '7-11', '10-15'];
            const zone = pickRandom(zones);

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

        const render = () => {
            const completedCount = countCompletedLessons(progress);
            const pct = Math.round((completedCount / STUDY_LESSONS.length) * 100);
            const { current: lvl, next: nextLvl } = getLevelForXp(progress.xp);
            const activeLesson = STUDY_LESSONS[activeLessonIdx] || STUDY_LESSONS[0];
            const lState = getLessonState(progress, activeLesson.id);
            const assign = getAssignment(activeLesson, false);

            container.innerHTML = `
                <!-- Panel de Gamificación y Progreso -->
                <div class="step-card study-gamify-card">
                    <div class="study-gamify-top">
                        <div class="study-level-block">
                            <span class="step-badge">${lvl.name}</span>
                            <h2 class="step-title">Plan Sistematizado GMC (11 Lecciones)</h2>
                        </div>
                        <div class="study-stats-row">
                            <span class="study-stat-pill xp-pill">⭐ ${progress.xp} XP</span>
                            <span class="study-stat-pill streak-pill">🔥 Racha: ${progress.streak}d</span>
                            <span class="study-stat-pill pct-pill">📊 Dominio: ${completedCount}/${STUDY_LESSONS.length} (${pct}%)</span>
                        </div>
                    </div>

                    <div class="study-progress-track" aria-label="Progreso global">
                        <div class="study-progress-fill" style="width:${pct}%"></div>
                    </div>
                    <p class="study-next-level-hint">
                        ${nextLvl ? `Te faltan <strong>${Math.max(0, nextLvl.minXp - progress.xp)} XP</strong> para alcanzar <em>${nextLvl.name}</em>.` : '🏆 ¡Has alcanzado el nivel máximo de Maestría GMC!'}
                    </p>

                    <div class="study-badges-row">
                        ${BADGES.map(b => {
                            const unlocked = b.check(progress);
                            return `<span class="study-badge-chip ${unlocked ? 'is-unlocked' : ''}" title="${b.desc}">${b.icon} ${b.title}</span>`;
                        }).join('')}
                    </div>
                </div>

                <!-- Mapa Horizontal de las 11 Lecciones -->
                <div class="step-card jazz-compact-card">
                    <div class="study-map-header">
                        <h3 class="step-title">Ruta de Estudio (10 Combinaciones + Integración)</h3>
                        <button id="studyResetProgressBtn" type="button" class="btn btn-secondary btn-sm">↺ Reiniciar</button>
                    </div>
                    <div id="studyLessonStrip" class="jazz-horizontal-strip study-lesson-strip">
                        ${STUDY_LESSONS.map((l, idx) => {
                            const done = isLessonComplete(progress, l.id);
                            const st = progress.lessons[l.id] || {};
                            const stepsDone = [st.explored, st.quizPassed, st.applied].filter(Boolean).length;
                            return `
                                <button type="button" class="study-lesson-pill ${idx === activeLessonIdx ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-lesson-idx="${idx}">
                                    <span class="study-pill-num">L.${l.number} ${done ? '✓' : `(${stepsDone}/3)`}</span>
                                    <span class="study-pill-name">${l.comboName}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Tarjeta de Lección Activa -->
                <div class="step-card study-active-lesson">
                    <div class="study-lesson-header">
                        <div>
                            <span class="step-badge">${activeLesson.level} · ${activeLesson.comboName}</span>
                            <h3 class="step-title" style="margin-top:0.35rem;">Lección ${activeLesson.number}: ${activeLesson.title}</h3>
                            <p class="step-desc" style="margin-bottom:0;">${activeLesson.goal}</p>
                        </div>
                        <button id="studyRandomizeBtn" type="button" class="btn btn-secondary btn-sm">🎲 Nueva Práctica Aleatoria</button>
                    </div>

                    <!-- Asignación práctica aleatoria de uso recurrente -->
                    <div class="study-assignment-box">
                        <span class="study-assign-label">🎯 Práctica sugerida (escalas de uso recurrente):</span>
                        <div class="study-assign-pills">
                            <span class="g3-pill">Tonalidad: <strong>${assign.keyLabel}</strong></span>
                            <span class="g3-pill">Escala: <strong>${assign.scaleLabel}</strong></span>
                            <span class="g3-pill">Voicing: <strong>${assign.voicingLabel}</strong></span>
                            <span class="g3-pill">Ejecución: <strong>${assign.exec.label}</strong></span>
                            <span class="g3-pill">Zona: <strong>Trastes ${assign.zone}</strong></span>
                        </div>
                    </div>

                    <!-- 3 Pasos Sistematizados -->
                    <div class="study-steps-grid">
                        <!-- Paso 1 -->
                        <div class="study-step-box ${lState.explored ? 'is-done' : ''}">
                            <div class="study-step-top">
                                <span class="study-step-num">Paso 1 · +25 XP</span>
                                <span class="study-step-check">${lState.explored ? '✅ Completado' : '⏳ Pendiente'}</span>
                            </div>
                            <h4>Explorar y Escuchar el Par GMC</h4>
                            <p>Abre el par <strong>${activeLesson.comboName}</strong> en <strong>${assign.keyLabel} ${assign.scaleLabel}</strong> (${assign.scaleContext}) y recorre sus inversiones.</p>
                            <button id="studyGoExplorerBtn" type="button" class="btn btn-primary btn-sm">🔬 Practicar en Explorador</button>
                        </div>

                        <!-- Paso 2: Quiz Interactivo -->
                        <div class="study-step-box ${lState.quizPassed ? 'is-done' : ''}">
                            <div class="study-step-top">
                                <span class="study-step-num">Paso 2 · +35 XP</span>
                                <span class="study-step-check">${lState.quizPassed ? '✅ Superado' : '⏳ Pendiente'}</span>
                            </div>
                            <h4>Reto de Conocimiento</h4>
                            <p class="study-quiz-q">${activeLesson.quiz.question}</p>
                            <div class="study-quiz-options">
                                ${activeLesson.quiz.options.map((opt, oIdx) => `
                                    <button type="button" class="btn btn-secondary btn-sm study-quiz-opt" data-opt-idx="${oIdx}">${opt}</button>
                                `).join('')}
                            </div>
                            <p id="studyQuizFeedback" class="study-quiz-feedback">${lState.quizPassed ? `✅ ${activeLesson.quiz.explanation}` : ''}</p>
                        </div>

                        <!-- Paso 3: Aplicación Real en Repertorio -->
                        <div class="study-step-box ${lState.applied ? 'is-done' : ''}">
                            <div class="study-step-top">
                                <span class="study-step-num">Paso 3 · +40 XP</span>
                                <span class="study-step-check">${lState.applied ? '✅ Aplicado' : '⏳ Pendiente'}</span>
                            </div>
                            <h4>Aplicación Real en Repertorio</h4>
                            <p>Aplica <strong>${activeLesson.comboName}</strong> directamente en: <strong>${activeLesson.repertoire.section}</strong>.</p>
                            <button id="studyGoRepertoireBtn" type="button" class="btn btn-play btn-sm">🎷 Aplicar en Repertorio</button>
                        </div>
                    </div>
                </div>
            `;

            // Bind lesson pills
            container.querySelectorAll('.study-lesson-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeLessonIdx = parseInt(btn.dataset.lessonIdx, 10) || 0;
                    render();
                });
            });

            // Randomize button
            const randBtn = document.getElementById('studyRandomizeBtn');
            if (randBtn) {
                randBtn.addEventListener('click', () => {
                    getAssignment(activeLesson, true);
                    render();
                });
            }

            // Step 1: Go to Explorer
            const goExpBtn = document.getElementById('studyGoExplorerBtn');
            if (goExpBtn) {
                goExpBtn.addEventListener('click', () => {
                    const st = getLessonState(progress, activeLesson.id);
                    if (!st.explored) {
                        st.explored = true;
                        bumpStreakAndXp(25);
                    }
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
                    render();
                });
            }

            // Step 2: Quiz options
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
                    } else {
                        if (feedbackEl) {
                            feedbackEl.textContent = '❌ Intenta de nuevo. Recuerda la estructura de la escala comprimida GMC.';
                            feedbackEl.className = 'study-quiz-feedback is-wrong';
                        }
                    }
                });
            });

            // Step 3: Apply in Repertoire
            const goRepBtn = document.getElementById('studyGoRepertoireBtn');
            if (goRepBtn) {
                goRepBtn.addEventListener('click', () => {
                    const st = getLessonState(progress, activeLesson.id);
                    if (!st.applied) {
                        st.applied = true;
                        bumpStreakAndXp(40);
                    }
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
                    render();
                });
            }

            // Reset progress
            const resetBtn = document.getElementById('studyResetProgressBtn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    if (global.confirm('¿Deseas reiniciar todo tu progreso y XP del Plan de Estudio?')) {
                        progress = { xp: 0, streak: 0, lastPracticeDate: null, lessons: {} };
                        saveProgress(progress);
                        activeLessonIdx = 0;
                        render();
                    }
                });
            }
        };

        render();

        return {
            refresh: render
        };
    };

    GMC.studyPlan = {
        STUDY_LESSONS,
        createController
    };
})(window);
