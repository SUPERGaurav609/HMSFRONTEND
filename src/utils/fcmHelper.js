import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { firebaseConfig, firebaseVapidKey, isFirebaseConfigured } from '../config/firebaseConfig';
import { notificationService } from '../services/api';

let cachedMessaging = null;

const getOrInitMessaging = async () => {
  if (!isFirebaseConfigured()) return null;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  if (!cachedMessaging) {
    cachedMessaging = getMessaging(app);
  }
  return cachedMessaging;
};

const registerServiceWorker = async () => {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  const query = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId
  }).toString();

  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`);
};

/**
 * Prompts browser notification permission (if still default), extracts a real Firebase FCM
 * registration token when VITE_FIREBASE_* keys are set, and saves it to backend.
 */
export const requestPermissionAndSyncFcm = async ({ userId, manualToken } = {}) => {
  if (manualToken && manualToken.trim()) {
    const clean = manualToken.trim();
    localStorage.setItem('hms_fcm_token', clean);
    const res = await notificationService.registerFcmToken({ token: clean, device: 'manual-fcm' });
    console.log('[FCM Client] Manual FCM token saved:', `${clean.slice(0, 18)}...`);
    return { granted: true, mode: 'manual', token: clean, fcmTokenCount: res.data?.fcmTokenCount || 1 };
  }

  let permission = typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported';
  if (permission === 'default' && typeof window !== 'undefined' && 'Notification' in window) {
    permission = await window.Notification.requestPermission();
  }
  console.log('[FCM Client] Browser Notification permission:', permission);

  if (permission !== 'granted') {
    return { granted: false, permission, mode: 'permission_denied', fcmTokenCount: 0 };
  }

  if (isFirebaseConfigured()) {
    try {
      const messaging = await getOrInitMessaging();
      if (messaging) {
        const swRegistration = await registerServiceWorker().catch((err) => {
          console.error('[FCM Client] Service worker registration failed:', err?.message || err);
          return undefined;
        });
        const fcmToken = await getToken(messaging, {
          ...(firebaseVapidKey ? { vapidKey: firebaseVapidKey } : {}),
          ...(swRegistration ? { serviceWorkerRegistration: swRegistration } : {})
        });
        if (fcmToken) {
          localStorage.setItem('hms_fcm_token', fcmToken);
          const res = await notificationService.registerFcmToken({ token: fcmToken, device: 'firebase-web' });
          console.log('[FCM Client] Real Firebase FCM token synced:', `${fcmToken.slice(0, 22)}...`, 'count:', res.data?.fcmTokenCount);
          return {
            granted: true,
            permission: 'granted',
            mode: 'firebase',
            token: fcmToken,
            fcmTokenCount: res.data?.fcmTokenCount || 1
          };
        }
      }
    } catch (err) {
      console.error('[FCM Client] Firebase getToken failed:', err?.message || err);
    }
  } else {
    console.warn('[FCM Client] VITE_FIREBASE_* keys not found in frontend .env');
  }

  return {
    granted: true,
    permission: 'granted',
    mode: 'browser_only',
    token: null,
    fcmTokenCount: 0
  };
};

export const listenForegroundFcm = async (callback) => {
  const messaging = await getOrInitMessaging();
  if (!messaging) return () => {};
  return onMessage(messaging, (payload) => {
    console.log('[FCM Client] Foreground push received:', payload);
    callback?.(payload);
  });
};

export const removeStoredFcmToken = async () => {
  const stored = localStorage.getItem('hms_fcm_token');
  if (!stored) return;
  try {
    await notificationService.removeFcmToken({ token: stored });
    console.log('[FCM Client] Removed FCM token on logout');
  } catch {
    // Ignore cleanup errors on logout
  }
  localStorage.removeItem('hms_fcm_token');
};
