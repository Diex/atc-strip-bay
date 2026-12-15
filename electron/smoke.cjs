const assert = require('node:assert/strict');

module.exports = async (window) => {
  const page = window.webContents;
  const result = await page.executeJavaScript(`(async () => {
    const wait = async (condition) => {
      for (let i = 0; i < 200; i++) {
        if (condition()) return;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      throw new Error('Timed out waiting for UI');
    };
    await wait(() => document.querySelector('[aria-busy="false"]'));
    const saved = () => document.querySelector('[role="status"]').textContent === 'Guardado local';
    const change = (input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const button = text => [...document.querySelectorAll('button')].find(item => item.textContent === text);
    const initialBays = document.querySelectorAll('.bay').length;
    const initialStrips = document.querySelectorAll('.strip').length;
    change(document.querySelector('[aria-label="Proyecto"]'), 'Proyecto editado');
    await wait(saved);
    button('Configurar bandejas').click();
    await wait(() => button('Añadir bandeja'));
    button('Añadir bandeja').click();
    await wait(() => document.querySelectorAll('.bay').length === 2);
    const names = document.querySelectorAll('[aria-label="Nombre de bandeja"]');
    change(names[1], 'En curso');
    await wait(saved);

    const drag = (handle, target) => {
      const transfer = new DataTransfer();
      handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: transfer }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
      handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: transfer }));
    };
    let handles = document.querySelectorAll('.drag-handle');
    const firstId = handles[0].closest('.strip').dataset.stripId;
    const secondId = handles[1].closest('.strip').dataset.stripId;
    drag(handles[1], handles[0].closest('.strip').parentElement);
    await wait(() => document.querySelector('.strip').dataset.stripId === secondId);
    await wait(saved);
    const reordered = (await window.boardStorage.load()).bays[0].strips[0].id === secondId;
    drag(document.querySelector('.drag-handle'), document.querySelectorAll('.vacant')[1]);
    await wait(() => document.querySelectorAll('.bay')[1].querySelectorAll('.strip').length === 1);
    await wait(saved);
    const stored = await window.boardStorage.load();
    drag(document.querySelectorAll('.bay')[1].querySelector('.drag-handle'), document.querySelector('.vacant'));
    await wait(() => document.querySelectorAll('.bay')[1].querySelectorAll('.strip').length === 0);
    await wait(saved);
    const roundTrip = await window.boardStorage.load();
    const slots = document.querySelectorAll('.grid-slot').length;
    const columns = getComputedStyle(document.querySelector('.board')).gridTemplateColumns.split(' ').length;
    const stripSelectors = document.querySelectorAll('.strip select').length;
    drag(document.querySelector('.bay-handle'), document.querySelector('[data-position="3"]'));
    await wait(() => document.querySelector('[data-position="3"] .bay'));
    await wait(saved);
    drag(document.querySelector('[data-position="3"] .bay-handle'), document.querySelector('[data-position="1"]'));
    await wait(() => document.querySelector('[data-position="1"] .strip'));
    await wait(saved);
    const arranged = await window.boardStorage.load();
    const deleteButton = document.querySelectorAll('.delete-strip')[1];
    const deletedId = deleteButton.closest('.strip').dataset.stripId;
    deleteButton.click();
    await wait(() => document.querySelectorAll('.strip').length === 7);
    await wait(saved);
    const archived = await window.boardStorage.load();
    const completeButton = document.querySelectorAll('.complete-strip')[1];
    const completedId = completeButton.closest('.strip').dataset.stripId;
    const completedStrip = archived.bays.flatMap(bay => bay.strips).find(strip => strip.id === completedId);
    const adjacent = completeButton.nextElementSibling.classList.contains('delete-strip');
    completeButton.click();
    await wait(() => document.querySelectorAll('.strip').length === 6);
    await wait(saved);
    const completed = await window.boardStorage.load();
    const longText = 'Un proyecto con un título muy extenso que debe quedar completamente visible dentro de la tira';
    const title = document.querySelector('[aria-label="Proyecto"]');
    title.value = longText;
    title.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(resolve => requestAnimationFrame(resolve));
    const fits = title.scrollHeight <= title.clientHeight + 2 && parseFloat(getComputedStyle(title).fontSize) <= 17;
    // Cancel the temporary sizing probe without changing persisted content.
    title.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    let rejected = false;
    try { await window.boardStorage.save({ version: 1, bays: [] }); } catch { rejected = true; }
    return {
      initialBays, initialStrips, reordered, firstId, stored, roundTrip, rejected,
      slots, columns, stripSelectors, arranged, archived, deletedId, fits, completed, completedId, completedStrip, adjacent,
      exposedRequire: typeof window.require !== 'undefined'
    };
  })()`);
  assert.equal(result.initialBays, 1);
  assert.equal(result.initialStrips, 8);
  assert.equal(result.reordered, true);
  assert.equal(result.stored.bays[0].strips.length, 7);
  assert.equal(result.stored.bays[1].strips.length, 1);
  assert.equal(result.stored.bays[1].name, 'En curso');
  assert.equal(result.stored.bays[0].strips.find(strip => strip.id === result.firstId).project, 'Proyecto editado');
  assert.equal(result.roundTrip.bays[0].strips.length, 8);
  assert.equal(result.slots, 4);
  assert.equal(result.columns, 2);
  assert.equal(result.stripSelectors, 0);
  assert.equal(result.arranged.bays[0].position, 1);
  assert.equal(result.arranged.bays[1].position, 3);
  assert.equal(result.archived.bin.length, 1);
  assert.equal(result.archived.bin[0].strip.id, result.deletedId);
  assert.equal(result.archived.bin[0].bayId, result.archived.bays[0].id);
  assert.ok(result.archived.bin[0].deletedAt);
  assert.equal(result.fits, true);
  assert.equal(result.adjacent, true);
  assert.equal(result.completed.done.length, 1);
  assert.deepEqual(result.completed.done[0].strip, result.completedStrip);
  assert.equal(result.completed.done[0].bayId, result.completed.bays[0].id);
  assert.ok(Number.isFinite(Date.parse(result.completed.done[0].completedAt)));
  assert.equal(result.completed.bin.length, 1);
  assert.ok(!result.completed.bays.some(bay => bay.strips.some(strip => strip.id === result.completedId)));
  assert.equal(result.rejected, true);
  assert.equal(result.exposedRequire, false);
  await new Promise(resolve => {
    page.once('did-finish-load', resolve);
    page.reload();
  });
  const persisted = await page.executeJavaScript(`new Promise((resolve, reject) => {
    let attempts = 0;
    const timer = setInterval(() => {
      if (document.querySelector('[aria-busy="false"]')) {
        clearInterval(timer);
        resolve(document.querySelectorAll('.strip').length === 6 && document.querySelector('[data-position="1"] .strip') && [...document.querySelectorAll('[aria-label="Proyecto"]')].some(input => input.value === 'Proyecto editado') ? true : false);
      } else if (++attempts > 200) { clearInterval(timer); reject(new Error('Reload timed out')); }
    }, 25);
  })`);
  assert.equal(persisted, true);
  await require('node:fs/promises').writeFile('/tmp/strip-bay-grid.png', (await page.capturePage()).toPNG());
  console.log('Electron smoke: 2x2 layout, bay swapping, bin deletion, hidden completion, text fitting, JSON persistence, settings, inline editing, drag reorder, cross-bay moves, reload and renderer isolation passed.');
};
