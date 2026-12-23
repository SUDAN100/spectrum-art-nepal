import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let cachedAuth: Auth | null = null;

export function getAdminAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  const adminApp = getApps().length
    ? getApp()
    : initializeApp({
        projectId: process.env['FIREBASE_PROJECT_ID'] || firebaseConfig.projectId,
      });
  cachedAuth = getAuth(adminApp);
  return cachedAuth;
}
