// Set this to a Firebase Web app configuration to override Firebase Hosting's configuration.
const firebaseConfig = null;
export const className = '班級聯絡簿';

const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
export const useEmulators = isLocal && new URLSearchParams(window.location.search).get('firebase') === 'emulator';

export async function loadFirebaseConfig() {
  if (useEmulators) return { apiKey: 'demo-key', projectId: 'demo-class-score' };
  if (firebaseConfig) return firebaseConfig;
  if (isLocal) return null;

  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration is unavailable.');
  const config = await response.json();
  if (!config.apiKey || !config.projectId || !config.appId) {
    throw new Error('Firebase Hosting configuration is incomplete.');
  }
  return config;
}
