// Saving, loading, migrations and the copy-paste save codes.
import { freshState, freshDeep, withDefaults, SAVE_VERSION, type GameState } from './gamestate';

export const SAVE_KEY = 'deepmaw.odyssey';
export const LEGACY_KEY = 'deepmaw.v2';

/** Minimal storage interface so tests can pass a fake. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

/**
 * Migrations: MIGRATIONS[n] upgrades a save at version n to version n+1.
 * Version 0 is "a raw deepmaw.v2 save" (the original game's format).
 * Add a new entry here (and bump SAVE_VERSION) whenever the shape changes.
 */
export const MIGRATIONS: Record<number, (s: any) => any> = {
  0: (s) => {
    const st = freshState(Date.now());
    st.deep = withDefaults(s.deep ?? s, freshDeep());
    // An old save that already beat the Leviathan still gets the Reveal: it simply hasn't happened yet.
    return st;
  },
  // v1 → v2: Skyward arrives. withDefaults() fills the new `sky` block and the new character.
  1: (s) => ({ ...s }),
  // v2 → v3: the Still Grotto arrives (the `grotto` block; defaults fill it).
  2: (s) => ({ ...s }),
  // v3 → v4: Iron Tide (the `iron` block).
  3: (s) => ({ ...s }),
};

export function isLegacyDeep(raw: any): boolean {
  return !!raw && typeof raw === 'object' && raw.v === undefined && typeof raw.pearls === 'number' && typeof raw.up === 'object';
}

export function migrate(raw: any): GameState {
  let s = raw;
  if (isLegacyDeep(s)) s = { v: 0, deep: s };
  if (!s || typeof s !== 'object' || typeof s.v !== 'number') throw new Error('Not a Deepmaw save');
  if (s.v > SAVE_VERSION) throw new Error(`This save is from a newer build (v${s.v}). Update the game to load it.`);
  let guard = 0;
  while (s.v < SAVE_VERSION) {
    const m = MIGRATIONS[s.v];
    if (!m) throw new Error(`No migration from save version ${s.v}`);
    const next = m(s);
    next.v = s.v + 1;
    s = next;
    if (++guard > 100) throw new Error('Migration loop');
  }
  const out = withDefaults<GameState>(s, freshState(s.created ?? Date.now(), s.portrait?.seed));
  out.v = SAVE_VERSION;
  return out;
}

/** Load the Odyssey save, or import the original game's save, or start fresh. */
export function loadState(kv: KV, now = Date.now()): { state: GameState; source: 'odyssey' | 'legacy' | 'fresh' | 'corrupt' } {
  let raw: string | null = null;
  try { raw = kv.getItem(SAVE_KEY); } catch { raw = null; }
  if (raw) {
    try { return { state: migrate(JSON.parse(raw)), source: 'odyssey' }; } catch { /* fall through */ }
    // keep the unreadable save aside rather than losing it
    try { kv.setItem(SAVE_KEY + '.corrupt.' + now, raw); } catch { /* ignore */ }
  }
  let legacy: string | null = null;
  try { legacy = kv.getItem(LEGACY_KEY); } catch { legacy = null; }
  if (legacy) {
    try { return { state: migrate(JSON.parse(legacy)), source: 'legacy' }; } catch { /* ignore */ }
  }
  return { state: freshState(now), source: raw ? 'corrupt' : 'fresh' };
}

export function storeState(kv: KV, s: GameState, now = Date.now()) {
  s.lastSeen = now;
  try { kv.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}

// ---------------- save codes ----------------
// Format: DMO1.<base64url(JSON)>.<crc32 hex>. The checksum catches copy-paste damage.

export function crc32(str: string): number {
  let c: number, crc = 0xffffffff;
  for (let i = 0; i < str.length; i++) {
    c = (crc ^ str.charCodeAt(i)) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64Url(s: string): string {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportCode(s: GameState): string {
  const body = toB64Url(JSON.stringify(s));
  return `DMO1.${body}.${crc32(body).toString(16).padStart(8, '0')}`;
}

export function importCode(code: string): GameState {
  const clean = code.trim().replace(/\s+/g, '');
  const m = /^DMO1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(clean);
  if (!m) throw new Error('That does not look like a Deepmaw save code.');
  if (crc32(m[1]).toString(16).padStart(8, '0') !== m[2]) throw new Error('The code is damaged (checksum mismatch). Copy it again, all of it.');
  let json: unknown;
  try { json = JSON.parse(fromB64Url(m[1])); } catch { throw new Error('The code is damaged and could not be read.'); }
  return migrate(json);
}
