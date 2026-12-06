export const POSITION_GAP = 1000;

type WithPosition = { id: string; position: number };

export function isStrictlyIncreasing(tasks: WithPosition[]): boolean {
  return tasks.every((t, i) => i === 0 || t.position > tasks[i - 1].position);
}

export function calculatePosition(
  columnTasks: WithPosition[],
  targetIndex: number,
): number | null {
  const prev = columnTasks[targetIndex - 1];
  const next = columnTasks[targetIndex];

  if (!prev && !next) return POSITION_GAP; // kolom kosong

  if (!prev) {
    const pos = Math.floor(next.position / 2); // paling atas
    return pos < next.position ? pos : null;
  }

  if (!next) return prev.position + POSITION_GAP; // paling bawah

  const mid = Math.floor((prev.position + next.position) / 2); // di tengah
  return mid > prev.position && mid < next.position ? mid : null;
}