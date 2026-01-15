import { FirebaseConfig } from '@/types/firebase';
import { initializeApp} from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

const firebaseConfig: FirebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || ''
};

// Validate that all required environment variables are present
const validateFirebaseConfig = (config: FirebaseConfig): FirebaseConfig => {
  const requiredKeys: (keyof FirebaseConfig)[] = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId'
  ];
  
  const missingKeys = requiredKeys.filter(key => !config[key]);
  
  if (missingKeys.length > 0) {
    const errorMessage = `Firebase configuration is incomplete. Missing: ${missingKeys.join(', ')}`;
    console.error('Firebase Config Validation Error:', {
      missingKeys,
      apiKeyPresent: config.apiKey ? `${config.apiKey.substring(0, 10)}...` : 'MISSING',
      authDomainPresent: !!config.authDomain,
      projectIdPresent: !!config.projectId,
      storageBucketPresent: !!config.storageBucket,
      messagingSenderIdPresent: !!config.messagingSenderId,
      appIdPresent: !!config.appId
    });
    
    throw new Error(errorMessage);
  }
  
  return config;
};

// Validate and initialize Firebase
let app;
try {
  const validatedConfig = validateFirebaseConfig(firebaseConfig);
  app = initializeApp(validatedConfig);
} catch (error) {
  console.error('Failed to initialize Firebase:', error);
  throw error;
}

// Initialize Firebase Auth
const auth = getAuth(app);

// Initialize Firestore
const db = getFirestore(app);

// Initialize Functions
const functions = getFunctions(app);

export { app, auth, db, functions };