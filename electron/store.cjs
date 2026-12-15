const { readFile, mkdir, writeFile, rename } = require('node:fs/promises');
const path = require('node:path');

function validate(board, migrate = false) {
  if (board?.version !== 1 || !Array.isArray(board.bays) || !board.bays.length || board.bays.length > 4) throw new Error('Formato de tablero inválido.');
  board.bin ??= [];
  board.done ??= [];
  if (!Array.isArray(board.done)) throw new Error('Archivo de completadas inválido.');
  if (!Array.isArray(board.bin)) throw new Error('Papelera inválida.');
  const positions = new Set();
  const reserved = new Set(board.bays.map(bay => bay.position).filter(position => Number.isInteger(position) && position >= 0 && position < 4));
  const bayIds = new Set();
  const stripIds = new Set();
  for (const bay of board.bays) {
    if (typeof bay.id !== 'string' || !bay.id || bayIds.has(bay.id) ||
        typeof bay.name !== 'string' || !bay.name.trim() ||
        !['plan', 'live', 'hold', 'done'].includes(bay.theme) || !Array.isArray(bay.strips)) {
      throw new Error('Bandeja inválida.');
    }
    if (bay.position === undefined || (migrate && Number.isInteger(bay.position) && bay.position >= 4 && bay.position < 16)) {
      bay.position = Array.from({ length: 4 }, (_, i) => i).find(i => !reserved.has(i));
      reserved.add(bay.position);
    }
    if (!Number.isInteger(bay.position) || bay.position < 0 || bay.position > 3 || positions.has(bay.position)) {
      throw new Error('Posición de bandeja inválida.');
    }
    positions.add(bay.position);
    bayIds.add(bay.id);
    for (const strip of bay.strips) {
      if (!['id', 'project', 'category', 'date', 'event', 'budget', 'budgetNote', 'next']
        .every(key => typeof strip?.[key] === 'string') || !strip.id || stripIds.has(strip.id)) {
        throw new Error('Tira inválida.');
      }
      stripIds.add(strip.id);
    }
  }
  for (const [entries, timestamp] of [[board.bin, 'deletedAt'], [board.done, 'completedAt']]) {
    for (const entry of entries) {
      if (typeof entry?.bayId !== 'string' || typeof entry[timestamp] !== 'string' ||
          !Number.isFinite(Date.parse(entry[timestamp])) ||
          !['id', 'project', 'category', 'date', 'event', 'budget', 'budgetNote', 'next']
            .every(key => typeof entry.strip?.[key] === 'string') || !entry.strip.id) {
        throw new Error('Tira archivada inválida.');
      }
    }
  }
  return board;
}

function createStore(file, seed) {
  let queue = Promise.resolve();
  function save(board) {
    const content = JSON.stringify(validate(board), null, 2) + '\n';
    const write = queue.catch(() => {}).then(async () => {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file + '.tmp', content, 'utf8');
      await rename(file + '.tmp', file);
    });
    queue = write;
    return write;
  }
  async function load() {
    await queue;
    try {
      return validate(JSON.parse(await readFile(file, 'utf8')), true);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const board = validate(JSON.parse(await readFile(seed, 'utf8')));
      await save(board);
      return board;
    }
  }
  return { load, save };
}

module.exports = { createStore, validate };
