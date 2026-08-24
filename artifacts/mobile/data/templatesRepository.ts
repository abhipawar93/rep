import AsyncStorage from '@react-native-async-storage/async-storage';

export type TemplateCategory = 'Writing' | 'Planning' | 'Research' | 'Personal';

export interface Template {
  id: string;
  name: string;
  description: string;
  prompt: string;
  category: TemplateCategory;
  uses: number;
  updatedAt: string;
  favorite: boolean;
  accent: 'coral' | 'ink' | 'sage' | 'amber';
}

const STORAGE_KEY = '@luma-workspace/templates/v1';

const seedTemplates: Template[] = [
  {
    id: 'weekly-reset',
    name: 'The weekly reset',
    description: 'Turn a scattered week into a kind, workable plan.',
    prompt: 'Look at my notes and commitments. Help me choose three priorities, one thing to defer, and a gentle first step for Monday.',
    category: 'Planning',
    uses: 18,
    updatedAt: '2024-06-18T09:30:00.000Z',
    favorite: true,
    accent: 'coral',
  },
  {
    id: 'clear-the-draft',
    name: 'Clear the draft',
    description: 'Find the sharp idea hiding in a messy first pass.',
    prompt: 'Edit this draft for clarity and warmth. Keep my point of view, remove repetition, and suggest a stronger opening.',
    category: 'Writing',
    uses: 12,
    updatedAt: '2024-06-15T16:10:00.000Z',
    favorite: true,
    accent: 'ink',
  },
  {
    id: 'curious-brief',
    name: 'Curious brief',
    description: 'A research companion for getting oriented quickly.',
    prompt: 'Give me a balanced brief on this topic. Separate what is known, what is debated, and what I should read next.',
    category: 'Research',
    uses: 9,
    updatedAt: '2024-06-11T11:45:00.000Z',
    favorite: false,
    accent: 'sage',
  },
  {
    id: 'decision-room',
    name: 'Decision room',
    description: 'Make space for the trade-offs before choosing.',
    prompt: 'Help me make this decision. Ask only the questions that matter, map the trade-offs, and end with a clear recommendation.',
    category: 'Personal',
    uses: 7,
    updatedAt: '2024-06-03T08:05:00.000Z',
    favorite: false,
    accent: 'amber',
  },
  {
    id: 'meeting-to-momentum',
    name: 'Meeting to momentum',
    description: 'A thoughtful handoff from conversation to action.',
    prompt: 'Turn these meeting notes into decisions, owners, open questions, and the next three actions with suggested dates.',
    category: 'Planning',
    uses: 5,
    updatedAt: '2024-05-28T14:20:00.000Z',
    favorite: false,
    accent: 'coral',
  },
];

function cloneSeed() {
  return seedTemplates.map((template) => ({ ...template }));
}

export async function loadTemplates(): Promise<Template[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initial = cloneSeed();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed)) throw new Error('The template shelf could not be read.');
  return parsed as Template[];
}

async function persist(templates: Template[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  return templates;
}

export async function updateTemplate(id: string, changes: Pick<Template, 'name' | 'description' | 'prompt'>) {
  const templates = await loadTemplates();
  const next = templates.map((template) =>
    template.id === id ? { ...template, ...changes, updatedAt: new Date().toISOString() } : template,
  );
  return persist(next);
}

export async function deleteTemplate(id: string) {
  const templates = await loadTemplates();
  return persist(templates.filter((template) => template.id !== id));
}

export async function runTemplate(id: string) {
  const templates = await loadTemplates();
  const next = templates.map((template) =>
    template.id === id ? { ...template, uses: template.uses + 1, updatedAt: new Date().toISOString() } : template,
  );
  await persist(next);
  return next.find((template) => template.id === id);
}