"use strict";
/* REGISTER: deterministic screen-print study. All geometry is original. */
var PrintEngine;
(function (PrintEngine) {
    PrintEngine.PAPER = '#eeece4';
    PrintEngine.INKS = ['#00a6d6', '#e90078', '#e6ce00', '#181818'];
    PrintEngine.NAMES = ['Cyan', 'Magenta', 'Yellow', 'Key'];
    PrintEngine.SPECIMENS = [
        { name: 'Aperture', rule: 'Radial cuts / intersecting rings', seed: 104 },
        { name: 'Counterform', rule: 'Positive mass / negative space', seed: 217 },
        { name: 'Interference', rule: 'Phase-shifted line fields', seed: 326 },
        { name: 'Fold', rule: 'Angular planes / directional rhythm', seed: 408 },
        { name: 'Field', rule: 'Modular units / interrupted grid', seed: 519 },
        { name: 'Afterimage', rule: 'Repeated arcs / displaced echoes', seed: 632 }
    ];
    PrintEngine.defaults = (specimen = 0) => ({ specimen, seed: PrintEngine.SPECIMENS[specimen].seed, density: 78, plates: [{ x: -7, y: -4, visible: true }, { x: 8, y: 1, visible: true }, { x: 1, y: 8, visible: true }, { x: 0, y: 0, visible: true }] });
    PrintEngine.clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    function random(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
    PrintEngine.random = random;
    function surface(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function context(c) { const x = c.getContext('2d'); if (!x)
        throw new Error('Canvas 2D unavailable'); return x; }
    const tau = Math.PI * 2;
    function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, tau); c.fill(); }
    function ring(c, x, y, r, w, a = 0, b = tau) { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = w; c.stroke(); }
    function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }
    function pivot(c, x, y, a, fn) { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); }
    function clipCircle(c, x, y, r, fn) { c.save(); c.beginPath(); c.arc(x, y, r, 0, tau); c.clip(); fn(); c.restore(); }
    function cut(c, fn) { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; fn(); c.restore(); }
    // Every specimen uses a different geometry, not simply a different palette or seed.
    function drawMask(c, id, p, seed) {
        const rng = random(seed * 31 + id * 1709 + p * 113);
        const jitter = (rng() - .5) * 16;
        c.fillStyle = c.strokeStyle = '#000';
        c.lineCap = 'butt';
        c.lineJoin = 'miter';
        c.save();
        c.translate(500, 500);
        c.rotate((rng() - .5) * .032);
        c.translate(-500, -500);
        if (id === 0) {
            // Aperture: one circular chassis with four independently cut channels.
            const cx = [416, 582, 500, 500][p] + jitter, cy = [421, 453, 580, 500][p];
            if (p < 3) {
                const a = [-.96, .58, 2.1][p] * Math.PI;
                c.globalAlpha = .96;
                ring(c, cx, cy, 254, 108, a, a + Math.PI * 1.52);
                c.globalAlpha = .92;
                ring(c, cx, cy, 151, 46, a + .1, a + Math.PI * 1.68);
                c.globalAlpha = .72;
                for (let i = 0; i < 8; i++)
                    ring(c, cx, cy, 310 + i * 9, 2.6, a + .15, a + Math.PI * 1.0);
                c.globalAlpha = 1;
                clipCircle(c, cx, cy, 97, () => { pivot(c, cx, cy, a * .55, () => { for (let i = -100; i < 100; i += 12)
                    c.fillRect(i, -100, 4, 200); }); });
            }
            else {
                c.globalAlpha = 1;
                ring(c, 500, 500, 118, 17, -.55, Math.PI * 1.43);
                circle(c, 500, 500, 54);
                c.globalAlpha = .93;
                for (let i = 0; i < 12; i++)
                    ring(c, 500, 500, 192 + i * 9, 2.1, Math.PI * .94, Math.PI * 1.69);
                pivot(c, 500, 500, -Math.PI / 4, () => { for (let i = 0; i < 7; i++)
                    c.fillRect(188 + i * 10, -72, 4, 144); });
                c.globalAlpha = 1;
                c.fillRect(94, 486, 66, 2);
                c.fillRect(127, 453, 2, 66);
                c.fillRect(842, 486, 66, 2);
                c.fillRect(875, 453, 2, 66);
            }
        }
        else if (id === 1) {
            // Counterform: block-built glyph fragments, with clean negative apertures.
            pivot(c, 500, 500, [-.04, .04, 0, 0][p], () => {
                if (p === 0) {
                    c.fillRect(-360, -355, 285, 710);
                    circle(c, -48, -156, 199);
                    cut(c, () => circle(c, -48, -156, 83));
                }
                if (p === 1) {
                    c.fillRect(22, -350, 330, 700);
                    cut(c, () => { circle(c, 22, -172, 153); circle(c, 22, 171, 153); });
                }
                if (p === 2) {
                    poly(c, [[-330, 350], [30, -350], [332, -350], [-28, 350]]);
                    cut(c, () => poly(c, [[-60, 100], [64, -138], [185, -138], [61, 100]]));
                }
                if (p === 3) {
                    ring(c, 4, 1, 206, 23, Math.PI * .1, Math.PI * 1.9);
                    c.fillRect(-21, -364, 42, 728);
                    cut(c, () => circle(c, 0, 0, 109));
                    for (let i = 0; i < 8; i++)
                        c.fillRect(-349 + i * 10, 289, 3, 65);
                }
            });
        }
        else if (id === 2) {
            // Interference: spatially varying phase, three rotated screens, and a black reference grid.
            const angles = [-.37, .55, 1.58, -.12];
            pivot(c, 500, 500, angles[p], () => {
                c.beginPath();
                c.rect(-345, -345, 690, 690);
                c.clip();
                for (let k = -35; k <= 35; k++) {
                    const yy = k * 11.5;
                    const amp = p === 3 ? 18 : 66 + 8 * p;
                    const phase = (seed % 43) * .061 + p * 1.62;
                    c.globalAlpha = p === 3 ? .79 : .92;
                    c.lineWidth = p === 3 ? 2.3 : 4.7 + 1.6 * Math.cos(k * .17 + phase);
                    c.beginPath();
                    for (let x = -520; x <= 520; x += 7) {
                        let y = yy + amp * Math.sin(x * .0105 + phase + yy * .0042) * Math.cos(yy * .003);
                        x === -520 ? c.moveTo(x, y) : c.lineTo(x, y);
                    }
                    c.stroke();
                }
            });
            if (p === 3) {
                c.globalAlpha = 1;
                ring(c, 500, 500, 354, 2.5);
                ring(c, 500, 500, 187, 2);
            }
        }
        else if (id === 3) {
            // Fold: long diagonal planes, alternating opaque and ruled facets.
            pivot(c, 500, 500, [-.12, .09, .04, -.01][p], () => {
                if (p === 0) {
                    poly(c, [[-370, -210], [55, -350], [360, -130], [-40, 35]]);
                    poly(c, [[-370, -210], [-40, 35], [-65, 340], [-370, 160]]);
                }
                if (p === 1) {
                    poly(c, [[-60, -30], [355, -191], [355, 179], [-60, 350]]);
                    cut(c, () => poly(c, [[30, 80], [250, -7], [250, 85], [30, 172]]));
                }
                if (p === 2) {
                    poly(c, [[-360, -210], [50, -350], [50, -30], [-360, 125]]);
                    poly(c, [[50, -30], [355, -191], [355, -90], [50, 35]]);
                }
                if (p === 3) {
                    c.globalAlpha = .95;
                    poly(c, [[-370, -210], [-40, 35], [-60, 350], [-95, 328], [-78, 55], [-370, -162]]);
                    for (let i = 0; i < 23; i++) {
                        c.lineWidth = 2.2;
                        c.beginPath();
                        c.moveTo(-44 + i * 15, 41 - i * 6.2);
                        c.lineTo(-44 + i * 15, 328 - i * 6.2);
                        c.stroke();
                    }
                }
            });
        }
        else if (id === 4) {
            // Field: modular 7x7 grammar; one shared grid, selective interruptions.
            const pitch = 96, origin = 164;
            for (let y = 0; y < 7; y++)
                for (let x = 0; x < 7; x++) {
                    const rank = (x * 3 + y * 5 + (seed % 7)) % 11;
                    if ((x + y + p) % 5 === 0 || rank === p)
                        continue;
                    const xx = origin + x * pitch, yy = origin + y * pitch;
                    pivot(c, xx + pitch / 2, yy + pitch / 2, ((x * 2 + y + p) % 4) * Math.PI / 2, () => {
                        c.globalAlpha = p === 3 ? .92 : .94;
                        if ((x + y + p) % 3 === 0) {
                            c.beginPath();
                            c.moveTo(-44, -44);
                            c.arc(-44, -44, 87, 0, Math.PI / 2);
                            c.closePath();
                            c.fill();
                        }
                        else if ((x * 2 + y + p) % 3 === 1) {
                            ring(c, 0, 0, 29, p === 3 ? 5 : 21, 0, Math.PI * 1.5);
                        }
                        else if (p < 3)
                            c.fillRect(-44, -12, 88, 24);
                        else {
                            c.fillRect(-44, -44, 88, 2);
                            c.fillRect(-44, -44, 2, 88);
                        }
                    });
                }
        }
        else {
            // Afterimage: rhythmic, displaced ellipses with a deliberate empty spine.
            pivot(c, 500, 500, -.67, () => {
                for (let i = 0; i < 13; i++) {
                    let x = -300 + i * 49;
                    let y = 42 * Math.sin(i * .48 + p * .92) + (p - 1.5) * 22;
                    let rx = 55 + 19 * Math.sin(i * .45 + 1);
                    let ry = 285 - 9 * Math.abs(6 - i);
                    c.globalAlpha = p === 3 ? .96 : .91;
                    c.beginPath();
                    c.ellipse(x, y, rx, ry, 0, Math.PI * (.11 * p), Math.PI * (1.76 + .08 * p));
                    c.lineWidth = p === 3 ? 3.5 : 15 + 3 * Math.sin(i);
                    c.stroke();
                    if (i % 4 === p && p < 3) {
                        c.globalAlpha = .72;
                        c.beginPath();
                        c.ellipse(x, y, rx * .74, ry * .87, 0, 0, tau);
                        c.fill();
                    }
                }
                if (p === 3) {
                    c.fillRect(-314, -4, 628, 8);
                    for (let i = 0; i < 13; i++)
                        c.fillRect(-300 + i * 49, -13, 2, 26);
                }
            });
        }
        c.restore();
    }
    function createPlate(size, id, p, seed, density) {
        const canvas = surface(size), c = context(canvas);
        c.scale(size / 1000, size / 1000);
        drawMask(c, id, p, seed);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-in';
        c.globalAlpha = 1;
        c.fillStyle = PrintEngine.INKS[p];
        c.fillRect(0, 0, size, size);
        // Rotated periodic dot screen, with a solid-ink floor. This is expressive RGB ink, not ICC proofing.
        const tile = surface(24), t = context(tile);
        t.fillStyle = 'rgba(0,0,0,.50)';
        t.fillRect(0, 0, 24, 24);
        t.fillStyle = '#000';
        circle(t, 12, 12, 4.0 + density * .075);
        const pattern = c.createPattern(tile, 'repeat');
        if (pattern) {
            const period = (9.6 - density * .048) * size / 1000;
            const scale = period / 24;
            pattern.setTransform(new DOMMatrix().rotate([15, 75, 0, 45][p]).scale(scale));
            c.globalCompositeOperation = 'destination-in';
            c.fillStyle = pattern;
            c.fillRect(0, 0, size, size);
        }
        c.globalCompositeOperation = 'source-over';
        return canvas;
    }
    PrintEngine.createPlate = createPlate;
    const grain = (() => { let result; return () => { if (result)
        return result; result = surface(180); let c = context(result); let image = c.createImageData(180, 180); let rand = random(62581); for (let i = 0; i < image.data.length; i += 4) {
        const g = rand();
        image.data[i] = image.data[i + 1] = image.data[i + 2] = g < .5 ? 0 : 255;
        image.data[i + 3] = Math.floor(Math.abs(g - .5) * 20);
    } c.putImageData(image, 0, 0); return result; }; })();
    function paintPaper(c, w, h) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PrintEngine.PAPER; c.fillRect(0, 0, w, h); const pat = c.createPattern(grain(), 'repeat'); if (pat) {
        c.fillStyle = pat;
        c.fillRect(0, 0, w, h);
    } }
    PrintEngine.paintPaper = paintPaper;
    class Renderer {
        constructor(canvas, size) {
            this.layers = [];
            this.key = '';
            this.canvas = canvas;
            this.size = size;
            canvas.width = size;
            canvas.height = size;
        }
        render(settings) {
            const { specimen, seed, density, plates } = settings;
            const key = [specimen, seed, density, this.size].join(':');
            if (key !== this.key) {
                this.layers = PrintEngine.INKS.map((_, p) => createPlate(this.size, specimen, p, seed, density));
                this.key = key;
            }
            const c = context(this.canvas);
            paintPaper(c, this.size, this.size);
            c.globalCompositeOperation = 'multiply';
            this.layers.forEach((layer, i) => { if (plates[i].visible)
                c.drawImage(layer, plates[i].x * this.size / 1000, plates[i].y * this.size / 1000); });
            c.globalCompositeOperation = 'source-over';
            return this.canvas;
        }
    }
    PrintEngine.Renderer = Renderer;
    function text(c, value, x, y, font, align = 'left') { c.fillStyle = PrintEngine.INKS[3]; c.font = font; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(value, x, y); }
    function poster(s, w = 1600) {
        const h = Math.round(w * 1.25), p = surface(w, h), c = context(p);
        paintPaper(c, w, h);
        const u = w / 1000;
        c.save();
        c.scale(u, u);
        const r = new Renderer(surface(1), Math.round(880 * u));
        r.render(s);
        c.drawImage(r.canvas, 60, 182, 880, 880);
        c.strokeStyle = PrintEngine.INKS[3];
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(60, 79);
        c.lineTo(940, 79);
        c.moveTo(60, 1102);
        c.lineTo(940, 1102);
        c.stroke();
        text(c, 'R E G I S T E R  /  PRINT STUDIES', 60, 58, '500 13px monospace');
        text(c, 'EDITION / ' + String(s.specimen + 1).padStart(2, '0'), 940, 58, '500 13px monospace', 'right');
        text(c, PrintEngine.SPECIMENS[s.specimen].name.toUpperCase() + '.', 55, 156, 'bold 78px Arial, sans-serif');
        text(c, PrintEngine.SPECIMENS[s.specimen].rule.toUpperCase(), 60, 1138, '500 15px monospace');
        text(c, 'SEED ' + String(s.seed).padStart(3, '0') + '  /  SCREEN ' + s.density + '%', 60, 1170, '500 13px monospace');
        text(c, 'INDEPENDENT DIGITAL PRINT', 60, 1210, '500 12px monospace');
        for (let i = 0; i < 4; i++) {
            c.fillStyle = s.plates[i].visible ? PrintEngine.INKS[i] : PrintEngine.PAPER;
            c.fillRect(825 + i * 29, 1130, 24, 24);
            c.strokeStyle = PrintEngine.INKS[3];
            if (!s.plates[i].visible)
                c.strokeRect(825 + i * 29, 1130, 24, 24);
        }
        // Physical trim marks, outside the artwork.
        for (const [x, y, sx, sy] of [[48, 170, 1, 1], [952, 170, -1, 1], [48, 1074, 1, -1], [952, 1074, -1, -1]]) {
            c.beginPath();
            c.moveTo(x + sx * 10, y);
            c.lineTo(x, y);
            c.lineTo(x, y + sy * 10);
            c.stroke();
        }
        c.restore();
        return p;
    }
    PrintEngine.poster = poster;
    function preview(s, size = 900) { return new Renderer(surface(1), size).render(s); }
    PrintEngine.preview = preview;
})(PrintEngine || (PrintEngine = {}));
