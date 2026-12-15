(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const LETTER_TO_DIATONIC = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
    const LETTER_TO_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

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

        // Engraved Calligraphic Treble Clef (Clave de Sol)
        // Precisely aligned to the 2nd line from bottom (G4 = bottomLineY - lineSpacing = 96.5)
        // Staff lines: L5=62.0, L4=73.5, L3=85.0, L2(Sol)=96.5, L1=108.0
        const clefGroup = svgEl('g', {
            class: 'staff-clef-fill'
        });

        // Main calligraphic G-clef body (starts & coils around 2nd line y=96.5)
        clefGroup.appendChild(svgEl('path', {
            d: [
                // Start at inner spiral terminal on 2nd line (G4: x=33.5, y=96.5)
                'M 34.0 100.8',
                // Inner curl: wraps closely around 2nd line (y=96.5), rising toward 3rd line (y=85.0)
                'C 30.2 100.2, 28.4 96.6, 29.5 92.6',
                'C 30.6 88.6, 34.4 86.2, 38.4 87.2',
                'C 42.6 88.3, 45.2 92.6, 44.6 97.4',
                'C 43.9 103.0, 38.8 107.6, 32.6 107.6',
                // Left outer belly sweeping up from 1st line (y=108) past 3rd & 4th lines
                'C 25.0 107.6, 20.6 101.2, 21.4 93.4',
                'C 22.3 84.4, 29.8 77.6, 35.4 70.6',
                'C 39.2 65.8, 41.4 60.4, 41.2 54.6',
                'C 41.0 48.2, 38.6 43.6, 36.2 43.4',
                'C 33.4 43.2, 31.2 48.8, 31.6 56.2',
                // Central stem descending straight through the 2nd-line spiral to bottom tail
                'L 36.8 117.2',
                'C 37.2 121.6, 34.2 124.8, 30.0 124.8',
                'C 26.6 124.8, 24.4 122.4, 24.6 119.4',
                'C 24.8 116.8, 27.0 115.2, 29.4 115.6',
                'C 31.4 116.0, 32.6 117.8, 32.0 119.8',
                'C 31.6 121.2, 30.2 122.0, 28.8 121.8',
                'C 29.6 123.0, 31.4 123.4, 33.0 122.4',
                'C 34.8 121.2, 35.4 119.0, 35.1 116.4',
                // Return up central stem (creating calligraphic thickness)
                'L 30.0 56.6',
                'C 29.4 49.4, 31.6 40.8, 36.6 40.8',
                'C 40.8 40.8, 43.6 47.2, 43.6 54.4',
                'C 43.6 61.8, 40.4 68.4, 35.8 74.0',
                'C 30.2 80.8, 24.8 86.4, 24.2 93.8',
                'C 23.6 100.2, 27.2 105.0, 32.8 105.2',
                'C 37.6 105.4, 41.4 101.8, 41.8 97.2',
                'C 42.2 93.4, 39.9 90.2, 36.8 89.8',
                'C 33.6 89.4, 31.4 91.6, 31.2 94.6',
                'C 31.0 97.2, 32.4 99.2, 34.6 99.6',
                'Z'
            ].join(' ')
        }));
        svg.appendChild(clefGroup);

        // Guitar 8vb indicator cleanly below the clef tail
        const octText = svgEl('text', {
            x: 33,
            y: bottomLineY + 29,
            'text-anchor': 'middle',
            class: 'staff-oct-label',
            'font-size': '10',
            'font-style': 'italic',
            'font-weight': '700',
            'font-family': 'Inter, system-ui, sans-serif'
        });
        octText.textContent = '8';
        svg.appendChild(octText);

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

            const accX = baseNoteX - 18 - accColumn * 12;
            const accText = svgEl('text', {
                x: accX,
                y: n.y + 5,
                'text-anchor': 'middle',
                fill: accentColor,
                'font-size': '15',
                'font-weight': '800',
                'font-family': 'Inter, system-ui, sans-serif'
            });
            accText.textContent = n.accidental === '#' ? '♯' : '♭';
            svg.appendChild(accText);
        });

        // Noteheads
        parsed.forEach(n => {
            const g = svgEl('g', { class: 'staff-note-group', style: 'cursor:pointer' });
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
        createStaffSVG
    };
})(window);
