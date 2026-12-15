(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const LETTER_TO_DIATONIC = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
    const LETTER_TO_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

    const staffTimers = new WeakMap();

    const highlightStaffNote = (midi, durationMs = 750, rootEl = document, stepNum = null) => {
        if (typeof midi !== 'number') return;
        const scope = rootEl || document;
        const matches = scope.querySelectorAll(`.staff-note-group[data-midi='${midi}']`);
        matches.forEach(el => {
            const prev = staffTimers.get(el);
            if (prev) clearTimeout(prev);
            el.classList.remove('sounding-staff-note');

            const badge = el.querySelector('.staff-step-badge');
            const badgeText = el.querySelector('.staff-step-badge-text');
            if (badge && badgeText) {
                if (stepNum !== null && stepNum !== undefined) {
                    badgeText.textContent = String(stepNum);
                    badge.classList.add('is-visible');
                } else {
                    badge.classList.remove('is-visible');
                }
            }

            el.classList.add('sounding-staff-note');
            const timer = setTimeout(() => {
                el.classList.remove('sounding-staff-note');
                if (badge) badge.classList.remove('is-visible');
                staffTimers.delete(el);
            }, durationMs);
            staffTimers.set(el, timer);
        });
    };

    const svgEl = (tag, attrs = {}) => {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
        return el;
    };

    const getStaffPosition = (writtenMidi, spelling) => {
        const clean = (spelling || 'C').replace('b', '♭').replace('♯', '#');
        const letter = clean[0].toUpperCase();
        const accidental = clean.includes('#') ? '#' : (clean.includes('♭') ? '♭' : '');
        const accOffset = accidental === '#' ? 1 : (accidental === '♭' ? -1 : 0);

        const basePc = LETTER_TO_PC[letter] !== undefined ? LETTER_TO_PC[letter] : 0;
        const naturalMidi = writtenMidi - accOffset;
        const octave = Math.round((naturalMidi - basePc) / 12) - 1;
        const diatonicIndex = LETTER_TO_DIATONIC[letter] !== undefined ? LETTER_TO_DIATONIC[letter] : 0;

        // E4 = octave 4, diatonic 2 => 4 * 7 + 2 = 30
        const staffStep = octave * 7 + diatonicIndex - 30;
        return { staffStep, accidental, letter, octave };
    };

    /**
     * Renders a crisp, theme-aware SVG Treble Clef (Clave de Sol 8vb for guitar) chord staff.
     */
    const createStaffSVG = (voicingNotes, options = {}) => {
        const {
            groupClass = 'group1',
            getNoteSpelling = (n) => n,
            onNoteClick = null
        } = options;

        const svg = svgEl('svg', {
            viewBox: '0 0 184 166',
            class: 'notation-svg',
            role: 'img',
            'aria-label': 'Partitura en clave de sol'
        });

        // Theme-aware background
        svg.appendChild(svgEl('rect', {
            x: 2,
            y: 2,
            width: 180,
            height: 162,
            rx: 8,
            class: 'staff-bg'
        }));

        const lineSpacing = 11.5;
        const bottomLineY = 108; // E4
        const staffLeft = 14;
        const staffRight = 170;

        // 5 Staff lines
        for (let i = 0; i < 5; i++) {
            const y = bottomLineY - i * lineSpacing;
            svg.appendChild(svgEl('line', {
                x1: staffLeft,
                y1: y,
                x2: staffRight,
                y2: y,
                class: 'staff-line',
                'stroke-width': '1.2'
            }));
        }

        // Barlines
        svg.appendChild(svgEl('line', {
            x1: staffLeft,
            y1: bottomLineY - 4 * lineSpacing,
            x2: staffLeft,
            y2: bottomLineY,
            class: 'staff-barline',
            'stroke-width': '1.5'
        }));
        svg.appendChild(svgEl('line', {
            x1: staffRight,
            y1: bottomLineY - 4 * lineSpacing,
            x2: staffRight,
            y2: bottomLineY,
            class: 'staff-barline',
            'stroke-width': '1.5'
        }));

        // Authentic Steinberg Bravura SMuFL gClef8vb (U+E052)
        // Per SMuFL spec: 1em = 4 staff spaces (4 * 11.5 = 46px) and baseline y = 2nd line (G4 = 96.5)
        const smuflSize = lineSpacing * 4; // 46px
        const gLineY = bottomLineY - lineSpacing; // 96.5 (exact 2nd line = Sol / G4)
        const clefText = svgEl('text', {
            x: staffLeft + 7,
            y: gLineY,
            class: 'staff-clef-smufl',
            'font-size': String(smuflSize)
        });
        clefText.textContent = '\uE052'; // SMuFL gClef8vb (Clave de Sol 8vb editorial)
        svg.appendChild(clefText);

        if (!voicingNotes || voicingNotes.length === 0) return svg;

        const parsed = voicingNotes.map(item => {
            const spelling = getNoteSpelling(item.note);
            const writtenMidi = item.midi + 12;
            const pos = getStaffPosition(writtenMidi, spelling);
            return {
                ...item,
                spelling,
                writtenMidi,
                ...pos
            };
        }).sort((a, b) => a.staffStep - b.staffStep);

        const baseNoteX = 114;
        const noteRx = 7.0;
        const noteRy = 4.9;
        const accentColor = groupClass === 'group2' ? '#6366f1' : '#d97706';
        const strokeColor = groupClass === 'group2' ? '#a5b4fc' : '#fde68a';

        // Handle 2nd-interval collisions
        let prevShifted = false;
        parsed.forEach((n, idx) => {
            n.xOffset = 0;
            if (idx > 0) {
                const stepDiff = n.staffStep - parsed[idx - 1].staffStep;
                if (stepDiff <= 1 && !prevShifted) {
                    n.xOffset = noteRx * 2.05;
                    prevShifted = true;
                } else {
                    prevShifted = false;
                }
            }
            n.x = baseNoteX + n.xOffset;
            n.y = bottomLineY - n.staffStep * (lineSpacing / 2);
        });

        // Ledger lines
        const minStep = parsed[0].staffStep;
        const maxStep = parsed[parsed.length - 1].staffStep;
        const hasShifted = parsed.some(n => n.xOffset > 0);
        const ledgerLeft = baseNoteX - 13;
        const ledgerRight = baseNoteX + (hasShifted ? 26 : 13);

        for (let step = -2; step >= minStep; step -= 2) {
            const ly = bottomLineY - step * (lineSpacing / 2);
            svg.appendChild(svgEl('line', {
                x1: ledgerLeft,
                y1: ly,
                x2: ledgerRight,
                y2: ly,
                class: 'staff-ledger',
                'stroke-width': '1.4'
            }));
        }
        for (let step = 10; step <= maxStep; step += 2) {
            const ly = bottomLineY - step * (lineSpacing / 2);
            svg.appendChild(svgEl('line', {
                x1: ledgerLeft,
                y1: ly,
                x2: ledgerRight,
                y2: ly,
                class: 'staff-ledger',
                'stroke-width': '1.4'
            }));
        }

        // Accidentals
        let lastAccStep = -999;
        let accColumn = 0;
        parsed.forEach(n => {
            if (!n.accidental) return;
            if (n.staffStep - lastAccStep <= 2) {
                accColumn = (accColumn + 1) % 2;
            } else {
                accColumn = 0;
            }
            lastAccStep = n.staffStep;

            const accX = baseNoteX - 19 - accColumn * 12;
            const accText = svgEl('text', {
                x: accX,
                y: n.y,
                'text-anchor': 'middle',
                fill: accentColor,
                class: 'staff-accidental-smufl',
                'font-size': String(smuflSize)
            });
            accText.textContent = n.accidental === '#' ? '\uE262' : '\uE260';
            svg.appendChild(accText);
        });

        // Noteheads
        parsed.forEach(n => {
            const g = svgEl('g', {
                class: 'staff-note-group',
                'data-midi': String(n.midi),
                style: 'cursor:pointer'
            });
            const head = svgEl('ellipse', {
                cx: n.x,
                cy: n.y,
                rx: noteRx,
                ry: noteRy,
                transform: `rotate(-18 ${n.x} ${n.y})`,
                fill: accentColor,
                stroke: strokeColor,
                'stroke-width': '1.2'
            });
            const title = svgEl('title');
            title.textContent = `${n.spelling} (${n.letter}${n.octave})`;
            g.appendChild(title);
            g.appendChild(head);

            // Live arpeggio step-order badge (1, 2, 3) shown right next to the notehead as it sounds
            const badgeX = Math.min(staffRight - 10, n.x + 17);
            const badgeG = svgEl('g', { class: 'staff-step-badge' });
            badgeG.appendChild(svgEl('circle', {
                cx: badgeX,
                cy: n.y,
                r: 7.2,
                class: 'staff-step-badge-bg'
            }));
            const badgeTxt = svgEl('text', {
                x: badgeX,
                y: n.y + 3.2,
                'text-anchor': 'middle',
                class: 'staff-step-badge-text',
                'font-size': '9.5',
                'font-weight': '900',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            badgeTxt.textContent = '';
            badgeG.appendChild(badgeTxt);
            g.appendChild(badgeG);

            if (typeof onNoteClick === 'function') {
                g.addEventListener('click', (e) => {
                    e.stopPropagation();
                    onNoteClick(n, g);
                });
            }
            svg.appendChild(g);
        });

        return svg;
    };

    GMC.notation = {
        createStaffSVG,
        highlightStaffNote
    };
})(window);
