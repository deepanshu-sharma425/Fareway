import { hashToken } from './db';

/**
 * Packs something into a text that only this server can read and make. So the browser can carry it
 * from one request to the next, and the server does not have to wait for the database.
 *
 * `purpose` keeps two kinds of texts apart: one can not be used in place of the other.
 */
export function createSeal<T extends object>(secret: string, purpose: string, now = Date.now) {
  const key = crypto.subtle.importKey(
    'raw',
    Buffer.from(hashToken(`fareway:${purpose}:${secret}`), 'hex'),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );

  return {
    async pack(value: T, keepMs: number): Promise<string> {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const text = Buffer.from(JSON.stringify({ value, endsAt: now() + keepMs }));
      const packed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key, text);
      return Buffer.concat([iv, Buffer.from(packed)]).toString('base64url');
    },

    /** null when the text is not ours, was changed, or is too old. */
    async open(packed: string): Promise<T | null> {
      const bytes = Buffer.from(packed, 'base64url');
      try {
        const text = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: bytes.subarray(0, 12) },
          await key,
          bytes.subarray(12),
        );
        const { value, endsAt } = JSON.parse(Buffer.from(text).toString()) as {
          value: T;
          endsAt: number;
        };
        return endsAt > now() ? value : null;
      } catch {
        return null;
      }
    },
  };
}
