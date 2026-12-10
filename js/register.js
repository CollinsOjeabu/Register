"use strict";
/* Native, interruptible motion and live press controls. */
(() => {
    const $ = (id) => document.getElementById(id);
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const sceneMedia = matchMedia('(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)');
    const scene = $('separation'), stage = document.querySelector('.separation-stage'), layers = all('.scene-layer'), labels = all('.plate-caption');
    let sceneRAF = 0, sceneWidth = 0, sceneHeight = 0, baseSize = 0, endSize = 0;
    const smooth = (t) => t * t * (3 - 2 * t);
    function updateScene() {
        sceneRAF = 0;
        if (!sceneMedia.matches || document.hidden)
            return;
        const rect = scene.getBoundingClientRect();
        const distance = Math.max(1, rect.height - innerHeight);
        const raw = PrintEngine.clamp(-rect.top / distance, 0, 1);
        const t = smooth(PrintEngine.clamp((raw - .09) / .80, 0, 1));
        const size = baseSize + (endSize - baseSize) * t;
        const scale = size / baseSize;
        for (let i = 0; i < 4; i++) {
            const x = (i - 1.5) * (sceneWidth / 4) * t + [-7, 8, 1, 0][i] * baseSize / 1000 * (1 - t);
            const y = [-4, 1, 8, 0][i] * baseSize / 1000 * (1 - t) - 18 * t;
            layers[i].style.transform = `translate(-50%, -50%) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(5)})`;
            labels[i].style.opacity = String(PrintEngine.clamp((t - .75) * 4, 0, 1));
            labels[i].style.transform = `scale(${(1 / scale).toFixed(5)}) translateX(-50%)`;
        }
        $('scene-progress').style.transform = `scaleX(${raw.toFixed(4)})`;
        const description = raw < .16 ? 'COMPOSITE / 04 PLATES' : raw > .83 ? 'SEPARATED / 04 PLATES' : 'SEPARATING / ' + String(Math.round(raw * 100)).padStart(2, '0') + '%';
        if ($('scene-state').textContent !== description)
            $('scene-state').textContent = description;
        scene.dataset.progress = raw.toFixed(4);
    }
    function scheduleScene() { if (!sceneRAF && sceneMedia.matches && !document.hidden)
        sceneRAF = requestAnimationFrame(updateScene); }
    function measureScene() {
        if (sceneRAF) {
            cancelAnimationFrame(sceneRAF);
            sceneRAF = 0;
        }
        scene.classList.toggle('is-animated', sceneMedia.matches);
        if (!sceneMedia.matches) {
            layers.forEach(el => { el.style.removeProperty('width'); el.style.removeProperty('transform'); });
            labels.forEach(el => el.style.removeProperty('opacity'));
            delete scene.dataset.progress;
            return;
        }
        sceneWidth = stage.clientWidth;
        sceneHeight = stage.clientHeight;
        baseSize = Math.min(sceneWidth * .63, sceneHeight * .99);
        endSize = Math.min(sceneWidth / 4 - 16, sceneHeight * .72);
        if (!baseSize || !endSize)
            return;
        layers.forEach(el => el.style.width = baseSize + 'px');
        labels.forEach(el => el.style.width = endSize + 'px');
        updateScene();
    }
    sceneMedia.addEventListener('change', measureScene);
    window.addEventListener('resize', measureScene, { passive: true });
    window.addEventListener('scroll', scheduleScene, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden && sceneRAF) {
        cancelAnimationFrame(sceneRAF);
        sceneRAF = 0;
    }
    else
        scheduleScene(); });
    measureScene();
    let state = PrintEngine.defaults(), selected = 0, renderRAF = 0, renderCount = 0, exporting = false;
    const fieldset = $('lab-controls'), canvas = $('art-canvas'), wrap = $('canvas-wrap');
    const specimen = $('specimen'), xInput = $('offset-x'), yInput = $('offset-y'), density = $('density'), seed = $('seed');
    const exportButton = $('export-print'), inkButtons = all('.select-ink'), visibilityButtons = all('.visibility');
    let renderer, draftRenderer;
    let draftMode = false, densityTimer = 0;
    function settleDensity() { if (densityTimer)
        window.clearTimeout(densityTimer); densityTimer = 0; draftMode = false; }
    function setDensityDraft() { draftMode = true; if (densityTimer)
        window.clearTimeout(densityTimer); densityTimer = window.setTimeout(() => { densityTimer = 0; draftMode = false; queueRender(); }, 110); }
    const announce = (message) => { $('status').textContent = message; };
    const write = (id, v) => { const el = $(id); if (el.textContent !== v)
        el.textContent = v; };
    const signed = (n) => `${n < 0 ? '−' : '+'}${String(Math.abs(n)).padStart(2, '0')}`;
    const number = (n) => String(n).padStart(2, '0');
    function sync() {
        const s = PrintEngine.SPECIMENS[state.specimen];
        specimen.value = String(state.specimen);
        density.value = String(state.density);
        seed.value = String(state.seed);
        write('print-edition', 'ED. ' + number(state.specimen + 1));
        write('print-title', s.name.toUpperCase() + '.');
        write('print-rule', s.rule.toUpperCase());
        write('print-seed', state.seed + ' / ' + state.density + '%');
        write('density-value', state.density + '%');
        write('selected-name', PrintEngine.NAMES[selected].toUpperCase());
        const p = state.plates[selected];
        xInput.value = String(p.x);
        yInput.value = String(p.y);
        write('offset-x-value', signed(p.x));
        write('offset-y-value', signed(p.y));
        xInput.setAttribute('aria-valuetext', signed(p.x) + ' registration units');
        yInput.setAttribute('aria-valuetext', signed(p.y) + ' registration units');
        density.setAttribute('aria-valuetext', state.density + ' percent');
        inkButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
        visibilityButtons.forEach((b, i) => { b.setAttribute('aria-pressed', String(state.plates[i].visible)); b.textContent = state.plates[i].visible ? 'ON' : 'OFF'; });
        const count = state.plates.filter(p => p.visible).length;
        write('preview-status', `LIVE COMPOSITE / ${count} OF 4 PLATES`);
        canvas.setAttribute('aria-label', `${s.name} live print preview. Seed ${state.seed}. ${count} of 4 ink plates visible.`);
    }
    function render() { renderRAF = 0; try {
        if (draftMode) {
            const draft = draftRenderer.render(state), ctx = canvas.getContext('2d');
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(draft, 0, 0, canvas.width, canvas.height);
        }
        else
            renderer.render(state);
        renderCount++;
        wrap.classList.add('is-ready');
    }
    catch (error) {
        wrap.classList.remove('is-ready');
        fieldset.disabled = true;
        announce('Live rendering is unavailable. The static archive remains accessible.');
        console.error(error);
    } }
    function queueRender() { if (!renderRAF && !document.hidden)
        renderRAF = requestAnimationFrame(render); }
    function changed() { sync(); queueRender(); }
    function setSpecimen(i) { stopDrag(); settleDensity(); state = PrintEngine.defaults(PrintEngine.clamp(i, 0, 5)); selected = 0; changed(); announce(`${PrintEngine.SPECIMENS[i].name} loaded.`); }
    try {
        const resolution = Math.round(Math.min(960, Math.max(640, wrap.clientWidth * Math.min(devicePixelRatio, 1.5))));
        renderer = new PrintEngine.Renderer(canvas, resolution);
        draftRenderer = new PrintEngine.Renderer(document.createElement('canvas'), 384);
        sync();
        render();
        fieldset.disabled = !wrap.classList.contains('is-ready');
    }
    catch (error) {
        announce('Live rendering is unavailable. Explore the static print archive below.');
        return;
    }
    specimen.addEventListener('change', () => setSpecimen(Number(specimen.value)));
    inkButtons.forEach((b, i) => b.addEventListener('click', () => { stopDrag(); selected = i; sync(); }));
    visibilityButtons.forEach((b, i) => b.addEventListener('click', () => { stopDrag(); state.plates[i].visible = !state.plates[i].visible; changed(); announce(`${PrintEngine.NAMES[i]} plate ${state.plates[i].visible ? 'shown' : 'hidden'}.`); }));
    xInput.addEventListener('input', () => { state.plates[selected].x = Number(xInput.value); changed(); });
    yInput.addEventListener('input', () => { state.plates[selected].y = Number(yInput.value); changed(); });
    density.addEventListener('input', () => { state.density = Number(density.value); setDensityDraft(); changed(); });
    seed.addEventListener('change', () => { const value = seed.valueAsNumber; if (Number.isFinite(value))
        state.seed = PrintEngine.clamp(Math.round(value), 1, 9999); changed(); });
    $('new-seed').addEventListener('click', () => { state.seed = (state.seed * 73 + 137) % 9999 + 1; changed(); announce(`Composition seed ${state.seed}.`); });
    $('align').addEventListener('click', () => { stopDrag(); state.plates.forEach(p => { p.x = 0; p.y = 0; }); changed(); announce('All plates aligned.'); });
    $('reset').addEventListener('click', () => { stopDrag(); settleDensity(); state = PrintEngine.defaults(state.specimen); selected = 0; changed(); announce('Press settings reset.'); });
    all('.specimen').forEach(a => a.addEventListener('click', () => setSpecimen(Number(a.dataset.specimen))));
    // Drag is optional fine-pointer enhancement. Native sliders are the equivalent touch/keyboard path.
    let drag = null;
    wrap.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || !matchMedia('(pointer: fine)').matches || fieldset.disabled)
            return;
        const p = state.plates[selected];
        if (!p.visible)
            return;
        e.preventDefault();
        drag = { id: e.pointerId, plate: selected, startX: e.clientX, startY: e.clientY, x: p.x, y: p.y, factor: 1000 / Math.max(1, wrap.clientWidth) };
        wrap.setPointerCapture(e.pointerId);
        wrap.classList.add('is-dragging');
    });
    wrap.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId)
        return; const p = state.plates[drag.plate]; p.x = PrintEngine.clamp(Math.round(drag.x + (e.clientX - drag.startX) * drag.factor), -100, 100); p.y = PrintEngine.clamp(Math.round(drag.y + (e.clientY - drag.startY) * drag.factor), -100, 100); changed(); });
    const stopDrag = () => { const id = drag?.id; drag = null; wrap.classList.remove('is-dragging'); if (id !== undefined && wrap.hasPointerCapture(id))
        wrap.releasePointerCapture(id); };
    wrap.addEventListener('pointerup', stopDrag);
    wrap.addEventListener('pointercancel', stopDrag);
    wrap.addEventListener('lostpointercapture', stopDrag);
    window.addEventListener('blur', stopDrag);
    document.addEventListener('visibilitychange', () => { if (document.hidden) {
        stopDrag();
        settleDensity();
        if (renderRAF) {
            cancelAnimationFrame(renderRAF);
            renderRAF = 0;
        }
    }
    else
        queueRender(); });
    exportButton.addEventListener('click', () => {
        if (exporting)
            return;
        exporting = true;
        exportButton.disabled = true;
        announce('Preparing your print…');
        const snapshot = JSON.parse(JSON.stringify(state));
        // Let progress feedback paint before the synchronous high-resolution render.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            const finish = (message) => { exporting = false; exportButton.disabled = false; announce(message); };
            try {
                PrintEngine.poster(snapshot, 1600).toBlob(blob => {
                    if (!blob) {
                        finish('Could not create the PNG. Try again.');
                        return;
                    }
                    const url = URL.createObjectURL(blob), a = document.createElement('a');
                    a.href = url;
                    a.download = `REGISTER-${PrintEngine.SPECIMENS[snapshot.specimen].name.toLowerCase()}-${snapshot.seed}.png`;
                    document.body.append(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 2000);
                    finish('Print prepared. Your PNG download has been requested.');
                }, 'image/png');
            }
            catch (error) {
                finish('Could not create the PNG. Try again.');
                console.error(error);
            }
        }));
    });
    // Read-only diagnostics for regression testing; no persistent loops or remote data.
    Object.defineProperty(window, 'registerDiagnostics', { value: () => ({ state: JSON.parse(JSON.stringify(state)), selected, renderCount, sceneProgress: scene.dataset.progress ?? null, reduced: reduce.matches, dragging: !!drag, exporting, draftMode }), configurable: false });
})();
