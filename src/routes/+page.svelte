<script lang="ts">
  import { onMount } from 'svelte';
  import { migrateBoard, moveBay, moveStrip, type Board, type Bay, type Strip as StripData } from '../lib/board';
  import Strip from '../lib/Strip.svelte';

  let board = $state<Board>({ version: 1, bays: [], bin: [], done: [] });
  let ready = $state(false);
  let selected = $state<string | null>(null);
  let settings = $state(false);
  let dragged = $state<string | null>(null);
  let dropTarget = $state('');
  let draggedBay = $state<string | null>(null);
  let bayTarget = $state<number | null>(null);
  let status = $state('Cargando…');
  let error = $state('');
  let saveQueue = Promise.resolve();
  let revision = 0;
  const total = $derived(board.bays.reduce((sum, bay) => sum + bay.strips.length, 0));
  const two = (value: number) => String(value).padStart(2, '0');

  onMount(() => {
    void (async () => {
      try {
        if (window.boardStorage) board = await window.boardStorage.load();
        else {
          const saved = localStorage.getItem('strip-bay-board');
          if (saved) board = JSON.parse(saved);
          else {
            const response = await fetch('/board.json');
            if (!response.ok) throw new Error('No se pudo cargar board.json.');
            board = await response.json();
          }
        }
        if (board.version !== 1 || !Array.isArray(board.bays) || !board.bays.length) throw new Error('Tablero inválido.');
        board = migrateBoard(board);
        ready = true;
        status = 'Guardado local';
      } catch (cause) {
        error = 'No se pudo abrir el tablero. ' + String(cause);
        status = 'Error de carga';
      }
    })();
  });

  function save() {
    const snapshot: Board = JSON.parse(JSON.stringify(board));
    const current = ++revision;
    status = 'Guardando…';
    error = '';
    saveQueue = saveQueue.catch(() => {}).then(async () => {
      if (window.boardStorage) await window.boardStorage.save(snapshot);
      else localStorage.setItem('strip-bay-board', JSON.stringify(snapshot));
    }).then(() => {
      if (current === revision) status = 'Guardado local';
    }).catch(cause => {
      if (current === revision) {
        status = 'Sin guardar';
        error = 'No se pudo guardar. ' + String(cause);
      }
    });
  }

  function editStrip(strip: StripData, field: keyof StripData, value: string) {
    if (field === 'id' && (!value.trim() || board.bays.some(bay => bay.strips.some(item => item !== strip && item.id === value)))) {
      error = 'El código debe ser único y no puede estar vacío.';
      return false;
    }
    if (field === 'id' && selected === strip.id) selected = value;
    strip[field] = value;
    save();
    return true;
  }

  function move(id: string, bayId: string, beforeId?: string) {
    board = moveStrip(board, id, bayId, beforeId);
    save();
  }

  function keyboardMove(strip: StripData, bay: Bay, target: string, direction?: number) {
    if (!direction) return move(strip.id, target);
    const index = bay.strips.findIndex(item => item.id === strip.id);
    if (index + direction < 0 || index + direction >= bay.strips.length) return;
    move(strip.id, bay.id, bay.strips[direction < 0 ? index - 1 : index + 2]?.id);
  }

  function drop(event: DragEvent, bayId: string, beforeId?: string) {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    if (dragged) move(dragged, bayId, beforeId);
    dragged = null;
    dropTarget = '';
  }

  function dragOver(event: DragEvent, target: string) {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    dropTarget = target;
  }

  function addBay() {
    const position = Array.from({ length: 4 }, (_, i) => i).find(i => !board.bays.some(bay => bay.position === i));
    if (position === undefined) return;
    board.bays.push({ position, id: crypto.randomUUID(), name: 'Nueva bandeja', theme: 'plan', strips: [] });
    save();
  }

  function arrangeBay(id: string, position: number) {
    moveBay(board, id, position);
    save();
  }

  function completeStrip(bay: Bay, strip: StripData) {
    board.done.push({ strip: { ...strip }, bayId: bay.id, completedAt: new Date().toISOString() });
    bay.strips = bay.strips.filter(item => item.id !== strip.id);
    if (selected === strip.id) selected = null;
    save();
  }

  function deleteStrip(bay: Bay, strip: StripData) {
    board.bin.push({ strip: { ...strip }, bayId: bay.id, deletedAt: new Date().toISOString() });
    bay.strips = bay.strips.filter(item => item.id !== strip.id);
    if (selected === strip.id) selected = null;
    save();
  }

  function removeBay(bay: Bay) {
    if (board.bays.length === 1 || bay.strips.length) return;
    board.bays = board.bays.filter(item => item.id !== bay.id);
    save();
  }

  function renameBay(bay: Bay, input: HTMLInputElement) {
    const name = input.value.trim();
    if (!name) { input.value = bay.name; return; }
    bay.name = name;
    save();
  }
</script>

<svelte:head>
  <title>Strip Bay · Control de proyectos</title>
  <meta name="description" content="Tablero de proyectos con tiras horizontales y bandejas." />
</svelte:head>

<header class="top">
  <div class="shell">
    <div class="brand">▤ STRIP BAY</div>
    <button class="mode" disabled={!ready} aria-expanded={settings} onclick={() => settings = !settings}>Configurar bandejas</button>
  </div>
