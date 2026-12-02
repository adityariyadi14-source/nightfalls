/**
 * Firebase project for Google / email login and the cloud save.
 * Paste the web app config from the Firebase console here (Project settings → Your apps → Web).
 * These values are public identifiers, not secrets: the Firestore security rules protect the data.
 * Leave as null to keep the game fully offline (login buttons are then hidden).
 */
export const FIREBASE_CONFIG: null | {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
} = {
  apiKey: 'AIzaSyAPXfHoeJyDkfj76lRYmDNldceONHyRlC4',
  authDomain: 'nightfallz-688b2.firebaseapp.com',
  projectId: 'nightfallz-688b2',
  storageBucket: 'nightfallz-688b2.firebasestorage.app',
  messagingSenderId: '3173926273',
  appId: '1:3173926273:web:4c4581de5fc4d65337d480'
};

