export type Level = {
  /** Seconds the muscles stay squeezed. */
  hold: number;
  /** Seconds to let go completely. */
  relax: number;
  reps: number;
  sets: number;
  /** Seconds of rest between sets. */
  rest: number;
};

export type ProgramId = 'basico' | 'resistencia' | 'rapidas';

export type Program = {
  id: ProgramId;
  name: { es: string; en: string };
  summary: { es: string; en: string };
  levels: Level[];
};

export const PREPARE_SECONDS = 5;

// General example routines, not a prescription. The relax phase is never shorter
// than the hold, because letting go fully is half of the exercise.
export const PROGRAMS: Program[] = [
  {
    id: 'basico',
    name: { es: 'Básico', en: 'Basics' },
    summary: {
      es: 'Contracciones cortas para aprender a encontrar y soltar el músculo.',
      en: 'Short squeezes to learn how to find the muscle and let it go.'
    },
    levels: [
      { hold: 3, relax: 3, reps: 10, sets: 1, rest: 0 },
      { hold: 3, relax: 3, reps: 10, sets: 2, rest: 30 },
      { hold: 4, relax: 4, reps: 10, sets: 3, rest: 30 }
    ]
  },
  {
    id: 'resistencia',
    name: { es: 'Resistencia', en: 'Endurance' },
    summary: {
      es: 'Sostener más tiempo, poco a poco, hasta llegar a 10 segundos.',
      en: 'Holding a little longer each level, up to 10 seconds.'
    },
    levels: [
      { hold: 5, relax: 5, reps: 8, sets: 2, rest: 30 },
      { hold: 8, relax: 8, reps: 8, sets: 2, rest: 45 },
      { hold: 10, relax: 10, reps: 10, sets: 2, rest: 60 }
    ]
  },
  {
    id: 'rapidas',
    name: { es: 'Rápidas', en: 'Quick flicks' },
    summary: {
      es: 'Apretar y soltar rápido, como cuando toses o estornudas.',
      en: 'Fast squeeze and release, the way you would before a cough or sneeze.'
    },
    levels: [
      { hold: 1, relax: 2, reps: 10, sets: 1, rest: 0 },
      { hold: 1, relax: 2, reps: 10, sets: 2, rest: 20 },
      { hold: 1, relax: 1, reps: 15, sets: 2, rest: 20 }
    ]
  }
];

export const programById = (id: ProgramId): Program =>
  PROGRAMS.find(p => p.id === id) ?? PROGRAMS[0];

export const levelOf = (id: ProgramId, level: number): Level => {
  const p = programById(id);
  return p.levels[Math.min(Math.max(level, 0), p.levels.length - 1)];
};
