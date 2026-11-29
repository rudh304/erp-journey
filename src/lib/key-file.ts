/**
 * Answer key, one small file per question: /keys/<hash>.json, generated at build time by
 * src/pages/keys/[h].json.ts. The name is a salted SHA-256 of the question id, so the files can't be
 * listed by guessing, and the exam fetches a question's file only after it has been answered.
 * (A static site can't truly hide its answers; this only keeps them out of casual view.)
 */
import type { Key } from './exam-key';

const KEY_SALT = 'erp-journey:keys:v1';

export async function keyFileName(id: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${KEY_SALT}:${id}`));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function fetchKey(id: string, base: string): Promise<Key> {
  const res = await fetch(`${base}/keys/${await keyFileName(id)}.json`);
  if (!res.ok) throw new Error(`answer key for ${id}: HTTP ${res.status}`);
  return res.json();
}
