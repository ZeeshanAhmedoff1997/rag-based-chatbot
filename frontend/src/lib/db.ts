import Dexie, { Table } from "dexie";

export type Role = "user" | "assistant";

export interface ChatMessage {
  id: string;              // UUID
  sessionId: string;       // which conversation
  anonId: string;          // local user id
  role: Role;
  text: string;
  sourceDocs?: string[];   // IDs of retrieved docs (optional)
  model?: string;
  tokensUsed?: number;
  createdAt: string;       // ISO
  isFinal?: boolean;       // streaming drafts will be false until final
}

export interface ChatSession {
  sessionId: string;
  anonId: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
  synced?: boolean;        // whether sent to backend
  serverSessionId?: string; // server canonical id after sync
}

class ChatDB extends Dexie {
  messages!: Table<ChatMessage, string>;
  sessions!: Table<ChatSession, string>;

  constructor() {
    super("RAGChatDB");
    this.version(1).stores({
      messages: "id, sessionId, anonId, createdAt",
      sessions: "sessionId, anonId, updatedAt, createdAt"
    });
  }
}

export const db = new ChatDB();
