export type AppTab = 'assistant' | 'wiki' | 'tree' | 'shield';

export interface RelativeProfile {
  id: string;
  name: string;
  type: string;
  portrait: string;
  description: string;
  warnings: string[];
  strategyGroups: {
    title: string;
    items: string[];
  }[];
}

export interface FamilyNode {
  id: string;
  name: string;
  relation: string;
  tags?: string[];
  note?: string;
  x: number;
  y: number;
  generation: number; // 0 for self, -1 for parents, -2 for grandparents, 1 for children etc.
  parents?: string[]; // IDs of parents
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
