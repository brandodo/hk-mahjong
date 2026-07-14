import { type App, initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let app: App | null = null;

function getApp(): App | null {
  if (app) return app;
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return null;

  try {
    if (getApps().length === 0) {
      app = initializeApp({
        credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
      });
    } else {
      app = getApps()[0];
    }
    return app;
  } catch {
    console.warn('Firebase not configured -- auth disabled');
    return null;
  }
}

/**
 * Verify a Firebase ID token. Returns the UID if valid, null otherwise.
 * If Firebase is not configured, returns null (guest mode).
 */
export async function verifyToken(token: string): Promise<string | null> {
  const fbApp = getApp();
  if (!fbApp) return null;

  try {
    const decoded = await getAuth(fbApp).verifyIdToken(token);
    return decoded.uid;
  } catch {
    return null;
  }
}
