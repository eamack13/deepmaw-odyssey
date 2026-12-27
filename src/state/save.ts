// Saving, loading, migrations and the copy-paste save codes.
import { freshState, freshDeep, withDefaults, SAVE_VERSION, type GameState } from './gamestate';

export const SAVE_KEY = 'deepmaw.odyssey';
export const LEGACY_KEY = 'deepmaw.v2';

/** Minimal storage interface so tests can pass a fake. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem?(k: string): void;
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
export function loadState(kv: KV, now = Date.now()): { state: GameState; source: 'odyssey' | 'legacy' | 'fresh' | 'corrupt' | 'backup' } {
  let raw: string | null = null;
  try { raw = kv.getItem(SAVE_KEY); } catch { raw = null; }
  if (raw) {
    try { return { state: migrate(JSON.parse(raw)), source: 'odyssey' }; } catch { /* fall through */ }
    // keep the unreadable save aside rather than losing it
    try { kv.setItem(SAVE_KEY + '.corrupt.' + now, raw); } catch { /* ignore */ }
  }
  // unreadable or gone: the newest backup that still opens
  for (const b of backups(kv)) { try { return { state: migrate(JSON.parse(b.data)), source: 'backup' }; } catch { /* try the one before */ } }
  let legacy: string | null = null;
  try { legacy = kv.getItem(LEGACY_KEY); } catch { legacy = null; }
  if (legacy) {
    try { return { state: migrate(JSON.parse(legacy)), source: 'legacy' }; } catch { /* ignore */ }
  }
  return { state: freshState(now), source: raw ? 'corrupt' : 'fresh' };
}

export function storeState(kv: KV, s: GameState, now = Date.now()) {
  s.lastSeen = now; const data = JSON.stringify(s);
  try { keepBackup(kv, now); } catch { /* a backup is a bonus: never let it stop the save */ }
  try { kv.setItem(SAVE_KEY, data); return true; } catch { /* full, or blocked */ }
  // out of room? the save itself matters more than its oldest backups
  for (const b of backups(kv).reverse()) { try { kv.removeItem?.(b.key); kv.setItem(SAVE_KEY, data); return true; } catch { /* still no room */ } }
  return false;
}

// ---------------- backups ----------------
// Three, turned over: every ten minutes of play the last good save is set aside before it is written over.
export const BACKUPS = 3, BACKUP_EVERY = 10 * 60 * 1000;
/** the backups, newest first */
export function backups(kv: KV): { key: string; at: number; data: string }[] {
  const out: { key: string; at: number; data: string }[] = [];
  for (let i = 0; i < BACKUPS; i++) { const key = `${SAVE_KEY}.bak.${i}`; try { const r = kv.getItem(key), m = r && /^(\d+)\|([^]*)$/.exec(r); if (m) out.push({ key, at: +m[1], data: m[2] }); } catch { /* skip */ } }
  return out.sort((a, b) => b.at - a.at);
}
function keepBackup(kv: KV, now: number) {
  const cur = kv.getItem(SAVE_KEY), have = backups(kv); if (!cur || (have[0] && now - have[0].at < BACKUP_EVERY && now >= have[0].at)) return;
  JSON.parse(cur); // only a save that reads is worth keeping
  const free = Array.from({ length: BACKUPS }, (_, i) => `${SAVE_KEY}.bak.${i}`).find((k) => !have.some((b) => b.key === k)) ?? have[have.length - 1].key;
  kv.setItem(free, now + '|' + cur);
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
