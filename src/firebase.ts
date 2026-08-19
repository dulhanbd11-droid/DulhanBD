import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';

import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const analytics = getAnalytics(app);

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

export const auth = getAuth(app);

/**
 * Validates the connection to Firestore.
 */
async function testConnection() {
  try {
    await getDocFromServer(
      doc(db, 'test', 'connection')
    );

    console.log('Firestore connection OK');
  } catch (error) {
    console.error('Firestore connection failed:', error);
  }
}

testConnection();