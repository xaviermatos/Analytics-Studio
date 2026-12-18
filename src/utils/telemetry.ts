import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const SESSION_KEY = 'analytics_studio_session_id';
const VISITOR_LOGGED_KEY = 'analytics_studio_visitor_logged';

export function getSessionId(): string {
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId || !/^[a-zA-Z0-9_\-]{5,128}$/.test(sessionId)) {
    sessionId = 'sess_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export async function logVisitorSession(): Promise<void> {
  if (sessionStorage.getItem(VISITOR_LOGGED_KEY)) return;

  const sessionId = getSessionId();
  try {
    const colRef = collection(db, 'analytics_events');
    await addDoc(colRef, {
      eventType: 'visitor_session',
      sessionId,
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
    sessionStorage.setItem(VISITOR_LOGGED_KEY, 'true');
  } catch (error) {
    // Non-blocking telemetry logging
    console.warn('Visitor session log failed:', error);
  }
}

export async function logAppAction(actionName: string, metadata?: Record<string, any>): Promise<void> {
  const sessionId = getSessionId();
  const safeActionName = String(actionName || 'action').replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, 128);
  const safeMetadata = metadata ? JSON.stringify(metadata).slice(0, 1024) : '';

  try {
    const colRef = collection(db, 'analytics_events');
    const payload: Record<string, any> = {
      eventType: 'action_run',
      sessionId,
      actionName: safeActionName || 'action',
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
    };
    if (safeMetadata) {
      payload.metadata = safeMetadata;
    }
    await addDoc(colRef, payload);
  } catch (error) {
    console.warn('App action log failed:', error);
  }
}
