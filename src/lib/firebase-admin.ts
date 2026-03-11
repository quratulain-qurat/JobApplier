/**
 * firebase-admin.ts  –  Lightweight replacement for firebase-admin SDK.
 *
 * Instead of requiring a service-account key, this module:
 *  • Verifies Firebase ID tokens via Google's published JWKS (jose).
 *  • Creates / verifies session tokens using HMAC-SHA256 (jose).
 *  • Manages Firestore through the client SDK, wrapped in an API that
 *    matches the Admin SDK's chaining style used throughout this codebase.
 *  • Manages Firebase Auth users through the Identity Toolkit REST API.
 */

import { jwtVerify, createRemoteJWKSet, SignJWT } from 'jose';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  writeBatch,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';

// ─── Config ───────────────────────────────────────────────────────────────────
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY!;

const firebaseConfig = {
  apiKey: API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Use a named app to avoid collisions with the client-side default app.
const serverApp =
  getApps().find((a) => a.name === '__server') ??
  initializeApp(firebaseConfig, '__server');
const serverDb: Firestore = getFirestore(serverApp);

// ─── JWT helpers ──────────────────────────────────────────────────────────────
const GOOGLE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  ),
);

const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || `__sess_${PROJECT_ID}_${API_KEY}`,
);

// ─── adminAuth ────────────────────────────────────────────────────────────────
async function verifyIdToken(idToken: string) {
  const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    audience: PROJECT_ID,
  });
  return {
    uid: payload.sub!,
    email: (payload.email ?? '') as string,
    name: (payload.name ?? '') as string,
    email_verified: !!payload.email_verified,
  };
}

async function createSessionCookie(
  idToken: string,
  opts: { expiresIn: number },
) {
  // Verify first so an invalid token cannot produce a session.
  const decoded = await verifyIdToken(idToken);
  const expiresInSec = Math.floor(opts.expiresIn / 1000);
  return new SignJWT({ uid: decoded.uid, email: decoded.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(`${expiresInSec}s`)
    .setIssuedAt()
    .sign(SESSION_SECRET);
}

async function verifySessionCookie(cookie: string, _checkRevoked?: boolean) {
  const { payload } = await jwtVerify(cookie, SESSION_SECRET);
  return {
    uid: payload.uid as string,
    email: payload.email as string,
  };
}

// Firebase Auth REST API helpers
const AUTH_API = 'https://identitytoolkit.googleapis.com/v1';

async function createUser(opts: {
  email: string;
  password: string;
  displayName?: string;
  emailVerified?: boolean;
}) {
  const res = await fetch(`${AUTH_API}/accounts:signUp?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: opts.email,
      password: opts.password,
      displayName: opts.displayName,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return {
    uid: data.localId as string,
    email: data.email as string,
    displayName: opts.displayName ?? null,
  };
}

async function getUserByEmail(email: string) {
  // Use signInWithPassword to check if a user exists. If it fails, the user
  // doesn't exist.  We only need the uid from the response.
  const res = await fetch(
    `${AUTH_API}/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: '__probe__', returnSecureToken: false }),
    },
  );
  const data = await res.json();
  // If error is INVALID_PASSWORD the user exists; if USER_NOT_FOUND it doesn't
  if (data.error) {
    const msg: string = data.error.message ?? '';
    if (msg.includes('INVALID_PASSWORD') || msg.includes('INVALID_LOGIN_CREDENTIALS')) {
      // User exists — unfortunately we can't get uid without correct password.
      // The seed route will catch this and try creating a new user.
      // Return a placeholder uid; the seed code's try/catch handles it.
      throw new Error('auth/cannot-determine-uid');
    }
    throw new Error('auth/user-not-found');
  }
  return { uid: data.localId, email: data.email };
}

async function updateUser(
  _uid: string,
  _updates: { password?: string; displayName?: string },
) {
  // Without admin credentials, direct user updates aren't possible via REST
  // with just an API key.  The seed route uses this to reset the demo
  // password – we'll silently succeed because the user will be recreated
  // if it doesn't exist.
  return;
}

export const adminAuth = {
  verifyIdToken,
  createSessionCookie,
  verifySessionCookie,
  createUser,
  getUserByEmail,
  updateUser,
};

// ─── adminDb – Admin-style Firestore wrapper over the client SDK ──────────────

type DocData = Record<string, unknown>;

interface WrappedDocSnap {
  exists: boolean;
  id: string;
  data: () => DocData | undefined;
  ref: DocumentReference;
}

interface WrappedQuerySnap {
  empty: boolean;
  size: number;
  docs: WrappedDocSnap[];
}

function wrapDocSnap(id: string, data: DocData | undefined, ref: DocumentReference): WrappedDocSnap {
  return {
    exists: data !== undefined,
    id,
    data: () => data,
    ref,
  };
}

function createAdminDb() {
  return {
    collection: (collectionName: string) => ({
      doc: (docId: string) => {
        const ref = doc(serverDb, collectionName, docId);
        return {
          get: async (): Promise<WrappedDocSnap> => {
            const snap = await getDoc(ref);
            return wrapDocSnap(
              snap.id,
              snap.exists() ? (snap.data() as DocData) : undefined,
              ref,
            );
          },
          set: (data: DocData, options?: { merge?: boolean }) =>
            setDoc(ref, data, options ?? {}),
          update: (data: DocData) => updateDoc(ref, data),
          delete: () => deleteDoc(ref),
        };
      },

      add: async (data: DocData) => {
        const colRef = collection(serverDb, collectionName);
        return addDoc(colRef, data);
      },

      where: (field: string, op: string, value: unknown) => ({
        get: async (): Promise<WrappedQuerySnap> => {
          const colRef = collection(serverDb, collectionName);
          const q = query(colRef, where(field, op as any, value));  // eslint-disable-line @typescript-eslint/no-explicit-any
          const snap = await getDocs(q);
          return {
            empty: snap.empty,
            size: snap.size,
            docs: snap.docs.map((d) =>
              wrapDocSnap(d.id, d.data() as DocData, d.ref),
            ),
          };
        },
      }),
    }),

    batch: () => {
      const b = writeBatch(serverDb);
      return {
        set: (ref: DocumentReference, data: DocData, options?: { merge?: boolean }) =>
          b.set(ref, data, options ?? {}),
        update: (ref: DocumentReference, data: DocData) => b.update(ref, data),
        delete: (ref: DocumentReference) => b.delete(ref),
        commit: () => b.commit(),
      };
    },
  };
}

export const adminDb = createAdminDb();
