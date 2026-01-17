import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, addAdminUser } from "../config/firebase";

export const seedAdminAccount = async () => {
    const email = "samir.bechar@claivax.com";
    const password = "Default";

    try {
        // 1. Try to create the user
        await createUserWithEmailAndPassword(auth, email, password);
        console.log("Admin account created successfully.");

        // 2. Ensure it's in the admins collection (for logic consistency)
        await addAdminUser(email);

        // 3. Sign out immediately so we don't disrupt the current session state unexpectedly
        // await signOut(auth); 
        // Actually, let's keep them logged in if they just ran the app? 
        // No, user wants to "login". So we create and sign out.
        await signOut(auth);

        alert(`Admin created: ${email} / ${password}. You can now login.`);
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            console.log("Admin account already exists. Good.");
            // Ensure admin collection record exists even if auth exists
            try {
                await addAdminUser(email);
            } catch (e) {
                // Ignore if duplicate in firestore (if I didn't handle uniquness there, but addAdminUser pushes new doc)
                // My addAdminUser doesn't check dupes in Firestore? 
                // checkIsAdmin checks "email == ...", so duplicates in 'admins' collection don't break logic, just slightly messy.
                // But checkIsAdmin has a hardcoded check for this specific email anyway.
            }
        } else {
            console.error("Error seeding admin:", error);
            alert("Error creating admin: " + error.message);
        }
    }
};
