/**
 * The only module that knows which backend the app talks to.
 *
 * The Firebase web SDK is fetched from its CDN with a dynamic import inside
 * initFirebase. That is deliberate: a static `import ... from "https://..."` is
 * an ES module feature, and the page has to be a single classic script so it
 * can open straight from the folder. Everything else in the app depends on the
 * small `sdk` object handed out here, so swapping the backend never reaches the
 * use cases.
 */

/* ===== Put your project settings here (Firebase console -> Project settings -> Your apps) ===== */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBdIATFliKS_9iTzvvXYg0Z_CWsF50rF3Q",
  authDomain: "shalater-6b145.firebaseapp.com",
  projectId: "shalater-6b145",
  appId: "1:165705297456:web:62039a71558eb56c4387f5"
};
/* ====================================================================================== */

// Pinned on purpose: a floating version would let a CDN change what runs here.
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

/** The app can only start when the project settings are filled in. */
export const isConfigured = () =>
  Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

/**
 * Starts the SDK once and returns the handles the adapters need.
 * @returns {Promise<{auth:Object, db:Object, sdk:Object}>}
 */
export async function initFirebase() {
  const [appSdk, authSdk, firestoreSdk] = await Promise.all([
    import(SDK + "firebase-app.js"),
    import(SDK + "firebase-auth.js"),
    import(SDK + "firebase-firestore.js")
  ]);

  const { initializeApp } = appSdk;
  const { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } = authSdk;
  const {
    initializeFirestore,
    persistentLocalCache,
    collection,
    doc,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot
  } = firestoreSdk;

  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache() });
  const sdk = {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    collection,
    doc,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot
  };
  return { auth, db, sdk };
}
