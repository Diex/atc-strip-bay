<script lang="ts">
  import type { Strip } from './board';

  interface Props {
    strip: Strip;
    selected: boolean;
    closed: boolean;
    bayId: string;
    onSelect: () => void;
    onDelete: () => void;
    onComplete: () => void;
    onEdit: (field: keyof Strip, value: string) => boolean;
    onDrag: (event: DragEvent) => void;
    onDragEnd: () => void;
    onMove: (bayId: string, direction?: number) => void;
  }
  let { strip, selected, closed, bayId, onSelect, onDelete, onComplete, onEdit, onDrag, onDragEnd, onMove }: Props = $props();

  function fitContent(node: HTMLTextAreaElement, _value: string) {
    function fit() {
      const width = node.clientWidth - 6;
      if (width <= 0) return;
      const base = node.classList.contains('project-name') ? 17 : node.classList.contains('primary') ? 13 : 12;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      let size = base;
      if (context) {
        const style = getComputedStyle(node);
        for (; size > 10; size--) {
          context.font = style.fontWeight + ' ' + size + 'px ' + style.fontFamily;
          if (context.measureText(node.value).width <= width) break;
        }
      }
      node.style.fontSize = size + 'px';
      node.style.height = '0px';
      node.style.height = node.scrollHeight + 'px';
    }
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (node.clientWidth !== width) { width = node.clientWidth; fit(); }
    });
    observer.observe(node);
    node.addEventListener('input', fit);
    fit();
    return { update: fit, destroy() { observer.disconnect(); node.removeEventListener('input', fit); } };
  }
</script>

{#snippet field(key: keyof Strip, label: string, className = '')}
  <textarea rows="1" use:fitContent={strip[key]} class={className} aria-label={label} value={strip[key]}
    onchange={event => { if (!onEdit(key, event.currentTarget.value)) event.currentTarget.value = strip[key]; }}
    onkeydown={event => {
      if (event.key === 'Enter') event.currentTarget.blur();
      if (event.key === 'Escape') {
        event.currentTarget.value = strip[key];
        event.currentTarget.dispatchEvent(new Event('input'));
        event.currentTarget.blur();
      }
    }}></textarea>
{/snippet}

<article class="strip" class:selected aria-label={strip.project} data-strip-id={strip.id}>
  <div class="strip-tools">
    <button class="drag-handle" type="button" draggable="true" aria-label={'Seleccionar o arrastrar: ' + strip.project}
      aria-pressed={selected} onclick={onSelect} ondragstart={onDrag} ondragend={onDragEnd} title="Arrastrar para mover">⠿</button>
    <button type="button" aria-label={'Subir: ' + strip.project} onclick={() => onMove(bayId, -1)}>↑</button>
    <button type="button" aria-label={'Bajar: ' + strip.project} onclick={() => onMove(bayId, 1)}>↓</button>
    <button class="complete-strip" type="button" aria-label={'Completar tira: ' + strip.project} onclick={onComplete} title="Marcar como completada y ocultar">✓</button>
    <button class="delete-strip" type="button" aria-label={'Eliminar tira: ' + strip.project} onclick={onDelete} title="Mover a la papelera">×</button>
  </div>
  <div class="project">
    {@render field('id', 'Código', 'code')}
    {@render field('project', 'Proyecto', 'project-name')}
    {@render field('category', 'Categoría', 'tag')}
  </div>
  <div class="cell">
    <span class="label">PRÓX. EVENTO</span>
    {@render field('date', 'Fecha', 'primary')}
    {@render field('event', 'Evento')}
  </div>
  <div class="cell">
    <span class="label">PRESUPUESTO</span>
    {@render field('budget', 'Presupuesto', 'primary')}
    {@render field('budgetNote', 'Nota de presupuesto')}
  </div>
  <div class="cell step">
    <span class="label">{closed ? 'RESULTADO' : 'PRÓX. PASO'}</span>
    {@render field('next', closed ? 'Resultado' : 'Próximo paso', 'primary')}
  </div>
</article>
