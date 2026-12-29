// Login only. Used by the dashboard, never by public pages.
import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, connectAuthEmulator, initializeAuth, onIdTokenChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'

const env = import.meta.env
export const loginReady = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_API_URL)
let auth

function getLogin() {
  if (!auth) {
    // These three values are public by design. What a person may do is decided by the API.
    auth = initializeAuth(initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
    }), { persistence: browserLocalPersistence })
    if (env.VITE_FIREBASE_EMULATOR) connectAuthEmulator(auth, env.VITE_FIREBASE_EMULATOR, { disableWarnings: true })
  }
  return auth
}

export const watchLogin = (callback) => onIdTokenChanged(getLogin(), callback)
export const logIn = (email, password) => signInWithEmailAndPassword(getLogin(), email.trim(), password)
export const logOut = () => signOut(getLogin())
export const token = async (fresh = false) => getLogin().currentUser?.getIdToken(fresh)
export const sendPasswordLink = (email) => sendPasswordResetEmail(getLogin(), email.trim())
