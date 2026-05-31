export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface GroundingSupport {
  segment?: {
    startIndex?: number;
    endIndex?: number;
    text?: string;
  };
  groundingChunkIndices?: number[];
}

export interface GroundingMetadata {
  searchEntryPoint?: {
    renderedContent?: string;
  };
  groundingChunks?: GroundingChunk[];
  groundingSupports?: GroundingSupport[];
  webSearchQueries?: string[];
}

export interface Attachment {
  type: 'image' | 'video' | 'youtube' | 'file';
  url: string;
  name?: string;
  data?: string; // base64 for files
  mimeType?: string;
}

export interface Usage {
  promptTokens: number;
  candidatesTokens: number;
  totalTokens: number;
  costUsd: number;
  costIls: number;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  groundingMetadata?: GroundingMetadata;
  isStreaming?: boolean;
  error?: boolean;
  attachment?: Attachment;
  attachments?: Attachment[];
  quoteContext?: string;
  wasTyped?: boolean;
  versions?: { text: string; groundingMetadata?: GroundingMetadata; timestamp: string, usage?: Usage }[];
  activeVersionIndex?: number;
  generationTimeMs?: number;
  usage?: Usage;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  model?: 'gemini-3.5-flash';
  answerStyle?: 'short' | 'neutral' | 'detailed';
  createdAt: string;
  isNew?: boolean;
}

export interface PersonalSettings {
  aboutMe: string;
  halakhicAuthority: string;
  customInstructions: string;
  apiKey?: string;
}

export interface User {
  id?: string;
  name: string;
  username?: string;
  email: string;
  password?: string;
  phone?: string;
  avatarUrl?: string;
  personalSettings?: PersonalSettings;
}

