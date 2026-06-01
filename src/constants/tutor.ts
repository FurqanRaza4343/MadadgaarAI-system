export type TutorLevel = 'matric' | 'inter' | 'university';

export const TUTOR_LEVELS: {
  id: TutorLevel;
  title: string;
  subtitle: string;
  baseFee: number;
  icon: string;
}[] = [
  {
    id: 'matric',
    title: 'Matric / Class 9–10',
    subtitle: 'Science, Math, English — monthly package',
    baseFee: 4000,
    icon: '📘',
  },
  {
    id: 'inter',
    title: 'Intermediate (FSc / FA / ICS)',
    subtitle: 'Pre-medical, Pre-engineering, Commerce',
    baseFee: 6000,
    icon: '📗',
  },
  {
    id: 'university',
    title: 'University / O & A Levels',
    subtitle: 'BSc, BS, MBA, O/A Level subjects',
    baseFee: 10000,
    icon: '🎓',
  },
];

export function tutorFeeForLevel(level: TutorLevel): number {
  return TUTOR_LEVELS.find((l) => l.id === level)?.baseFee ?? 4000;
}

export function tutorLevelLabel(level: TutorLevel): string {
  return TUTOR_LEVELS.find((l) => l.id === level)?.title ?? level;
}
