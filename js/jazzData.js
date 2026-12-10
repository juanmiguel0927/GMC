(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const NOTE_TO_PC = {
        C: 0, 'B#': 0,
        'C#': 1, Db: 1, 'D♭': 1,
        D: 2,
        'D#': 3, Eb: 3, 'E♭': 3,
        E: 4, Fb: 4,
        F: 5, 'E#': 5,
        'F#': 6, Gb: 6, 'G♭': 6,
        G: 7,
        'G#': 8, Ab: 8, 'A♭': 8,
        A: 9,
        'A#': 10, Bb: 10, 'B♭': 10,
        B: 11, Cb: 11
    };

    const PC_TO_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    const QUALITY_VOICINGS = {
        maj7: [4, 7, 11, 14],
        maj7s11: [4, 6, 11, 14],
        maj7s5: [4, 8, 11, 14],
        '6': [4, 7, 9, 14],
        m7: [3, 7, 10, 14],
        m6: [3, 7, 9, 14],
        mmaj7: [3, 7, 11, 14],
        m7b5: [3, 6, 10, 14],
        dim7: [3, 6, 9, 12],
        '7': [4, 7, 10, 14],
        '13': [4, 9, 10, 14],
        '7s11': [4, 6, 10, 14],
        '7b9': [4, 7, 10, 13],
        '7b9b13': [4, 8, 10, 13],
        '7alt': [4, 8, 10, 15],
        '7sus4': [5, 7, 10, 14]
    };

    const MODE_TIPS = {
        id01: 'Jónico: alterna las 2 estructuras GMC sobre la tónica mayor evitando duplicar la raíz en la voz superior.',
        id02: 'Dórico: ideal para acordes menores II o modales; destaca la 9ª, 11ª y 13ª con enlace por tono/semitono.',
        id03: 'Frigio: sonoridad de III grado o pedal oscuro con b2; enlaza suavemente hacia el dominante.',
        id04: 'Lidio: el #4 aporta luminosidad sobre acordes maj7; enlaza las 2 estructuras por grados conjuntos.',
        id05: 'Mixolidio: dominante diatónico; usa el par GMC para proyectar tensiones 9ª y 13ª.',
        id06: 'Eólico: color menor natural con b6; ideal para pasajes líricos y menores.',
        id07: 'Locrio: acorde semidisminuido tradicional; conduce la b5 por semitono al dominante.',
        id08: 'Eólico ♮7 (Menor Armónica): sonoridad dramática de tónica menor con sensible.',
        id12: 'Mix b2b6 (Menor Armónica): dominante con b9 y b13 que resuelve por semitono al acorde menor.',
        id14: 'Loc b4bb7: ideal para acordes disminuidos de paso (#IVdim7) con enlace cromático.',
        id15: 'Dórico ♮7 (Menor Melódica): color moderno de tónica menor (m(maj7) / m6/9).',
        id17: 'Lidio #5 (Menor Melódica): acorde maj7#5 flotante y contemporáneo.',
        id18: 'Mixo #4 (Lidio Dominante): dominante con #11 muy usado en Bossa, Blues y sustituciones tritonales.',
        id19: 'Mixo b6: dominante con b13 y 9ª natural, suave para resoluciones a mayor o menor.',
        id20: 'Locrio ♮2 (Menor Melódica): semidisminuido moderno con 9ª natural muy fluido para enlaces GMC.',
        id21: 'Mixo Alt (Menor Melódica): máxima tensión alterada (b9, #9, b5, #5) para resolver por semitono.'
    };

    const parseChordSpec = (spec) => {
        // spec can be "Dm7:id02" or "G7alt:id21" or "Cmaj7:id01"
        const [rawSym, explicitScale] = spec.split(':');
        const m = rawSym.match(/^([A-G][#b♭]?)(.*)$/);
        if (!m) {
            return { symbol: rawSym, root: 'C', scaleType: explicitScale || 'id01', bassMidi: 48, compMidis: [52, 55, 59, 62], tip: MODE_TIPS.id01 };
        }

        const rootStr = m[1];
        const qualStr = m[2] || '';
        const pc = NOTE_TO_PC[rootStr] !== undefined ? NOTE_TO_PC[rootStr] : 0;
        const canonicalRoot = PC_TO_SHARP[pc];
        const displaySymbol = rawSym.replace(/b/g, '♭');

        // Determine quality key & default scaleType if not specified
        let qKey = 'maj7';
        let defaultScale = 'id01';

        if (/m\(maj7\)|mmaj7/i.test(qualStr)) {
            qKey = 'mmaj7'; defaultScale = 'id15';
        } else if (/m7[b♭]5|ø/i.test(qualStr)) {
            qKey = 'm7b5'; defaultScale = 'id20';
        } else if (/dim|°/i.test(qualStr)) {
            qKey = 'dim7'; defaultScale = 'id14';
        } else if (/maj7#5/i.test(qualStr)) {
            qKey = 'maj7s5'; defaultScale = 'id17';
        } else if (/maj7#11/i.test(qualStr)) {
            qKey = 'maj7s11'; defaultScale = 'id04';
        } else if (/maj7/i.test(qualStr)) {
            qKey = 'maj7'; defaultScale = 'id01';
        } else if (/m6/i.test(qualStr)) {
            qKey = 'm6'; defaultScale = 'id02';
        } else if (/^m/i.test(qualStr)) {
            qKey = 'm7'; defaultScale = 'id02';
        } else if (/7alt/i.test(qualStr)) {
            qKey = '7alt'; defaultScale = 'id21';
        } else if (/7[b♭]9[b♭]13/i.test(qualStr)) {
            qKey = '7b9b13'; defaultScale = 'id12';
        } else if (/7[b♭]9/i.test(qualStr)) {
            qKey = '7b9'; defaultScale = 'id12';
        } else if (/7#11/i.test(qualStr)) {
            qKey = '7s11'; defaultScale = 'id18';
        } else if (/sus/i.test(qualStr)) {
            qKey = '7sus4'; defaultScale = 'id05';
        } else if (/13/i.test(qualStr)) {
            qKey = '13'; defaultScale = 'id05';
        } else if (/7/i.test(qualStr)) {
            qKey = '7'; defaultScale = 'id05';
        } else if (/6/i.test(qualStr)) {
            qKey = '6'; defaultScale = 'id01';
        }

        const scaleType = explicitScale || defaultScale;
        const bassMidi = 40 + ((pc - 4 + 12) % 12); // E2..Eb3 (40..51)
        const baseComp = 48 + pc;
        const intervals = QUALITY_VOICINGS[qKey] || QUALITY_VOICINGS.maj7;
        const compMidis = intervals.map(iv => {
            let note = baseComp + iv;
            while (note > 71) note -= 12;
            while (note < 52) note += 12;
            return note;
        }).sort((a, b) => a - b);

        return {
            symbol: displaySymbol,
            root: canonicalRoot,
            scaleType,
            beats: 4,
            bassMidi,
            compMidis,
            tip: MODE_TIPS[scaleType] || MODE_TIPS.id01
        };
    };

    const makeTune = (id, title, keyLabel, defaultBpm, feel, description, chordSpecs) => ({
        id,
        title,
        keyLabel,
        defaultBpm,
        feel,
        description,
        bars: chordSpecs.map(parseChordSpec)
    });

    // ==================== 7 ESTILOS × 20 TEMAS = 140 TEMAS/ESTUDIOS ====================
    const JAZZ_STYLES = [
        {
            id: 'turnarounds_iivi',
            name: 'II–V–I y Turnarounds (Mayor y Menor)',
            shortName: 'II–V–I & Turnarounds',
            tunes: [
                makeTune('iivi_01', 'II–V–I Mayor en Do (C)', 'Do Mayor', 120, 'swing', 'Cadencia fundamental II–V–I mayor para dominar el enlace G1→G2 por tono y semitono.', ['Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'Cmaj7:id04']),
                makeTune('iivi_02', 'II–V–I Mayor en Fa (F)', 'Fa Mayor', 120, 'swing', 'II–V–I mayor en Fa con dominante alterado en la repetición.', ['Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'C7alt:id21']),
                makeTune('iivi_03', 'II–V–I Mayor en Si♭ (B♭)', 'Si♭ Mayor', 124, 'swing', 'Tonalidad esencial del jazz; practica el enlace suave entre Cm7, F7 y B♭maj7.', ['Cm7:id02', 'F7:id05', 'Bbmaj7:id01', 'Bbmaj7:id04']),
                makeTune('iivi_04', 'II–V–I Mayor en Mi♭ (E♭)', 'Mi♭ Mayor', 124, 'swing', 'II–V–I mayor en Mi♭ con resolución hacia color Lidio.', ['Fm7:id02', 'Bb7:id05', 'Ebmaj7:id01', 'Ebmaj7:id04']),
                makeTune('iivi_05', 'II–V–I Mayor en Sol (G)', 'Sol Mayor', 126, 'swing', 'Cadencia II–V–I mayor en Sol con D7#11 (Lidio Dominante).', ['Am7:id02', 'D7#11:id18', 'Gmaj7:id01', 'Gmaj7:id04']),
                makeTune('iivi_06', 'II–V–I Mayor en Re (D)', 'Re Mayor', 126, 'swing', 'II–V–I mayor en Re conectando Em7 → A7alt → Dmaj7.', ['Em7:id02', 'A7alt:id21', 'Dmaj7:id01', 'Dmaj7:id04']),
                makeTune('iivi_07', 'II–V–I Menor en La menor (Am)', 'La Menor', 116, 'swing', 'Cadencia menor clásica: Locrio ♮2 → Mix b2b6 → Dórico ♮7.', ['Bm7b5:id20', 'E7b9:id12', 'Am7:id02', 'Am(maj7):id15']),
                makeTune('iivi_08', 'II–V–I Menor en Re menor (Dm)', 'Re Menor', 116, 'swing', 'II–V–I menor en Re con dominante alterado (Mixo Alt).', ['Em7b5:id20', 'A7alt:id21', 'Dm7:id02', 'Dm(maj7):id15']),
                makeTune('iivi_09', 'II–V–I Menor en Sol menor (Gm)', 'Sol Menor', 118, 'swing', 'II–V–I menor en Sol (clave de Autumn Leaves y Softly).', ['Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'Gm6:id15']),
                makeTune('iivi_10', 'II–V–I Menor en Do menor (Cm)', 'Do Menor', 118, 'swing', 'II–V–I menor en Do (clave de Blue Bossa y Minor Blues).', ['Dm7b5:id20', 'G7b9:id12', 'Cm7:id02', 'Cm(maj7):id15']),
                makeTune('iivi_11', 'II–V–I Menor en Mi menor (Em)', 'Mi Menor', 118, 'swing', 'II–V–I menor en Mi muy cómodo para guitarra y requinto.', ['F#m7b5:id20', 'B7alt:id21', 'Em7:id02', 'Em(maj7):id15']),
                makeTune('iivi_12', 'Turnaround I–VI–II–V Mayor (C)', 'Do Mayor', 136, 'swing', 'Turnaround estándar de jazz en Do con VI7 alterado.', ['Cmaj7:id01', 'A7alt:id21', 'Dm7:id02', 'G7alt:id21', 'Cmaj7:id01', 'A7b9:id12', 'Dm7:id02', 'G13:id18']),
                makeTune('iivi_13', 'Turnaround III–VI–II–V Mayor (B♭)', 'Si♭ Mayor', 138, 'swing', 'Sustitución del I grado por el III grado en Si♭ Mayor.', ['Dm7:id03', 'G7alt:id21', 'Cm7:id02', 'F7alt:id21', 'Bbmaj7:id01', 'G7b9:id12', 'Cm7:id02', 'F13:id05']),
                makeTune('iivi_14', 'Turnaround Menor i–VI–iiø–V (Dm)', 'Re Menor', 126, 'swing', 'Turnaround en tonalidad menor usando Locrio ♮2 y Mixo Alt.', ['Dm7:id02', 'Bm7b5:id20', 'Em7b5:id20', 'A7alt:id21', 'Dm(maj7):id15', 'Bb7#11:id18', 'Em7b5:id20', 'A7b9:id12']),
                makeTune('iivi_15', 'Turnaround Tadd Dameron (C)', 'Do Mayor', 132, 'swing', 'Famoso turnaround cromático por terceras mayores/menores: Cmaj7–E♭7–A♭maj7–D♭maj7.', ['Cmaj7:id01', 'Eb7#11:id18', 'Abmaj7:id04', 'Dbmaj7:id04', 'Cmaj7:id01', 'Eb7#11:id18', 'Abmaj7:id04', 'G7alt:id21']),
                makeTune('iivi_16', 'II–V–I con Sustitución Tritonal (C)', 'Do Mayor', 128, 'swing', 'Reemplaza G7 por D♭7#11 (Lidio Dominante) para movimiento cromático del bajo.', ['Dm7:id02', 'Db7#11:id18', 'Cmaj7:id01', 'Eb7#11:id18', 'Dm7:id02', 'Db7#11:id18', 'Cmaj7:id04', 'G7alt:id21']),
                makeTune('iivi_17', 'Backdoor II–V–I (iv7–♭VII7–I)', 'Do Mayor', 122, 'swing', 'Cadencia "puerta trasera": Fm7 → B♭7#11 → Cmaj7.', ['Fm7:id02', 'Bb7#11:id18', 'Cmaj7:id01', 'Cmaj7:id04', 'Fm7:id02', 'Bb7#11:id18', 'Em7:id03', 'A7alt:id21']),
                makeTune('iivi_18', 'Ciclo de II–V Descendentes por Tonos', 'C → B♭ → A♭', 130, 'swing', 'Encadenamiento tipo Tune Up / How High the Moon descendiendo por tonos.', ['Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'Cm7:id02', 'F7:id05', 'Bbmaj7:id01', 'Bbm7:id02', 'Eb7:id05']),
                makeTune('iivi_19', 'Turnaround Coltrane (Terceras Mayores)', 'Do Mayor', 140, 'swing', 'Movimiento simétrico por terceras mayores con dominantes alterados.', ['Cmaj7:id01', 'Eb7:id05', 'Abmaj7:id01', 'B7:id05', 'Emaj7:id01', 'G7alt:id21', 'Cmaj7:id01', 'G7:id05']),
                makeTune('iivi_20', 'Puente Rhythm Changes (Dominantes en Ciclo)', 'Si♭ Mayor', 152, 'swing', 'Ciclo de dominantes por cuartas (D7–G7–C7–F7) en 8 compases.', ['D7:id05', 'D7alt:id21', 'G7:id05', 'G7alt:id21', 'C7:id05', 'C7#11:id18', 'F7:id05', 'F7alt:id21'])
            ]
        },
        {
            id: 'swing_standard',
            name: 'Swing / Standard',
            shortName: 'Swing / Standard',
            tunes: [
                makeTune('sw_01', 'Autumn Leaves', 'Sol Menor / Si♭', 132, 'swing', 'Combina II–V–I mayor en Si♭ con II–V–I menor en Sol.', ['Cm7:id02', 'F7:id05', 'Bbmaj7:id01', 'Ebmaj7:id04', 'Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'Gm7:id15']),
                makeTune('sw_02', 'All the Things You Are', 'La♭ Mayor', 130, 'swing', 'Ciclo de cuartas clásico modulando de La♭ a Do Mayor.', ['Fm7:id06', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id01', 'Dbmaj7:id04', 'G7alt:id21', 'Cmaj7:id01', 'Cmaj7:id04']),
                makeTune('sw_03', 'Fly Me to the Moon', 'Do Mayor', 128, 'swing', 'Progresión diatónica en ciclo de cuartas con cadencia menor y mayor.', ['Am7:id06', 'Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'Fmaj7:id04', 'Bm7b5:id20', 'E7b9:id12', 'Am7:id02']),
                makeTune('sw_04', 'Stella by Starlight', 'Si♭ Mayor', 122, 'swing', 'Estándar armónicamente rico con múltiples II–V secundarios.', ['Em7b5:id20', 'A7alt:id21', 'Cm7:id02', 'F7:id05', 'Fm7:id02', 'Bb7:id18', 'Ebmaj7:id04', 'Ab7#11:id18']),
                makeTune('sw_05', 'There Will Never Be Another You', 'Mi♭ Mayor', 140, 'swing', 'Swing alegre con transición al relativo menor y IV grado.', ['Ebmaj7:id01', 'Dm7b5:id20', 'G7alt:id21', 'Cm7:id02', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04', 'Db7#11:id18']),
                makeTune('sw_06', 'Satin Doll', 'Do Mayor', 118, 'swing', 'Clásico de Duke Ellington basado en parejas de II–V consecutivas.', ['Dm7:id02', 'G7:id05', 'Em7:id02', 'A7:id05', 'Am7:id02', 'D7#11:id18', 'Abm7:id02', 'Db7#11:id18']),
                makeTune('sw_07', 'Take the "A" Train', 'Do Mayor', 150, 'swing', 'Famoso uso del acorde II7#11 (D7#11) Lidio Dominante.', ['Cmaj7:id01', 'Cmaj7:id04', 'D7#11:id18', 'D7#11:id18', 'Dm7:id02', 'G7alt:id21', 'Cmaj7:id01', 'G7:id05']),
                makeTune('sw_08', 'Misty', 'Mi♭ Mayor', 86, 'swing', 'Balada swing de Erroll Garner con cadencia hacia el IV grado y backdoor.', ['Ebmaj7:id01', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04', 'Abm7:id02', 'Db7#11:id18', 'Ebmaj7:id01', 'Cm7:id02']),
                makeTune('sw_09', 'Softly, as in a Morning Sunrise', 'Do Menor', 142, 'swing', 'Estándar en Do menor con movimiento constante iiø–V7–i.', ['Cm7:id02', 'Dm7b5:id20', 'G7b9:id12', 'Cm7:id02', 'Dm7b5:id20', 'G7alt:id21', 'Cm7:id15', 'G7alt:id21']),
                makeTune('sw_10', 'Beautiful Love', 'Re Menor', 136, 'swing', 'Estándar menor muy popular en jam sessions con modulación a Fa Mayor.', ['Em7b5:id20', 'A7b9:id12', 'Dm7:id02', 'Dm7:id15', 'Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'A7alt:id21']),
                makeTune('sw_11', 'Days of Wine and Roses', 'Fa Mayor', 132, 'swing', 'Melodía clásica de Henry Mancini con E♭7#11 y giro menor.', ['Fmaj7:id01', 'Eb7#11:id18', 'D7b9:id12', 'Gm7:id02', 'Bbm7:id02', 'Eb7#11:id18', 'Am7:id03', 'D7alt:id21']),
                makeTune('sw_12', 'Solar', 'Do Menor', 148, 'swing', 'Forma de 12 compases de Miles Davis modulando por tonos descendentes.', ['Cm(maj7):id15', 'Cm7:id02', 'Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id01']),
                makeTune('sw_13', 'On Green Dolphin Street', 'Mi♭ Mayor', 144, 'swing', 'Pedal de tónica descendiendo cromáticamente antes de un II–V–I.', ['Ebmaj7:id01', 'Ebm7:id02', 'F7#11:id18', 'Emaj7:id04', 'Ebmaj7:id01', 'Fm7:id02', 'Bb7alt:id21', 'Ebmaj7:id01']),
                makeTune('sw_14', 'Just Friends', 'Sol Mayor', 152, 'swing', 'Comienza en el IV grado (Cmaj7) y pasa por backdoor Cm7–F7.', ['Cmaj7:id04', 'Cm7:id02', 'F7#11:id18', 'Gmaj7:id01', 'Bbm7:id02', 'Eb7:id05', 'Am7:id02', 'D7alt:id21']),
                makeTune('sw_15', 'Out of Nowhere', 'Sol Mayor', 128, 'swing', 'Estándar lírico con color de backdoor B♭m7–E♭7 regresando a Gmaj7.', ['Gmaj7:id01', 'Gmaj7:id04', 'Bbm7:id02', 'Eb7#11:id18', 'Gmaj7:id01', 'B7b9:id12', 'Em7:id02', 'A7#11:id18']),
                makeTune('sw_16', 'Alone Together', 'Re Menor', 132, 'swing', 'Armonía menor intensa con secuencias iiø–V7–i.', ['Dm7:id02', 'Em7b5:id20', 'A7b9:id12', 'Dm7:id15', 'Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'A7alt:id21']),
                makeTune('sw_17', 'How High the Moon', 'Sol Mayor', 156, 'swing', 'Descenso armónico de Sol Mayor a Fa Mayor y Mi♭ Mayor.', ['Gmaj7:id01', 'Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id04', 'Am7b5:id20']),
                makeTune('sw_18', 'Sweet Georgia Brown', 'La♭ Mayor', 160, 'swing', 'Cadena extensa de dominantes secundarios en ciclo de cuartas.', ['F7:id05', 'F7alt:id21', 'Bb7:id05', 'Bb7#11:id18', 'Eb7:id05', 'Eb7alt:id21', 'Abmaj7:id01', 'Ab6:id04']),
                makeTune('sw_19', 'Honeysuckle Rose', 'Fa Mayor', 142, 'swing', 'Clásico de Fats Waller ideal para variaciones GMC sobre II–V repetidos.', ['Gm7:id02', 'C7:id05', 'Gm7:id02', 'C7alt:id21', 'Fmaj7:id01', 'F7:id05', 'Bbmaj7:id04', 'Bdim7:id14']),
                makeTune('sw_20', 'Have You Met Miss Jones', 'Fa Mayor', 146, 'swing', 'Puente famoso por sus modulaciones por terceras mayores (B♭–G♭–D).', ['Fmaj7:id01', 'D7alt:id21', 'Gm7:id02', 'C7:id05', 'Bbmaj7:id01', 'Abm7:id02', 'Db7:id05', 'Gbmaj7:id04'])
            ]
        },
        {
            id: 'bebop_hardbop',
            name: 'Bebop / Hard Bop',
            shortName: 'Bebop / Hard Bop',
            tunes: [
                makeTune('bp_01', 'Confirmation', 'Fa Mayor', 168, 'swing', 'Obra maestra de Charlie Parker con cadena descendente de II–V.', ['Fmaj7:id01', 'Em7b5:id20', 'A7alt:id21', 'Dm7:id02', 'Cm7:id02', 'F7:id05', 'Bbmaj7:id04', 'G7#11:id18']),
                makeTune('bp_02', 'Donna Lee', 'La♭ Mayor', 176, 'swing', 'Línea bebop vertiginosa sobre los cambios de Indiana.', ['Abmaj7:id01', 'F7b9:id12', 'Bb7:id05', 'Bb7#11:id18', 'Bbm7:id02', 'Eb7alt:id21', 'Abmaj7:id01', 'Eb7:id05']),
                makeTune('bp_03', 'Ornithology', 'Sol Mayor', 166, 'swing', 'Contrafact de Charlie Parker basado en How High the Moon.', ['Gmaj7:id01', 'Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id04', 'Am7b5:id20']),
                makeTune('bp_04', 'Anthropology', 'Si♭ Mayor', 180, 'swing', 'Rhythm Changes clásico del repertorio bebop.', ['Bbmaj7:id01', 'G7alt:id21', 'Cm7:id02', 'F7:id05', 'Dm7:id03', 'G7b9:id12', 'Cm7:id02', 'F7alt:id21']),
                makeTune('bp_05', 'Yardbird Suite', 'Do Mayor', 158, 'swing', 'Estándar de Parker con backdoor Fm7–B♭7 y giro a Re7.', ['Cmaj7:id01', 'Fm7:id02', 'Bb7#11:id18', 'Cmaj7:id01', 'D7#11:id18', 'Dm7:id02', 'G7alt:id21', 'Cmaj7:id04']),
                makeTune('bp_06', 'Scrapple from the Apple', 'Fa Mayor', 164, 'swing', 'Combina sección A de Honeysuckle Rose con puente Rhythm Changes.', ['Gm7:id02', 'C7:id05', 'Gm7:id02', 'C7alt:id21', 'Fmaj7:id01', 'Bbmaj7:id04', 'Am7:id03', 'D7alt:id21']),
                makeTune('bp_07', 'Joy Spring', 'Fa Mayor', 156, 'swing', 'Tema luminoso de Clifford Brown modulando medio tono arriba.', ['Fmaj7:id01', 'Gm7:id02', 'C7:id05', 'Fmaj7:id04', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id01', 'Gbmaj7:id04']),
                makeTune('bp_08', 'Cherokee (Sección B)', 'Si♭ Mayor', 188, 'swing', 'Famosa sección B con modulaciones descendentes por tonos enteros.', ['C#m7:id02', 'F#7:id05', 'Bmaj7:id01', 'Bm7:id02', 'E7:id05', 'Amaj7:id01', 'Am7:id02', 'D7:id05']),
                makeTune('bp_09', 'Oleo', 'Si♭ Mayor', 176, 'swing', 'Rhythm Changes de Sonny Rollins con puente en ciclo de dominantes.', ['Bbmaj7:id01', 'G7b9:id12', 'Cm7:id02', 'F7alt:id21', 'D7:id05', 'G7:id05', 'C7#11:id18', 'F7alt:id21']),
                makeTune('bp_10', 'Airegin', 'Fa Menor', 172, 'swing', 'Clásico Hard Bop de Sonny Rollins con transiciones rápidas.', ['Fm7:id02', 'C7alt:id21', 'Fm7:id15', 'F7alt:id21', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id01', 'Dbmaj7:id04']),
                makeTune('bp_11', 'Four', 'Mi♭ Mayor', 162, 'swing', 'Tema emblemático de Miles Davis con cambio a E♭m7–A♭7.', ['Ebmaj7:id01', 'Ebm7:id02', 'Ab7:id05', 'Fm7:id02', 'Abm7:id02', 'Db7#11:id18', 'Ebmaj7:id01', 'Bb7alt:id21']),
                makeTune('bp_12', 'Tune Up', 'Re Mayor', 154, 'swing', 'Tres cadencias II–V–I descendiendo por tonos: Re → Do → Si♭.', ['Em7:id02', 'A7:id05', 'Dmaj7:id01', 'Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'Cm7:id02', 'F7:id05']),
                makeTune('bp_13', 'Moment\'s Notice', 'Mi♭ Mayor', 174, 'swing', 'Obra maestra Hard Bop de John Coltrane con II–V cromáticos.', ['Em7:id02', 'A7:id05', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id01', 'Abm7:id02', 'Db7#11:id18', 'Dm7:id02']),
                makeTune('bp_14', 'Giant Steps (Ciclo Coltrane)', 'Si / Sol / Mi♭', 168, 'swing', 'Progresión simétrica por terceras mayores: reto definitivo de enlace GMC.', ['Bmaj7:id01', 'D7:id05', 'Gmaj7:id01', 'Bb7:id05', 'Ebmaj7:id01', 'Am7:id02', 'D7:id05', 'Gmaj7:id01']),
                makeTune('bp_15', 'Lazy Bird', 'Sol Mayor', 164, 'swing', 'Hard Bop de Coltrane con sustitución por tercera mayor en compases 3–4.', ['Am7:id02', 'D7:id05', 'Cm7:id02', 'F7:id05', 'Gmaj7:id01', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04']),
                makeTune('bp_16', 'Groovin\' High', 'Mi♭ Mayor', 160, 'swing', 'Clásico bebop de Dizzy Gillespie sobre Whispering.', ['Ebmaj7:id01', 'Am7:id02', 'D7:id05', 'Ebmaj7:id01', 'Gm7:id02', 'C7alt:id21', 'Fm7:id02', 'Bb7:id05']),
                makeTune('bp_17', 'A Night in Tunisia', 'Re Menor', 152, 'swing', 'Alternancia exótica E♭7#11 ↔ Dm7 con puente iiø–V7–i.', ['Eb7#11:id18', 'Dm7:id02', 'Eb7#11:id18', 'Dm(maj7):id15', 'Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'A7b9:id12']),
                makeTune('bp_18', 'Moose the Mooche', 'Si♭ Mayor', 178, 'swing', 'Rhythm Changes de Parker ideal para practicar enlaces rápidos.', ['Bbmaj7:id01', 'G7alt:id21', 'Cm7:id02', 'F7:id05', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id04', 'Edim7:id14']),
                makeTune('bp_19', 'Stablemates', 'Re♭ Mayor', 150, 'swing', 'Tema de Benny Golson con movimiento cromático de II–V.', ['Em7:id02', 'A7:id05', 'Ebm7:id02', 'Ab7:id05', 'Dbmaj7:id01', 'Gm7:id02', 'C7alt:id21', 'Fm7:id02']),
                makeTune('bp_20', 'Along Came Betty', 'La♭ Mayor', 138, 'swing', 'Clásico Hard Bop de Benny Golson con armonía sofisticada.', ['Bbm7:id02', 'Bm7:id02', 'E7:id05', 'Bbm7:id02', 'Eb7alt:id21', 'Abmaj7:id01', 'Gm7b5:id20', 'C7alt:id21'])
            ]
        },
        {
            id: 'bossa_nova',
            name: 'Bossa Nova',
            shortName: 'Bossa Nova',
            tunes: [
                makeTune('bn_01', 'The Girl from Ipanema', 'Fa Mayor', 124, 'bossa', 'Clásico de Jobim con II7#11 Lidio Dominante y resolución suave.', ['Fmaj7:id01', 'Fmaj7:id04', 'G7#11:id18', 'G7#11:id18', 'Gm7:id02', 'Gb7#11:id18', 'Fmaj7:id01', 'C7b9:id12']),
                makeTune('bn_02', 'Blue Bossa', 'Do Menor', 132, 'bossa', 'Estándar imprescindible de Kenny Dorham con modulación a Re♭ Mayor.', ['Cm7:id02', 'Fm7:id02', 'Dm7b5:id20', 'G7b9:id12', 'Cm7:id02', 'Ebm7:id02', 'Ab7:id05', 'Dbmaj7:id04']),
                makeTune('bn_03', 'Wave', 'Re Mayor', 128, 'bossa', 'Armonía magistral de Jobim con acorde disminuido y descenso cromático.', ['Dmaj7:id01', 'Bbdim7:id14', 'Am7:id02', 'D7b9:id12', 'Gmaj7:id04', 'Gm7:id02', 'F#7alt:id21', 'B7b9:id12']),
                makeTune('bn_04', 'Corcovado (Quiet Nights)', 'Do Mayor', 118, 'bossa', 'Movimiento sensual desde D7#11 hacia Dm7 y Cmaj7.', ['Am6:id02', 'Abdim7:id14', 'Gm7:id02', 'C7b9:id12', 'Fmaj7:id04', 'Fm7:id02', 'Em7:id03', 'A7b9:id12']),
                makeTune('bn_05', 'Desafinado', 'Fa Mayor', 126, 'bossa', 'Famosa tensión b5 sobre G7#11 y giro cromático a G♭maj7.', ['Fmaj7:id01', 'G7#11:id18', 'Gm7:id02', 'C7b9:id12', 'Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'Gb7#11:id18']),
                makeTune('bn_06', 'Black Orpheus (Manhã de Carnaval)', 'La Menor', 116, 'bossa', 'Bossa menor lírica de Luiz Bonfá con cadencia a Do Mayor.', ['Am7:id02', 'Bm7b5:id20', 'E7b9:id12', 'Am7:id02', 'Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'E7alt:id21']),
                makeTune('bn_07', 'How Insensitive (Insensatez)', 'Re Menor', 110, 'bossa', 'Línea de bajo descendente inspirada en el Preludio en Mi menor de Chopin.', ['Dm7:id02', 'C#dim7:id14', 'Cm6:id02', 'G7#11:id18', 'Bbmaj7:id04', 'Em7b5:id20', 'A7b9:id12', 'Dm(maj7):id15']),
                makeTune('bn_08', 'Meditation (Meditação)', 'Do Mayor', 120, 'bossa', 'Alternancia serena entre Cmaj7 y B7alt antes de resolver en Dm7–G7.', ['Cmaj7:id01', 'Cmaj7:id04', 'B7alt:id21', 'B7alt:id21', 'Dm7:id02', 'G7b9:id12', 'Cmaj7:id01', 'Em7:id03']),
                makeTune('bn_09', 'One Note Samba', 'Si♭ Mayor', 136, 'bossa', 'Descenso cromático Dm7 → D♭7 → Cm7 → B7#11 con nota pedal.', ['Dm7:id02', 'Db7#11:id18', 'Cm7:id02', 'B7#11:id18', 'Bbmaj7:id01', 'Eb7#11:id18', 'Cm7:id02', 'F7b9:id12']),
                makeTune('bn_10', 'Triste', 'La Mayor', 124, 'bossa', 'Elegante bossa de Jobim con intercambio modal IV mayor → IV menor.', ['Amaj7:id01', 'Fmaj7:id04', 'Amaj7:id01', 'Em7:id02', 'A7b9:id12', 'Dmaj7:id04', 'Dm7:id02', 'C#m7:id03']),
                makeTune('bn_11', 'Recorda Me', 'La Menor', 142, 'bossa', 'Bossa/Latin Jazz de Joe Henderson con descensos en II–V–I.', ['Am6:id02', 'Cm6:id02', 'Cm7:id02', 'F7:id05', 'Bbmaj7:id01', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04']),
                makeTune('bn_12', 'Chega de Saudade', 'Re Menor', 126, 'bossa', 'El primer gran clásico de la Bossa Nova con puente en Re Mayor.', ['Dm7:id02', 'E7#11:id18', 'Em7b5:id20', 'A7b9:id12', 'Dm7:id02', 'D7b9:id12', 'Gm7:id02', 'A7alt:id21']),
                makeTune('bn_13', 'Dindi', 'Mi♭ Mayor', 112, 'bossa', 'Balada bossa con suave oscilación E♭maj7 ↔ D♭maj7.', ['Ebmaj7:id01', 'Dbmaj7:id04', 'Ebmaj7:id01', 'Dbmaj7:id04', 'Fm7:id02', 'Bb7b9:id12', 'Gm7:id03', 'C7alt:id21']),
                makeTune('bn_14', 'Água de Beber', 'La Menor', 136, 'bossa', 'Rítmica fresca con cadencia menor y acorde F7#11.', ['Am7:id02', 'Bm7b5:id20', 'E7b9:id12', 'Am7:id02', 'F7#11:id18', 'E7alt:id21', 'Am7:id15', 'E7b9:id12']),
                makeTune('bn_15', 'Watch What Happens', 'Mi♭ Mayor', 124, 'bossa', 'Progresión limpia de Michel Legrand con giro II–V hacia el IV grado.', ['Ebmaj7:id01', 'Fm7:id02', 'Bb7:id05', 'Ebmaj7:id04', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04', 'Db7#11:id18']),
                makeTune('bn_16', 'The Gentle Rain', 'La Menor', 108, 'bossa', 'Bossa melancólica de Luiz Bonfá con armonía diatónica y alterada.', ['Am7:id02', 'Dm7:id02', 'G7:id05', 'Cmaj7:id01', 'Fmaj7:id04', 'Bm7b5:id20', 'E7alt:id21', 'Am(maj7):id15']),
                makeTune('bn_17', 'Summer Samba (So Nice)', 'Fa Mayor', 132, 'bossa', 'Bossa luminosa de Marcos Valle con enlace Fmaj7 → G7#11 → Gm7.', ['Fmaj7:id01', 'G7#11:id18', 'Gm7:id02', 'C7:id05', 'Am7:id03', 'D7b9:id12', 'Gm7:id02', 'C7alt:id21']),
                makeTune('bn_18', 'Fotografia', 'Mi♭ Mayor', 120, 'bossa', 'Tema cinematográfico de Jobim con enlaces cromáticos cerrados.', ['Ebmaj7:id01', 'Edim7:id14', 'Fm7:id02', 'Bb7b9:id12', 'Gm7:id03', 'Gb7#11:id18', 'Fm7:id02', 'Bb7alt:id21']),
                makeTune('bn_19', 'O Barquinho (Little Boat)', 'Si♭ Mayor', 130, 'bossa', 'Progresión ligera que modula por tonos enteros hacia La♭.', ['Bbmaj7:id01', 'Eb7#11:id18', 'Dm7:id03', 'G7b9:id12', 'Cm7:id02', 'F7:id05', 'Bbm7:id02', 'Eb7:id05']),
                makeTune('bn_20', 'Vivo Sonhando (Dreamer)', 'Sol Mayor', 118, 'bossa', 'Armonía poética de Jobim con resolución suave por semitonos.', ['Gmaj7:id01', 'F#7alt:id21', 'Bm7:id02', 'E7b9:id12', 'Am7:id02', 'Ab7#11:id18', 'Gmaj7:id04', 'D7alt:id21'])
            ]
        },
        {
            id: 'jazz_blues',
            name: 'Jazz Blues',
            shortName: 'Jazz Blues',
            tunes: [
                makeTune('jb_01', 'Jazz Blues Clásico en Si♭', 'Si♭ Blues', 120, 'swing', 'Blues de 12 compases con #IVdim7 y turnaround II–V.', ['Bb7:id05', 'Eb7#11:id18', 'Bb7:id05', 'Fm7:id02', 'Eb7#11:id18', 'Edim7:id14', 'Bb7:id05', 'G7alt:id21', 'Cm7:id02', 'F7alt:id21', 'Bb7:id05', 'F7alt:id21']),
                makeTune('jb_02', 'Jazz Blues Clásico en Fa', 'Fa Blues', 122, 'swing', 'Forma de 12 compases en Fa (clave de Billie\'s Bounce y Now\'s the Time).', ['F7:id05', 'Bb7#11:id18', 'F7:id05', 'Cm7:id02', 'Bb7#11:id18', 'Bdim7:id14', 'F7:id05', 'D7alt:id21', 'Gm7:id02', 'C7alt:id21', 'F7:id05', 'C7alt:id21']),
                makeTune('jb_03', 'Jazz Blues Clásico en Do', 'Do Blues', 118, 'swing', 'Blues de jazz en Do con dominantes Mixo #4 y Mixo Alt.', ['C7:id05', 'F7#11:id18', 'C7:id05', 'Gm7:id02', 'F7#11:id18', 'F#dim7:id14', 'C7:id05', 'A7alt:id21', 'Dm7:id02', 'G7alt:id21', 'C7:id05', 'G7alt:id21']),
                makeTune('jb_04', 'Jazz Blues en Sol', 'Sol Blues', 124, 'swing', 'Tonalidad muy resonante para guitarra y requinto.', ['G7:id05', 'C7#11:id18', 'G7:id05', 'Dm7:id02', 'C7#11:id18', 'C#dim7:id14', 'G7:id05', 'E7alt:id21', 'Am7:id02', 'D7alt:id21', 'G7:id05', 'D7alt:id21']),
                makeTune('jb_05', 'Jazz Blues en Mi♭', 'Mi♭ Blues', 118, 'swing', 'Blues de jazz en Mi♭ con enlace II–V hacia el IV grado.', ['Eb7:id05', 'Ab7#11:id18', 'Eb7:id05', 'Bbm7:id02', 'Ab7#11:id18', 'Adim7:id14', 'Eb7:id05', 'C7alt:id21', 'Fm7:id02', 'Bb7alt:id21', 'Eb7:id05', 'Bb7alt:id21']),
                makeTune('jb_06', 'Minor Blues en Do menor', 'Do Menor', 112, 'swing', 'Blues menor clásico con ♭VI7#11 (A♭7#11) → V7alt (G7alt).', ['Cm7:id02', 'Fm7:id02', 'Cm7:id02', 'Cm7:id15', 'Fm7:id02', 'Fm7:id02', 'Cm7:id02', 'Cm7:id02', 'Ab7#11:id18', 'G7alt:id21', 'Cm7:id02', 'G7b9:id12']),
                makeTune('jb_07', 'Minor Blues en Sol menor', 'Sol Menor', 114, 'swing', 'Blues menor en Sol con E♭7#11 y D7alt.', ['Gm7:id02', 'Cm7:id02', 'Gm7:id02', 'Gm7:id15', 'Cm7:id02', 'Cm7:id02', 'Gm7:id02', 'Gm7:id02', 'Eb7#11:id18', 'D7alt:id21', 'Gm7:id02', 'D7b9:id12']),
                makeTune('jb_08', 'Minor Blues en Re menor', 'Re Menor', 114, 'swing', 'Blues menor en Re ideal para estudiar Dórico y Mixo Alt.', ['Dm7:id02', 'Gm7:id02', 'Dm7:id02', 'Dm7:id15', 'Gm7:id02', 'Gm7:id02', 'Dm7:id02', 'Dm7:id02', 'Bb7#11:id18', 'A7alt:id21', 'Dm7:id02', 'A7b9:id12']),
                makeTune('jb_09', 'Bird Blues (Blues for Alice en Fa)', 'Fa Mayor', 142, 'swing', 'Famosa rearmonización bebop de Charlie Parker con cascada de II–V.', ['Fmaj7:id01', 'Em7b5:id20', 'A7alt:id21', 'Dm7:id02', 'Cm7:id02', 'F7:id05', 'Bb7#11:id18', 'Bbm7:id02', 'Am7:id03', 'Abm7:id02', 'Gm7:id02', 'C7alt:id21']),
                makeTune('jb_10', 'Parker Blues en Si♭', 'Si♭ Mayor', 144, 'swing', 'Bird Blues transportado a Si♭ para practicar enlaces cromáticos.', ['Bbmaj7:id01', 'Am7b5:id20', 'D7alt:id21', 'Gm7:id02', 'Fm7:id02', 'Bb7:id05', 'Eb7#11:id18', 'Ebm7:id02', 'Dm7:id03', 'Dbm7:id02', 'Cm7:id02', 'F7alt:id21']),
                makeTune('jb_11', 'All Blues (Estilo Miles Davis)', 'Sol Blues', 116, 'swing', 'Blues modal con paso D7#11 → E♭7#11 → D7alt.', ['G7:id05', 'G7:id05', 'G7:id05', 'G7:id05', 'Gm7:id02', 'Gm7:id02', 'G7:id05', 'G7:id05', 'D7#11:id18', 'Eb7#11:id18', 'D7alt:id21', 'G7:id05']),
                makeTune('jb_12', 'Footprints (Wayne Shorter)', 'Do Menor', 124, 'swing', 'Blues menor moderno con turnaround F#m7b5 → F7#11 → E7alt → A7alt.', ['Cm7:id02', 'Cm7:id02', 'Cm7:id02', 'Cm7:id02', 'Fm7:id02', 'Fm7:id02', 'Cm7:id02', 'Cm7:id02', 'F#m7b5:id20', 'F7#11:id18', 'E7alt:id21', 'A7alt:id21']),
                makeTune('jb_13', 'Equinox (John Coltrane)', 'Do# Menor', 108, 'swing', 'Blues menor profundo con cadencia A7#11 → G#7alt.', ['C#m7:id02', 'C#m7:id02', 'C#m7:id02', 'C#m7:id02', 'F#m7:id02', 'F#m7:id02', 'C#m7:id02', 'C#m7:id02', 'A7#11:id18', 'G#7alt:id21', 'C#m7:id02', 'G#7alt:id21']),
                makeTune('jb_14', 'Stolen Moments (Oliver Nelson)', 'Do Menor', 112, 'swing', 'Blues menor elegante con ascensos paralelos en compases 9–10.', ['Cm7:id02', 'Cm7:id02', 'Cm7:id02', 'Cm7:id02', 'Fm7:id02', 'Fm7:id02', 'Cm7:id02', 'Cm7:id02', 'Dm7:id02', 'Ebm7:id02', 'Fm7:id02', 'G7alt:id21']),
                makeTune('jb_15', 'Straight, No Chaser', 'Si♭ Blues', 136, 'swing', 'Blues de Thelonious Monk con fuerte empuje rítmico y tritonos.', ['Bb7:id05', 'Eb7:id05', 'Bb7:id05', 'Bb7#11:id18', 'Eb7:id05', 'Edim7:id14', 'Bb7:id05', 'G7alt:id21', 'Cm7:id02', 'F7alt:id21', 'Bb7:id05', 'F7:id05']),
                makeTune('jb_16', 'Tenor Madness', 'Si♭ Blues', 148, 'swing', 'Blues swing rápido de Sonny Rollins.', ['Bb7:id05', 'Eb7:id05', 'Bb7:id05', 'Fm7:id02', 'Eb7:id05', 'Edim7:id14', 'Bb7:id05', 'G7b9:id12', 'Cm7:id02', 'F7:id05', 'Bb7:id05', 'F7alt:id21']),
                makeTune('jb_17', 'Bags\' Groove', 'Fa Blues', 114, 'swing', 'Blues relajado de Milt Jackson ideal para explorar voicings abiertos.', ['F7:id05', 'Bb7:id05', 'F7:id05', 'F7#11:id18', 'Bb7:id05', 'Bdim7:id14', 'F7:id05', 'D7alt:id21', 'Gm7:id02', 'C7:id05', 'F7:id05', 'C7alt:id21']),
                makeTune('jb_18', 'Freddie Freeloader', 'Si♭ Blues', 116, 'swing', 'Blues de Kind of Blue con famoso acorde A♭7#11 en los compases 11–12.', ['Bb7:id05', 'Bb7:id05', 'Bb7:id05', 'Bb7:id05', 'Eb7:id05', 'Eb7:id05', 'Bb7:id05', 'Bb7:id05', 'F7:id05', 'Eb7:id05', 'Ab7#11:id18', 'Ab7#11:id18']),
                makeTune('jb_19', 'Sandu (Clifford Brown)', 'Mi♭ Blues', 124, 'swing', 'Blues con elegancia Hard Bop en Mi♭.', ['Eb7:id05', 'Ab7:id05', 'Eb7:id05', 'Bbm7:id02', 'Ab7:id05', 'Adim7:id14', 'Eb7:id05', 'C7alt:id21', 'Fm7:id02', 'Bb7alt:id21', 'Eb7:id05', 'Bb7:id05']),
                makeTune('jb_20', 'West Coast Blues (Wes Montgomery)', 'Si♭ Blues', 132, 'swing', 'Jazz Blues en 3/4 (adaptado en 12 compases) con acordes de paso.', ['Bb7:id05', 'Eb7#11:id18', 'Bb7:id05', 'Fm7:id02', 'Eb7:id05', 'Ebm7:id02', 'Dm7:id03', 'Dbm7:id02', 'Cm7:id02', 'F7alt:id21', 'Bb7:id05', 'F7alt:id21'])
            ]
        },
        {
            id: 'jazz_modal',
            name: 'Jazz Modal',
            shortName: 'Jazz Modal',
            tunes: [
                makeTune('md_01', 'So What', 'Re Dórico → Mi♭ Dórico', 132, 'modal', 'Estudio modal clásico de Miles Davis: 4 compases Dórico + salto medio tono.', ['Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Ebm7:id02', 'Ebm7:id02', 'Dm7:id02', 'Dm7:id02']),
                makeTune('md_02', 'Impressions', 'Re Dórico → Mi♭ Dórico', 164, 'modal', 'Versión rápida de Coltrane sobre la estructura de So What.', ['Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Ebm7:id02', 'Ebm7:id02', 'Dm7:id02', 'Dm7:id02']),
                makeTune('md_03', 'Maiden Voyage', 'Acordes Sus4 Modales', 118, 'modal', 'Cuatro centros modales suspendidos de Herbie Hancock.', ['D7sus4:id05', 'D7sus4:id05', 'F7sus4:id05', 'F7sus4:id05', 'Eb7sus4:id05', 'Eb7sus4:id05', 'Dbm7:id02', 'Dbm7:id02']),
                makeTune('md_04', 'Cantaloupe Island', 'Fa Dórico / Re♭7 / Re Dórico', 116, 'modal', 'Groove modal de Herbie Hancock conectando 3 áreas sonoras.', ['Fm7:id02', 'Fm7:id02', 'Db7#11:id18', 'Db7#11:id18', 'Dm7:id02', 'Dm7:id02', 'Fm7:id02', 'Fm7:id02']),
                makeTune('md_05', 'Little Sunflower', 'Re Dórico → Mi♭ Lidio', 120, 'modal', 'Clásico de Freddie Hubbard contrastando Dórico con Lidio.', ['Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Dm7:id02', 'Ebmaj7:id04', 'Ebmaj7:id04', 'Dmaj7:id04', 'Dm7:id02']),
                makeTune('md_06', 'Milestones (1958)', 'Sol Dórico → La Eólico', 160, 'modal', 'Contraste entre Sol Dórico y La Eólico.', ['Gm7:id02', 'Gm7:id02', 'Gm7:id02', 'Gm7:id02', 'Am7:id06', 'Am7:id06', 'Gm7:id02', 'Gm7:id02']),
                makeTune('md_07', 'Passion Dance', 'Fa Mixolidio / Dórico', 168, 'modal', 'Energía cuartal de McCoy Tyner sobre pedal de Fa.', ['F7sus4:id05', 'F7sus4:id05', 'Fm7:id02', 'Fm7:id02', 'Eb7sus4:id05', 'F7sus4:id05', 'Gb7#11:id18', 'F7sus4:id05']),
                makeTune('md_08', 'Flamenco Sketches', '5 Modos Sucesivos', 78, 'ballad', 'Cinco áreas modales: C Jónico, A♭ Mixolidio, B♭ Jónico, D Mix b2b6, G Dórico.', ['Cmaj7:id01', 'Ab7:id05', 'Bbmaj7:id01', 'D7b9:id12', 'Gm7:id02', 'Cmaj7:id04', 'D7b9:id12', 'Gm7:id02']),
                makeTune('md_09', 'Freedom Jazz Dance', 'Si♭ Mixolidio / Modal', 142, 'modal', 'Groove cuartal de Eddie Harris con desplazamientos cromáticos.', ['Bb7:id05', 'Bb7:id05', 'Eb7#11:id18', 'Bb7:id05', 'Gb7#11:id18', 'F7sus4:id05', 'Bb7:id05', 'Bb7:id05']),
                makeTune('md_10', 'Speak No Evil', 'Do Menor Modal', 132, 'modal', 'Armonía misteriosa de Wayne Shorter mezclando Dórico y Lidio.', ['Cm7:id02', 'Dbmaj7:id04', 'Cm7:id02', 'Dbmaj7:id04', 'Fm7:id02', 'Ebmaj7:id04', 'Dm7b5:id20', 'G7alt:id21']),
                makeTune('md_11', 'Dolphin Dance', 'Mi♭ Mayor / Modal', 124, 'modal', 'Obra maestra de Herbie Hancock enlazando centros modales no funcionales.', ['Ebmaj7:id01', 'Cm7:id02', 'Fm7:id02', 'Bb7sus4:id05', 'Em7:id02', 'A7:id05', 'Dmaj7:id04', 'Dm7:id02']),
                makeTune('md_12', 'Inner Urge', 'Lidio / Menor Melódica', 158, 'modal', 'Estudio moderno de Joe Henderson recorriendo acordes Lidio y semidisminuidos.', ['F#m7b5:id20', 'Fmaj7#11:id04', 'Ebmaj7#11:id04', 'Dbmaj7#11:id04', 'Cmaj7#11:id04', 'Bbmaj7#11:id04', 'Abmaj7#11:id04', 'G7alt:id21']),
                makeTune('md_13', 'Nardis', 'Mi Frigio / Menor Armónica', 126, 'modal', 'Tema enigmático de Miles Davis con color Frigio y Lidio.', ['Em7:id03', 'Fmaj7:id04', 'B7b9:id12', 'Cmaj7:id04', 'Am7:id02', 'Fmaj7:id04', 'Em7:id03', 'B7alt:id21']),
                makeTune('md_14', 'Afro Blue', 'Fa Dórico Modal', 148, 'modal', 'Clásico afro-jazz en Fa Dórico con giros a B♭m7 y E♭7.', ['Fm7:id02', 'Fm7:id02', 'Bbm7:id02', 'Fm7:id02', 'Eb7:id05', 'Dbmaj7:id04', 'C7alt:id21', 'Fm7:id02']),
                makeTune('md_15', 'Song for My Father (Modal)', 'Fa Menor / E♭7', 124, 'bossa', 'Groove icónico de Horace Silver con movimiento Fm7–E♭7–D♭7–C7.', ['Fm7:id02', 'Fm7:id02', 'Eb7:id05', 'Eb7:id05', 'Db7#11:id18', 'C7alt:id21', 'Fm7:id02', 'Fm7:id02']),
                makeTune('md_16', 'Red Clay', 'Do# Menor Modal', 118, 'modal', 'Jazz-funk modal de Freddie Hubbard con cambios por terceras.', ['C#m7:id02', 'Bm7:id02', 'Am7:id02', 'Ab7alt:id21', 'C#m7:id02', 'Bm7:id02', 'Gmaj7:id04', 'F#7sus4:id05']),
                makeTune('md_17', 'Cold Duck Time', 'Fa7 / Si♭7 Groove', 112, 'modal', 'Groove modal de Eddie Harris alternando F7 y B♭7.', ['F7:id05', 'Bb7#11:id18', 'F7:id05', 'Bb7#11:id18', 'Gm7:id02', 'C7sus4:id05', 'F7:id05', 'C7alt:id21']),
                makeTune('md_18', 'Watermelon Man (Modal)', 'Fa7 / Si♭7 / Do7', 116, 'modal', 'Groove soul-jazz modal ideal para aplicar pares GMC rítmicos.', ['F7:id05', 'F7:id05', 'Bb7:id05', 'F7:id05', 'C7:id05', 'Bb7:id05', 'C7:id05', 'F7:id05']),
                makeTune('md_19', 'Strasbourg / St. Denis', 'La♭ Mayor / Fa Menor', 118, 'modal', 'Groove moderno de Roy Hargrove con enlaces muy suaves.', ['Bbm7:id02', 'Cm7:id03', 'Dbmaj7:id04', 'C7alt:id21', 'Fm7:id02', 'Eb7sus4:id05', 'Dbmaj7:id04', 'C7b9:id12']),
                makeTune('md_20', 'Chameleon (Estudio Dórico)', 'Si♭ Dórico → Mi♭7', 108, 'modal', 'Vamp modal de dos acordes perfecto para practicar todas las combinaciones GMC.', ['Bbm7:id02', 'Eb7:id05', 'Bbm7:id02', 'Eb7#11:id18', 'Bbm7:id02', 'Eb7:id05', 'Bbm7:id15', 'Eb7#11:id18'])
            ]
        },
        {
            id: 'ballad_modern',
            name: 'Balada / Jazz Moderno',
            shortName: 'Balada / Moderno',
            tunes: [
                makeTune('bm_01', 'Balada Menor Melódica en Re', 'Re Menor', 74, 'ballad', 'Recorre Dórico ♮7, Locrio ♮2, Mixo Alt y Lidio #5.', ['Dm(maj7):id15', 'Bm7b5:id20', 'E7alt:id21', 'Amaj7#5:id17', 'Gm7:id02', 'C7#11:id18', 'Fmaj7:id04', 'A7b9b13:id12']),
                makeTune('bm_02', 'Body and Soul', 'Re♭ Mayor', 70, 'ballad', 'La balada de jazz por excelencia con puente en Re Mayor.', ['Ebm7:id02', 'Bb7b9:id12', 'Ebm7:id02', 'Ab7:id05', 'Dbmaj7:id01', 'Gb7#11:id18', 'Fm7:id03', 'Bb7alt:id21']),
                makeTune('bm_03', '\'Round Midnight', 'Mi♭ Menor', 68, 'ballad', 'Obra maestra de Thelonious Monk cargada de cromatismos y tensiones.', ['Ebm7:id02', 'Cm7b5:id20', 'Fm7b5:id20', 'Bb7alt:id21', 'Ebm(maj7):id15', 'Abm7:id02', 'Db7#11:id18', 'Bb7b9:id12']),
                makeTune('bm_04', 'In a Sentimental Mood', 'Re Menor', 72, 'ballad', 'Cliché de línea descendente en Re menor de Duke Ellington.', ['Dm7:id02', 'Dm(maj7):id15', 'Dm7:id02', 'G7#11:id18', 'Gm7:id02', 'C7:id05', 'Fmaj7:id01', 'A7alt:id21']),
                makeTune('bm_05', 'My Funny Valentine', 'Do Menor', 72, 'ballad', 'Balada inmortal con descenso cromático sobre tónica menor.', ['Cm7:id02', 'Cm(maj7):id15', 'Cm7:id02', 'Cm6:id02', 'Abmaj7:id04', 'Fm7:id02', 'Dm7b5:id20', 'G7alt:id21']),
                makeTune('bm_06', 'Blue in Green', 'Sol Menor / Re Menor', 66, 'ballad', 'Balada de 10 compases de Bill Evans / Miles Davis rica en Menor Melódica.', ['Bbmaj7#11:id04', 'A7alt:id21', 'Dm7:id02', 'E7alt:id21', 'Am7:id02', 'Dm7:id02', 'Gm7:id02', 'A7b9:id12']),
                makeTune('bm_07', 'Naima', 'La♭ Mayor (Pedal)', 68, 'ballad', 'Balada contemplativa de John Coltrane sobre pedales de Mi♭ y Si♭.', ['Bbm7:id02', 'Ebm7:id02', 'Amaj7#11:id04', 'Abmaj7:id01', 'Bmaj7#11:id04', 'Bbm7:id02', 'Gbmaj7#11:id04', 'Abmaj7:id01']),
                makeTune('bm_08', 'Misty', 'Mi♭ Mayor', 72, 'ballad', 'Balada clásica de Erroll Garner con cadencia hacia el IV grado y backdoor A♭m7–D♭7.', ['Ebmaj7:id01', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id04', 'Abm7:id02', 'Db7#11:id18', 'Ebmaj7:id01', 'Cm7:id02']),
                makeTune('bm_09', 'Skylark', 'Mi♭ Mayor', 70, 'ballad', 'Balada de Hoagy Carmichael con modulaciones expresivas.', ['Ebmaj7:id01', 'Cm7:id02', 'Fm7:id02', 'Bb7b9:id12', 'Gm7:id03', 'C7alt:id21', 'Fm7:id02', 'Bb7alt:id21']),
                makeTune('bm_10', 'Polka Dots and Moonbeams', 'Fa Mayor', 74, 'ballad', 'Turnarounds líricos en Fa Mayor con enlace suave.', ['Fmaj7:id01', 'Dm7:id02', 'Gm7:id02', 'C7:id05', 'Am7:id03', 'D7b9:id12', 'Gm7:id02', 'C7alt:id21']),
                makeTune('bm_11', 'Darn That Dream', 'Sol Mayor', 70, 'ballad', 'Balada de gran riqueza armónica con sustituciones cromáticas.', ['Gmaj7:id01', 'B7b9:id12', 'Em7:id02', 'Eb7#11:id18', 'D7:id05', 'Am7:id02', 'D7alt:id21', 'Gmaj7:id04']),
                makeTune('bm_12', 'Lover Man', 'Fa Mayor', 72, 'ballad', 'Inicia en II–V (Dm7–G7 / Gm7–C7) antes de reposar en Fa.', ['Dm7:id02', 'G7:id05', 'Gm7:id02', 'C7alt:id21', 'Fmaj7:id01', 'Bb7#11:id18', 'Am7:id03', 'D7alt:id21']),
                makeTune('bm_13', 'You Don\'t Know What Love Is', 'Fa Menor', 70, 'ballad', 'Balada menor intensa con color de Menor Armónica.', ['Fm7:id02', 'Db7#11:id18', 'C7b9:id12', 'Fm7:id02', 'Bbm7:id02', 'Eb7:id05', 'Abmaj7:id01', 'C7alt:id21']),
                makeTune('bm_14', 'Chelsea Bridge', 'Re♭ Mayor', 68, 'ballad', 'Obra maestra moderna de Billy Strayhorn usando acordes m(maj7) paralelos.', ['Bbm(maj7):id15', 'Abm(maj7):id15', 'Gbmaj7#11:id04', 'Fm7:id02', 'Ebm7:id02', 'Ab7alt:id21', 'Dbmaj7:id01', 'Ab7b9:id12']),
                makeTune('bm_15', 'My One and Only Love', 'Do Mayor', 72, 'ballad', 'Balada romántica ideal para voicings cerrados y abiertos.', ['Cmaj7:id01', 'Am7:id06', 'Dm7:id02', 'G7b9:id12', 'Em7:id03', 'A7alt:id21', 'Dm7:id02', 'G7alt:id21']),
                makeTune('bm_16', 'Goodbye Pork Pie Hat', 'Fa Menor / Blues Balada', 66, 'ballad', 'Homenaje de Charles Mingus con dominantes alterados y color blues.', ['F7alt:id21', 'Db7#11:id18', 'Gb7#11:id18', 'B7#11:id18', 'Ebm7:id02', 'Ab7:id05', 'Db7#11:id18', 'C7alt:id21']),
                makeTune('bm_17', 'Infant Eyes', 'Mi♭ Mayor / Moderno', 68, 'ballad', 'Balada moderna de Wayne Shorter de gran belleza modal.', ['Gm7:id02', 'Fm7:id02', 'Ebmaj7#11:id04', 'Db7#11:id18', 'Ebmaj7:id01', 'A7alt:id21', 'Abmaj7#11:id04', 'Bb7sus4:id05']),
                makeTune('bm_18', 'Peace Piece (Estilo Bill Evans)', 'Do Mayor', 64, 'ballad', 'Ostinato meditativo que permite experimentar con los 4 sistemas sobre C.', ['Cmaj7:id01', 'G7sus4:id05', 'Cmaj7:id04', 'Dbmaj7#11:id04', 'Cmaj7:id01', 'F#m7b5:id20', 'G7alt:id21', 'Cmaj7:id04']),
                makeTune('bm_19', 'Central Park West', 'Si Mayor', 70, 'ballad', 'Balada de Coltrane que enlaza II–V–I por terceras menores.', ['C#m7:id02', 'F#7:id05', 'Bmaj7:id01', 'Em7:id02', 'A7:id05', 'Dmaj7:id01', 'Gm7:id02', 'C7:id05']),
                makeTune('bm_20', 'Beatrice (Sam Rivers)', 'Fa Mayor', 106, 'ballad', 'Clásico del jazz moderno con enlaces suaves entre acordes maj7 y m7.', ['Fmaj7:id01', 'Gbmaj7#11:id04', 'Fmaj7:id01', 'Ebmaj7#11:id04', 'Dm7:id02', 'Ebmaj7#11:id04', 'Cm7:id02', 'Bbm7:id02'])
            ]
        }
    ];

    GMC.jazzData = {
        JAZZ_STYLES
    };
})(window);
