// src/lib/storage.ts
import { db, ChatMessage, ChatSession } from "./db";
import { v4 as uuidv4 } from "uuid";

/**
 * Use localStorage for quick startup, but canonical store is IndexedDB.
 * This function returns the anonId for this browser (persist across reloads).
 */
export async function getOrCreateAnonId(): Promise<string> {
  // fast path: localStorage
  const local = typeof window !== "undefined" ? localStorage.getItem("rag_anon_id") : null;
  if (local) return local;

  // check DB: last session for this origin
  const last = await db.sessions.orderBy("createdAt").last();
  if (last && last.anonId) {
    localStorage.setItem("rag_anon_id", last.anonId);
    return last.anonId;
  }

  // generate
  const id = uuidv4();
  localStorage.setItem("rag_anon_id", id);

  // create a default session
  const sessionId = uuidv4();
  const now = new Date().toISOString();
  const session: ChatSession = {
    sessionId,
    anonId: id,
    title: "Conversation 1",
    createdAt: now,
    updatedAt: now,
    synced: false
  };
  await db.sessions.add(session);
  return id;
}

export async function createSessionForAnon(anonId: string, title?: string) {
  const sessionId = uuidv4();
  const now = new Date().toISOString();
  const s: ChatSession = {
    sessionId,
    anonId,
    title: title ?? `Conversation ${now}`,
    createdAt: now,
    updatedAt: now,
    synced: false
  };
  await db.sessions.add(s);
  return s;
}

export async function getSessionsForAnon(anonId: string) {
  return db.sessions.where("anonId").equals(anonId).sortBy("updatedAt");
}

export async function saveMessage(message: ChatMessage) {
  // upsert and update session timestamp atomically
  await db.transaction("rw", db.messages, db.sessions, async () => {
    await db.messages.put(message);
    await db.sessions.update(message.sessionId, { updatedAt: new Date().toISOString() });
  });
}

export async function bulkSaveMessages(messages: ChatMessage[]) {
  if (!messages.length) return;
  const sessionId = messages[0].sessionId;
  await db.transaction("rw", db.messages, db.sessions, async () => {
    await db.messages.bulkPut(messages);
    await db.sessions.update(sessionId, { updatedAt: new Date().toISOString() });
  });
}

export async function getMessagesForSession(sessionId: string, limit = 200, before?: string) {
  // Get all messages for the session first, then sort and filter
  const allMessages = await db.messages.where("sessionId").equals(sessionId).toArray();
  
  // Sort by createdAt
  const sortedMessages = allMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  
  if (before) {
    // Filter messages with createdAt <= before and take the last 'limit' items
    return sortedMessages.filter((m: ChatMessage) => m.createdAt <= before).slice(-limit);
  }
  
  // Take the last 'limit' items
  return sortedMessages.slice(-limit);
}

export async function markSessionSynced(sessionId: string, serverSessionId?: string) {
  await db.sessions.update(sessionId, { synced: true, serverSessionId });
}
