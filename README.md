# Strip Bay

Aplicación de escritorio en SvelteKit y Electron basada en la maqueta del tablero de tiras. Comienza con una bandeja «Proyectos» y ocho tiras de ejemplo. Las bandejas y las tiras se pueden editar y se guardan localmente.

## Abrir en macOS

Requiere Node.js 22.17+ (o Node.js 24) y npm. Desde la carpeta extraída:

```sh
npm ci
npm start
```

## Comandos

- `npm run dev`: desarrollo de la interfaz en el navegador.
- `npm run check`: comprobación de tipos y componentes.
- `npm run build`: genera la interfaz estática en `build/`.
- `npm run test:desktop`: prueba de arranque y selección en Electron; requiere una sesión gráfica compatible.
- `npm run package:mac`: compila y genera una aplicación local para la arquitectura de tu Mac dentro de `out/`. No produce un instalador notarizado.

Los tipos y movimientos están en `src/lib/board.ts`; los datos iniciales en `static/board.json`; la tira está en `src/lib/Strip.svelte`. No requiere un servidor, base de datos ni cuenta en tiempo de ejecución.


## Edición y bandejas

Editá cualquier campo directamente en la tira. Enter o salir del campo guarda; Escape cancela la edición actual. Los códigos deben ser únicos y no estar vacíos.

Arrastrá desde ⠿ y soltá sobre una tira para colocarla antes, o en el área inferior para colocarla al final de una bandeja. Las flechas permiten reordenar con teclado; para cambiar de bandeja, arrastrá la tira a la bandeja de destino.

En **Configurar bandejas**, agregá bandejas y cambiá sus nombres o colores. Gris indica una bandeja cerrada y muestra «Resultado». Solo se pueden eliminar bandejas vacías y siempre debe quedar una.

## Almacenamiento

En el primer inicio, Electron copia `static/board.json` a `board.json` en su directorio `userData` (normalmente `~/Library/Application Support/strip-bay/board.json` en macOS). Los cambios se guardan automáticamente allí con escrituras serializadas y reemplazo atómico. El pie del tablero indica el estado del guardado. Cambiar el JSON inicial no reemplaza un tablero existente.

Para editar el archivo guardado manualmente, cerrá primero la aplicación. El formato contiene `version: 1` y una lista `bays`; cada bandeja tiene `id`, `name`, `theme` y `strips`. Los temas válidos son `plan`, `live`, `hold` y `done`. Los identificadores deben ser únicos. Los archivos inválidos muestran un error de carga y no se reemplazan automáticamente.

En navegador, los cambios se guardan en localStorage, separado del archivo de Electron. La prueba `npm run test:desktop` usa un directorio temporal y verifica edición, configuración, reordenamiento, movimientos entre bandejas, persistencia al recargar y aislamiento del renderer.

## Distribución y papelera

El tablero tiene 4 posiciones en una grilla de 2 × 2. Arrastrá una bandeja desde ⠿ en su cabecera hasta una posición vacía; si está ocupada, ambas bandejas intercambian posiciones. También podés elegir fila y columna en **Configurar bandejas**. Las celdas tienen altura uniforme y las tiras se desplazan dentro de cada bandeja. El tablero mantiene sus dos columnas en pantallas pequeñas mediante desplazamiento horizontal.

La cabecera y las tiras usan el color de la bandeja. Los campos ajustan su tamaño de letra y crecen en altura para mostrar contenido largo sin cortarlo.

El botón × de cada tira la mueve a `bin` en el JSON, conservando todos sus campos, `bayId` y `deletedAt`. No hay borrado permanente ni interfaz de restauración. Las bandejas guardan `position` entre 0 y 3; los tableros anteriores reciben posiciones automáticamente y una papelera vacía, sin perder sus datos.

El botón ✓ junto a × marca una tira como completada y la oculta del tablero. Se conserva en la colección `done` del JSON con todos sus campos, `bayId` y `completedAt`, separada de la papelera. Las tiras completadas permanecen ocultas al reiniciar; todavía no hay una interfaz para restaurarlas.
