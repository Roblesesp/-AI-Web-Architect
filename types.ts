
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export type GeneratedCode = GeneratedFile[];
