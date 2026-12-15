export type Strip = {
  id: string;
  project: string;
  category: string;
  date: string;
  event: string;
  budget: string;
  budgetNote: string;
  next: string;
};

export type Bay = {
  id: string;
  name: string;
  theme: 'plan' | 'live' | 'hold' | 'done';
  position: number;
  strips: Strip[];
};

export type BinEntry = { strip: Strip; bayId: string; deletedAt: string };
export type DoneEntry = { strip: Strip; bayId: string; completedAt: string };
export type Board = { version: 1; bays: Bay[]; bin: BinEntry[]; done: DoneEntry[] };

// Preserve existing boards, assigning their bays to the first available cells.
export function migrateBoard(board: Board): Board {
  board.bin ??= [];
  board.done ??= [];
  const occupied = new Set(board.bays.map(bay => bay.position).filter(position => Number.isInteger(position) && position >= 0 && position < 4));
  for (const bay of board.bays) {
    if (bay.position === undefined || bay.position >= 4) {
      const position = Array.from({ length: 4 }, (_, i) => i).find(i => !occupied.has(i));
      if (position === undefined) throw new Error('El tablero admite hasta 4 bandejas.');
      bay.position = position;
      occupied.add(position);
    }
  }
  return board;
}

export function moveBay(board: Board, id: string, position: number) {
  const bay = board.bays.find(item => item.id === id);
  if (!bay || !Number.isInteger(position) || position < 0 || position > 3) return;
  const occupant = board.bays.find(item => item.position === position);
  if (occupant) occupant.position = bay.position;
  bay.position = position;
}

declare global {
  interface Window {
    boardStorage?: {
      load: () => Promise<Board>;
      save: (board: Board) => Promise<void>;
    };
  }
}

export function moveStrip(board: Board, stripId: string, bayId: string, beforeId?: string): Board {
  const copy: Board = JSON.parse(JSON.stringify(board));
  const source = copy.bays.find(bay => bay.strips.some(strip => strip.id === stripId));
  const target = copy.bays.find(bay => bay.id === bayId);
  if (!source || !target || stripId === beforeId) return board;
  if (beforeId && !target.strips.some(strip => strip.id === beforeId)) return board;
  const index = source.strips.findIndex(strip => strip.id === stripId);
  const [strip] = source.strips.splice(index, 1);
  const destination = beforeId ? target.strips.findIndex(item => item.id === beforeId) : target.strips.length;
  target.strips.splice(destination, 0, strip);
  return copy;
}
