import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, setPersistence, browserSessionPersistence } from "firebase/auth";
import { getFirestore, collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, orderBy, getDoc, setDoc } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyA9tCGqxlaIwtj5JLdqvy6aXCVT38aZiqw",
    authDomain: "exhibitions-60ad5.firebaseapp.com",
    projectId: "exhibitions-60ad5",
    storageBucket: "exhibitions-60ad5.firebasestorage.app",
    messagingSenderId: "573207577916",
    appId: "1:573207577916:web:26817aa0f21f485d228a39",
    measurementId: "G-0JCXSV5CG2"
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
setPersistence(auth, browserSessionPersistence).catch((error) => {
    console.error("Error setting session persistence:", error);
});
export const db = getFirestore(app);

// --- COLLECTION CONFIGURATION (REVERTED) ---
export const REGISTRATIONS_COLLECTION = 'registrations_temp';

// --- AUTH FUNCTIONS ---

export const registerUser = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        return userCredential.user;
    } catch (error) {
        console.error("Error registering user:", error);
        throw error;
    }
};

// --- ADMIN FUNCTIONS ---

export const getAllRegistrations = async () => {
    try {
        const q = query(collection(db, REGISTRATIONS_COLLECTION), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error getting all registrations:", error);
        throw error;
    }
};

export const checkIsAdmin = async (email) => {
    if (email === "samir.bechar@claivax.com") return true;
    try {
        const q = query(collection(db, "admins"), where("email", "==", email));
        const snapshot = await getDocs(q);
        return !snapshot.empty;
    } catch (e) {
        console.error("Error checking admin role:", e);
        return false;
    }
};

export const addAdminUser = async (email) => {
    let secondaryApp = null;
    try {
        const q = query(collection(db, "admins"), where("email", "==", email));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) throw new Error("Cet administrateur existe déjà.");

        secondaryApp = initializeApp(firebaseConfig, `SecondaryApp-${Date.now()}`);
        const secondaryAuth = getAuth(secondaryApp);
        const tempPassword = Math.random().toString(36).slice(-10) + "A!1";
        await createUserWithEmailAndPassword(secondaryAuth, email, tempPassword);
        await sendPasswordResetEmail(secondaryAuth, email);

        await addDoc(collection(db, "admins"), {
            email,
            createdAt: serverTimestamp()
        });
        await signOut(secondaryAuth);
        return true;
    } catch (error) {
        console.error("Error adding admin:", error);
        if (error.code === 'auth/email-already-in-use') {
            const secondaryApp = initializeApp(firebaseConfig, `SecondaryApp-${Date.now()}`);
            const secondaryAuth = getAuth(secondaryApp);
            await sendPasswordResetEmail(secondaryAuth, email);
            await addDoc(collection(db, "admins"), {
                email,
                createdAt: serverTimestamp()
            });
            await deleteApp(secondaryApp);
            return true;
        }
        throw error;
    } finally {
        if (secondaryApp) await deleteApp(secondaryApp);
    }
};

export const getAdmins = async () => {
    try {
        const q = query(collection(db, "admins"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
        return [];
    }
};

export const removeAdminUser = async (docId) => { };

// --- CORE REGISTRATION FUNCTIONS (RECAPTURED SINGLE COLLECTION) ---

export const saveRegistration = async (data, uid = null) => {
    try {
        // Sanitize undefined values (Critical Fix from Milestone)
        const sanitize = (val) => val === undefined ? null : val;

        const safeData = Object.keys(data).reduce((acc, key) => {
            acc[key] = sanitize(data[key]);
            return acc;
        }, {});

        const docRef = await addDoc(collection(db, REGISTRATIONS_COLLECTION), {
            ...safeData,
            uid: uid,
            createdAt: serverTimestamp()
        });

        return docRef.id;

    } catch (error) {
        console.error("Error adding document: ", error);
        throw error;
    }
};

export const getUserRegistration = async (uid, eventType = 'training') => {
    try {
        // We now query the single collection. We match by UID and (optionally) Event Type.
        // Note: Earlier versions might not have 'eventType' effectively, but new ones do.
        // We prioritize finding *specifically* the event requested.

        const q = query(
            collection(db, REGISTRATIONS_COLLECTION),
            where("uid", "==", uid),
            where("eventType", "==", eventType)
        );
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            return { id: docSnap.id, ...docSnap.data() };
        }

        // AUTO-FILL ATTEMPT (SIMULATED FOR REVERTED DB)
        // If we can't find this specific event, check if the user has ANY registration to pull profile data from?
        // This is tricky without a separate 'users' collection.
        // Let's query ONLY by UID to see if we have *something*
        const qAny = query(collection(db, REGISTRATIONS_COLLECTION), where("uid", "==", uid), orderBy("createdAt", "desc"));
        const anySnapshot = await getDocs(qAny);

        if (!anySnapshot.empty) {
            const existingData = anySnapshot.docs[0].data();
            // Return profile info but imply incomplete for THIS event
            // Filter out event-specific fields? Or just return effectively 'profile' fields.
            // For simplicity/robustness match:
            return {
                ...existingData,
                id: null,
                completed: false,
                // Reset event-specific fields to avoid carrying them over inappropriately
                // e.g. standId, formula, participants for a potentially different event type?
                // For now, simply returning existingData usually works for Auto-Fill 
                // because the form 'initialData' uses shared names (raisonSociale, etc.)
            };
        }

        return null;

    } catch (error) {
        console.error("Error fetching user registration:", error);
        throw error;
    }
};

export const updateRegistration = async (docId, data) => {
    try {
        const docRef = doc(db, REGISTRATIONS_COLLECTION, docId);

        // Sanitize update data as well
        const sanitize = (val) => val === undefined ? null : val;
        const safeData = Object.keys(data).reduce((acc, key) => {
            acc[key] = sanitize(data[key]);
            return acc;
        }, {});

        await updateDoc(docRef, {
            ...safeData,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error("Error updating document:", error);
        throw error;
    }
};

export const checkEmailRegistered = async (email) => {
    try {
        const q = query(collection(db, REGISTRATIONS_COLLECTION), where("email", "==", email));
        const snapshot = await getDocs(q);
        return !snapshot.empty;
    } catch (error) {
        console.error("Error checking email registration:", error);
        return false;
    }
};
