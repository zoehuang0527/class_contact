// Set this to a Firebase Web app configuration to override Firebase Hosting's configuration.
const firebaseConfig = null;
export const className = '班級聯絡簿';

// Only enable this for Local Emulator Suite testing.
export const useEmulators = false;

export async function loadFirebaseConfig() {
  if (firebaseConfig) return firebaseConfig;
  if (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return null;

  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration is unavailable.');
  const config = await response.json();
  if (!config.apiKey || !config.projectId || !config.appId) {
    throw new Error('Firebase Hosting configuration is incomplete.');
  }
  return config;
}
