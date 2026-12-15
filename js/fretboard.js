(function (global) {
    'use strict';

    const GMC = (global.GMC = global.GMC || {});

    const FRET_WIDTHS = [
        64, 62, 60, 58, 56, 54, 52, 50, 48, 46, 45, 44, 42, 41, 40
    ];

    const getFretWidth = (fretIndexZeroBased) => FRET_WIDTHS[fretIndexZeroBased] || 44;
    const soundingTimers = new WeakMap();

    const createFretboard = (containerId, numFrets = 15, onNoteClick = null) => {
        const { SHARP_NOTES, getActiveTuning } = GMC.constants;
        const activeOpenMidi = getActiveTuning().openMidi;
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';

        const area = document.createElement('div');
        area.className = 'fretboard-area';

        // Open strings column (clickable circular badges)
        const openStringsContainer = document.createElement('div');
        openStringsContainer.className = 'open-strings';

        const reversedOpenMidi = [...activeOpenMidi].reverse(); // high 1st string -> low 6th string
        reversedOpenMidi.forEach((openMidi, visualIdx) => {
            const actualStringIdx = 5 - visualIdx;
            const openNoteCanonical = SHARP_NOTES[openMidi % 12];

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'open-string-name';
            btn.dataset.string = actualStringIdx;
            btn.dataset.fret = 0;
            btn.dataset.midi = openMidi;
            btn.dataset.note = openNoteCanonical;
            btn.textContent = openNoteCanonical;
            btn.setAttribute('aria-label', `Cuerda ${visualIdx + 1} al aire (${openNoteCanonical})`);

            btn.addEventListener('click', () => {
                if (typeof onNoteClick === 'function') {
                    onNoteClick(openMidi, btn, { string: actualStringIdx, fret: 0 });
                }
            });

            openStringsContainer.appendChild(btn);
        });
        area.appendChild(openStringsContainer);

        const wrapper = document.createElement('div');
        wrapper.className = 'fretboard-wrapper';

        const fretboard = document.createElement('div');
        fretboard.className = 'fretboard';

        // Inlays inside fretboard at z-index 0 (visible over wood, behind strings & notes)
        const inlayContainer = document.createElement('div');
        inlayContainer.className = 'inlay-container';
        const markers = { 3: 'single', 5: 'single', 7: 'single', 9: 'single', 12: 'double', 15: 'single' };
        for (let i = 1; i <= numFrets; i++) {
            const inlayFret = document.createElement('div');
            inlayFret.className = 'inlay-fret';
            inlayFret.style.width = `${getFretWidth(i - 1)}px`;
            if (markers[i]) {
                const dot = document.createElement('div');
                dot.className = `inlay-dot ${markers[i] === 'double' ? 'double' : ''}`;
                inlayFret.appendChild(dot);
            }
            inlayContainer.appendChild(inlayFret);
        }
        fretboard.appendChild(inlayContainer);

        reversedOpenMidi.forEach((openMidi, visualIdx) => {
            const actualStringIdx = 5 - visualIdx;
            const stringDiv = document.createElement('div');
            stringDiv.className = `string string-gauge-${visualIdx + 1}`;

            const nut = document.createElement('div');
            nut.className = 'fret nut';
            stringDiv.appendChild(nut);

            for (let i = 0; i < numFrets; i++) {
                const fretNum = i + 1;
                const fret = document.createElement('div');
                fret.className = 'fret';
                fret.style.width = `${getFretWidth(i)}px`;
                fret.dataset.string = actualStringIdx;
                fret.dataset.fret = fretNum;

                const midi = openMidi + fretNum;
                const noteName = SHARP_NOTES[midi % 12];

                const noteFixed = document.createElement('button');
                noteFixed.type = 'button';
                noteFixed.className = 'note-fixed';
                noteFixed.textContent = noteName;
                noteFixed.dataset.note = noteName;
                noteFixed.dataset.midi = midi;
                noteFixed.dataset.string = actualStringIdx;
                noteFixed.dataset.fret = fretNum;
                noteFixed.setAttribute('aria-label', `Cuerda ${visualIdx + 1}, traste ${fretNum} (${noteName})`);

                noteFixed.addEventListener('click', (e) => {
                    if (typeof onNoteClick === 'function') {
                        onNoteClick(midi, e.currentTarget, { string: actualStringIdx, fret: fretNum });
                    }
                });

                fret.appendChild(noteFixed);
                stringDiv.appendChild(fret);
            }
            fretboard.appendChild(stringDiv);
        });

        wrapper.appendChild(fretboard);
        area.appendChild(wrapper);
        container.appendChild(area);

        // Fret numbers row
        const fretNumbersContainer = document.createElement('div');
        fretNumbersContainer.className = 'fretboard-area fret-numbers';

        const openStringsSpacer = document.createElement('div');
        openStringsSpacer.className = 'open-strings-spacer';
        openStringsSpacer.textContent = '0';
        fretNumbersContainer.appendChild(openStringsSpacer);

        const numbersWrapper = document.createElement('div');
        numbersWrapper.className = 'fret-numbers-wrapper';

        const nutSpacer = document.createElement('div');
        nutSpacer.className = 'fret nut-spacer';
        numbersWrapper.appendChild(nutSpacer);

        for (let i = 1; i <= numFrets; i++) {
            const numberDiv = document.createElement('div');
            numberDiv.className = 'fret-number';
            numberDiv.style.width = `${getFretWidth(i - 1)}px`;
            if ([1, 3, 5, 7, 9, 12, 15].includes(i)) {
                numberDiv.textContent = String(i);
                if (i === 12) numberDiv.classList.add('octave-fret');
            }
            numbersWrapper.appendChild(numberDiv);
        }
        fretNumbersContainer.appendChild(numbersWrapper);
        container.appendChild(fretNumbersContainer);
    };

    const parseZone = (zoneStr) => {
        if (!zoneStr || zoneStr === 'all') return null;
        const parts = zoneStr.split('-').map(Number);
        if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
            return { min: parts[0], max: parts[1] };
        }
        return null;
    };

    const updateFretboard = (containerId, options) => {
        const {
            rootNote,
            scaleNotes,
            getLabel,
            group1Notes = [],
            group2Notes = [],
            zone = 'all',
            exactPositions = null,
            showFingering = false
        } = options;

        const { SHARP_NOTES, getActiveTuning } = GMC.constants;
        const activeOpenMidi = getActiveTuning().openMidi;
        const { findCanonicalNote } = GMC.theory;

        const canonicalScaleNotes = (scaleNotes || []).map(findCanonicalNote);
        const canonicalRootNote = rootNote ? findCanonicalNote(rootNote) : null;
        const canonicalGroup1 = group1Notes.map(findCanonicalNote);
        const canonicalGroup2 = group2Notes.map(findCanonicalNote);
        const zoneRange = parseZone(zone);

        const exactMap = new Map();
        if (Array.isArray(exactPositions) && exactPositions.length > 0) {
            exactPositions.forEach(p => {
                if (typeof p.string === 'number' && typeof p.fret === 'number') {
                    exactMap.set(`${p.string}:${p.fret}`, p);
                }
            });
        }

        document.querySelectorAll(`#${containerId} .note-fixed, #${containerId} .open-string-name`).forEach(el => {
            el.classList.remove(
                'in-scale',
                'root',
                'group1-fret-note',
                'group2-fret-note',
                'full-scale-note',
                'out-of-zone'
            );
            el.removeAttribute('data-finger');
        });

        if ((!scaleNotes || scaleNotes.length === 0) && exactMap.size === 0) return;

        const reversedOpenMidi = [...activeOpenMidi].reverse();

        const getZoneFinger = (fretNum) => {
            if (!showFingering) return null;
            if (fretNum === 0) return '0';
            if (!zoneRange) return null;
            const minF = Math.max(1, zoneRange.min);
            if (fretNum < zoneRange.min || fretNum > zoneRange.max) return null;
            return String(Math.max(1, Math.min(4, fretNum - minF + 1)));
        };

        const applyNoteClasses = (el, canonicalNote, stringIdx, fretNum) => {
            if (exactMap.size > 0) {
                const match = exactMap.get(`${stringIdx}:${fretNum}`);
                if (!match) return;
                el.classList.add('in-scale');
                if (match.group === 'group1') {
                    el.classList.add('group1-fret-note');
                } else if (match.group === 'group2') {
                    el.classList.add('group2-fret-note');
                } else {
                    el.classList.add('full-scale-note');
                }
                if (canonicalNote === canonicalRootNote) {
                    el.classList.add('root');
                }
                if (showFingering && match.finger) {
                    el.setAttribute('data-finger', match.finger);
                } else {
                    const zf = getZoneFinger(fretNum);
                    if (zf) el.setAttribute('data-finger', zf);
                }
                return;
            }

            if (!canonicalScaleNotes.includes(canonicalNote)) return;

            el.classList.add('in-scale');
            if (canonicalGroup1.length > 0 && canonicalGroup1.includes(canonicalNote)) {
                el.classList.add('group1-fret-note');
            } else if (canonicalGroup2.length > 0 && canonicalGroup2.includes(canonicalNote)) {
                el.classList.add('group2-fret-note');
            } else {
                el.classList.add('full-scale-note');
            }
            if (canonicalNote === canonicalRootNote) {
                el.classList.add('root');
            }
            if (zoneRange && (fretNum < zoneRange.min || fretNum > zoneRange.max)) {
                el.classList.add('out-of-zone');
            } else {
                const zf = getZoneFinger(fretNum);
                if (zf) el.setAttribute('data-finger', zf);
            }
        };

        for (let visualIdx = 0; visualIdx < 6; visualIdx++) {
            const actualStringIdx = 5 - visualIdx;
            const openMidi = reversedOpenMidi[visualIdx];
            const openNoteCanonical = SHARP_NOTES[openMidi % 12];

            const openStringLabel = document.querySelector(
                `#${containerId} .open-string-name[data-string='${actualStringIdx}']`
            );
            if (openStringLabel) {
                openStringLabel.textContent = getLabel(openNoteCanonical);
                applyNoteClasses(openStringLabel, openNoteCanonical, actualStringIdx, 0);
            }

            for (let fret = 1; fret <= 15; fret++) {
                const currentNoteCanonical = SHARP_NOTES[(openMidi + fret) % 12];
                const fretDiv = document.querySelector(
                    `#${containerId} .fret[data-string='${actualStringIdx}'][data-fret='${fret}']`
                );
                if (fretDiv) {
                    const noteEl = fretDiv.querySelector('.note-fixed');
                    noteEl.textContent = getLabel(currentNoteCanonical);
                    applyNoteClasses(noteEl, currentNoteCanonical, actualStringIdx, fret);
                }
            }
        }
    };

    /**
     * Highlights exact sounded MIDI pitch(es) live on the main interactive fretboard.
     * If string & fret are provided, highlights that exact position as primary and
     * echoes all equivalent MIDI pitches on other strings.
     */
    const highlightSoundedNote = (containerId, { midi, string = -1, fret = -1, durationMs = 750 }) => {
        if (typeof midi !== 'number') return;

        const matchingEls = document.querySelectorAll(
            `#${containerId} [data-midi='${midi}']`
        );

        matchingEls.forEach(el => {
            const elString = parseInt(el.dataset.string, 10);
            const elFret = parseInt(el.dataset.fret, 10);
            const isExact = string >= 0 && fret >= 0 && elString === string && elFret === fret;
            const cls = isExact ? 'sounding-exact' : 'sounding-pitch';

            const prevTimer = soundingTimers.get(el);
            if (prevTimer) clearTimeout(prevTimer);

            el.classList.remove('sounding-exact', 'sounding-pitch');
            el.classList.add(cls);

            if (isExact) {
                const scroller = document.getElementById(containerId);
                if (scroller && scroller.scrollWidth > scroller.clientWidth) {
                    const elRect = el.getBoundingClientRect();
                    const scRect = scroller.getBoundingClientRect();
                    if (elRect.left < scRect.left + 28 || elRect.right > scRect.right - 28) {
                        const targetLeft = scroller.scrollLeft + (elRect.left - scRect.left) - scRect.width / 2 + elRect.width / 2;
                        scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
                    }
                }
            }

            const timer = setTimeout(() => {
                el.classList.remove('sounding-exact', 'sounding-pitch');
                soundingTimers.delete(el);
            }, durationMs);
            soundingTimers.set(el, timer);
        });
    };

    GMC.fretboard = {
        createFretboard,
        updateFretboard,
        highlightSoundedNote
    };
})(window);