</header>

<main class="shell">
  <div class="hero">
    <div>
      <p class="kicker">TABLERO DE TIRAS</p>
      <h1>Control de proyectos</h1>
      <p class="intro">Arrastrá las bandejas por su cabecera y las tiras desde ⠿. Editá los campos directamente.</p>
    </div>
    <div class="totals"><b>{two(board.bays.length)}</b> BANDEJAS / <b>{two(total)}</b> TIRAS</div>
  </div>

  {#if error}<p class="error" role="alert">{error} {#if ready}<button onclick={save}>Reintentar guardado</button>{/if}</p>{/if}

  {#if settings}
    <section class="settings" aria-label="Configuración de bandejas">
      <h2>Bandejas</h2>
      <p>Personalizá el nombre y el color. Para eliminar una bandeja, mové primero sus tiras a otra.</p>
      {#each board.bays as bay (bay.id)}
        <div class="bay-setting">
          <input aria-label="Nombre de bandeja" value={bay.name} onchange={event => renameBay(bay, event.currentTarget)} />
          <select aria-label={'Color de ' + bay.name} value={bay.theme} onchange={event => { bay.theme = event.currentTarget.value as Bay['theme']; save(); }}>
            <option value="plan">Azul</option><option value="live">Verde</option>
            <option value="hold">Ámbar</option><option value="done">Gris · cerrado</option>
          </select>
          <select aria-label={'Posición de ' + bay.name} value={bay.position} onchange={event => arrangeBay(bay.id, Number(event.currentTarget.value))}>
            {#each Array.from({ length: 4 }, (_, i) => i) as position}
              <option value={position}>Fila {Math.floor(position / 2) + 1}, columna {position % 2 + 1}</option>
            {/each}
          </select>
          <button disabled={board.bays.length === 1 || bay.strips.length > 0} onclick={() => removeBay(bay)}>Eliminar</button>
        </div>
      {/each}
      <button disabled={board.bays.length >= 4} onclick={addBay}>Añadir bandeja</button>
    </section>
  {/if}

  <div class="board-scroll">
  <div class="board" aria-label="Tablero de 2 por 2" aria-busy={!ready}>
    {#each Array.from({ length: 4 }, (_, i) => i) as position (position)}
      {@const bay = board.bays.find(item => item.position === position)}
      <div class="grid-slot" class:bay-target={bayTarget === position} data-position={position} role="group"
        aria-label={'Fila ' + (Math.floor(position / 2) + 1) + ', columna ' + (position % 2 + 1)}
        ondragover={event => {
          if (!draggedBay) return;
          event.preventDefault();
          bayTarget = position;
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        }}
        ondrop={event => {
          if (!draggedBay) return;
          event.preventDefault();
          arrangeBay(draggedBay, position);
          draggedBay = null;
          bayTarget = null;
        }}>
      {#if bay}
      <section class={'bay ' + bay.theme} aria-labelledby={'bay-' + bay.id}>
        <header class="bayplate">
          <button class="bay-handle" draggable="true" aria-label={'Arrastrar bandeja: ' + bay.name}
            ondragstart={event => {
              draggedBay = bay.id;
              if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', bay.id); }
            }} ondragend={() => { draggedBay = null; bayTarget = null; }}>⠿</button>
          <span class="baynum">{two(position + 1)}</span>
          <h2 id={'bay-' + bay.id}>{bay.name}</h2>
          <span class="count">{bay.strips.length} {bay.strips.length === 1 ? 'TIRA' : 'TIRAS'}</span>
        </header>
        <div class="rails">
          {#each bay.strips as strip (strip.id)}
            <div role="group" aria-label={'Posición de ' + strip.project}
              class:drop-before={dropTarget === strip.id}
              ondragover={event => dragOver(event, strip.id)} ondrop={event => drop(event, bay.id, strip.id)}>
              <Strip {strip} bayId={bay.id} selected={selected === strip.id} closed={bay.theme === 'done'}
                onSelect={() => selected = selected === strip.id ? null : strip.id}
                onComplete={() => completeStrip(bay, strip)}
                onDelete={() => deleteStrip(bay, strip)}
                onEdit={(field, value) => editStrip(strip, field, value)}
                onMove={(target, direction) => keyboardMove(strip, bay, target, direction)}
                onDrag={event => {
                  dragged = strip.id;
                  if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', strip.id); }
                }}
                onDragEnd={() => { dragged = null; dropTarget = ''; }} />
            </div>
          {/each}
          <div class="vacant" class:drop-before={dropTarget === bay.id} role="group" aria-label={'Final de ' + bay.name}
            ondragover={event => dragOver(event, bay.id)} ondrop={event => drop(event, bay.id)}>
            {bay.strips.length ? 'Soltar al final' : 'Arrastrá una tira aquí'}
          </div>
        </div>
      </section>
      {:else}<span class="empty-slot">{Math.floor(position / 2) + 1} · {position % 2 + 1}</span>{/if}
      </div>
    {/each}
  </div>
  </div>
  <footer class="foot">
    <span role="status">{status}</span>
    <span>Papelera: {board.bin.length} tiras</span>
    <span>Enter o salir del campo para guardar · Esc para cancelar</span>
  </footer>
</main>
