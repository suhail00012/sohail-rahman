import { AuthSession, StoredAccount, UserRole } from '../types/store';

const ACCOUNTS_KEY = 'mks_accounts_v1';
const SESSION_KEY = 'mks_session_v1';

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

function generateSalt(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

/**
 * Pure-JS SHA-256 fallback for insecure non-localhost HTTP origins
 * where window.crypto.subtle may be undefined.
 */
function sha256FallbackHex(input: string): string {
  const utf8 = unescape(encodeURIComponent(input));
  const msgLen = utf8.length;
  const words: number[] = [];
  for (let i = 0; i < msgLen; i++) {
    words[i >> 2] = (words[i >> 2] || 0) | ((utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8));
  }
  words[msgLen >> 2] = (words[msgLen >> 2] || 0) | (0x80 << (24 - (msgLen % 4) * 8));
  const bitLen = msgLen * 8;
  const paddedLen = (((msgLen + 8) >> 6) + 1) * 16;
  words[paddedLen - 1] = bitLen >>> 0;
  words[paddedLen - 2] = Math.floor(bitLen / 0x100000000);

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < paddedLen; i += 16) {
    const W = new Array<number>(64);
    for (let t = 0; t < 16; t++) W[t] = words[i + t] || 0;
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256FallbackHex(payload);
    }
  }
  return sha256FallbackHex(payload);
}

export function hasAdminAccount(): boolean {
  return readAccounts().some((a) => a.role === 'admin');
}

function toSession(account: StoredAccount): AuthSession {
  return {
    userId: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    loggedInAt: new Date().toISOString(),
  };
}

export type AuthResult = { ok: true; session: AuthSession } | { ok: false; error: string };

export async function setupAdminAccount(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) return { ok: false, error: 'Owner name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid admin email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Admin password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.role === 'admin')) {
    return { ok: false, error: 'An admin account already exists. Sign in instead.' };
  }
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, error: 'This email is already registered as a user account.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const admin: StoredAccount = {
    id: `adm-${Date.now().toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    role: 'admin',
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeAccounts([...accounts, admin]);
  const session = toSession(admin);
  saveSession(session);
  return { ok: true, session };
}

export async function registerUserAccount(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) return { ok: false, error: 'Full name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const user: StoredAccount = {
    id: `usr-${Date.now().toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    role: 'user',
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeAccounts([...accounts, user]);
  const session = toSession(user);
  saveSession(session);
  return { ok: true, session };
}

export async function loginAccount(
  email: string,
  password: string,
  requiredRole?: UserRole
): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, error: 'Enter both email and password.' };
  }

  const accounts = readAccounts();
  const account = accounts.find((a) => a.email === cleanEmail);
  if (!account) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  if (requiredRole && account.role !== requiredRole) {
    return {
      ok: false,
      error:
        requiredRole === 'admin'
          ? 'This account does not have Owner Admin privileges.'
          : 'Use the Admin Login tab to sign in with an owner account.',
    };
  }

  const candidateHash = await hashPassword(password, account.salt);
  if (candidateHash !== account.passwordHash) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const session = toSession(account);
  saveSession(session);
  return { ok: true, session };
}

export async function changeAdminPassword(
  adminUserId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === adminUserId && a.role === 'admin');
  if (idx === -1) {
    return { ok: false, error: 'Admin account not found.' };
  }

  const admin = accounts[idx];
  const currentHash = await hashPassword(currentPassword, admin.salt);
  if (currentHash !== admin.passwordHash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const nextSalt = generateSalt();
  const nextHash = await hashPassword(newPassword, nextSalt);
  accounts[idx] = { ...admin, salt: nextSalt, passwordHash: nextHash };
  writeAccounts(accounts);
  return { ok: true };
}

export function logoutSession() {
  saveSession(null);
}
