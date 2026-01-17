import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import RegistrationForm from '../../components/RegistrationForm';
import { checkIsAdmin, auth, getUserRegistration, saveRegistration, updateRegistration, registerUser } from '../../config/firebase';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { generateReceipt } from '../../utils/pdfGenerator';
import Login from '../../components/Login';

import StandSelection from './components/StandSelection';
import FormulaSelection from './components/FormulaSelection';
import RecapStep from './components/RecapStep';
import ExhibitionsProfile from './components/ExhibitionsProfile';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
                    <div className="max-w-xl w-full bg-white rounded-lg shadow-xl p-8 border border-red-200">
                        <h1 className="text-2xl font-bold text-red-600 mb-4">Une erreur est survenue</h1>
                        <p className="text-gray-600 mb-4">Veuillez rafraîchir la page ou contacter le support si le problème persiste.</p>
                        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto text-red-800 font-mono">
                            {this.state.error && this.state.error.toString()}
                        </pre>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-6 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium"
                        >
                            Rafraîchir la page
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

function ExhibitionsApp() {
    return (
        <ErrorBoundary>
            <AppContent />
        </ErrorBoundary>
    );
}

function AppContent() {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [registrationId, setRegistrationId] = useState(null); // To store docId after step 1
    const [participants, setParticipants] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [view, setView] = useState('login');
    const [loadingUser, setLoadingUser] = useState(true);

    React.useEffect(() => {
        let isMounted = true;

        // Safety timeout in case Firebase auth hangs
        const timeoutId = setTimeout(() => {
            if (isMounted) {
                console.warn("Auth listener timed out, forcing loading false");
                setLoadingUser(false);
            }
        }, 5000);

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            console.log("Auth state changed:", currentUser?.uid);
            setUser(currentUser);
            if (currentUser) {
                // Check if Admin
                try {
                    const isAdmin = await checkIsAdmin(currentUser.email);
                    if (isAdmin) {
                        if (isMounted) setLoadingUser(false);
                        navigate('/admin');
                        return; // Stop further processing for admin
                    }
                } catch (e) {
                    console.error("Admin check failed", e);
                }

                setIsSubmitting(true);
                if (isMounted) setView('register'); // Switch view so UI handles logged-in state
                try {
                    const data = await getUserRegistration(currentUser.uid, 'exhibitions');
                    if (isMounted) {
                        if (data) {
                            setUserData(data);
                            setParticipants(data.participants || 1);
                        }
                    }
                } catch (e) {
                    console.error("Error fetching data", e);
                } finally {
                    if (isMounted) setIsSubmitting(false);
                }
            } else {
                if (isMounted) {
                    setUserData(null);
                    setView('login');
                }
            }
            if (isMounted) setLoadingUser(false);
            clearTimeout(timeoutId);
        });

        return () => {
            isMounted = false;
            unsubscribe();
            clearTimeout(timeoutId);
        };
    }, []);

    // Handle Step 1 Submit (Registration)
    const handleStep1Submit = async (formData) => {
        setIsSubmitting(true);
        try {
            let uid = user?.uid;

            if (!uid && formData.email && formData.password) {
                try {
                    const newUser = await registerUser(formData.email, formData.password);
                    uid = newUser.uid;
                } catch (authError) {
                    console.error("Auth Error:", authError);
                    if (authError.code === 'auth/email-already-in-use') {
                        throw authError;
                    }
                    throw authError; // Rethrow others
                }
            }

            const detailedData = {
                ...formData,
                eventType: 'exhibitions',
                step: 1 // Track progress
            };

            // Save or Update
            let docId = registrationId || userData?.id;

            if (docId) {
                await updateRegistration(docId, detailedData);
            } else {
                docId = await saveRegistration(detailedData, uid);
            }

            // If we just created the auth user, the useEffect will trigger and set user/userData
            // But we might need to manually set registrationId if we didn't have it
            setRegistrationId(docId);

            // Critical Fix: Update local userData state immediately so subsequent steps have access to profile info
            setUserData(prev => ({ ...prev, ...detailedData, id: docId }));

            // Move to Step 2
            setCurrentStep(2);
            window.scrollTo(0, 0);

        } catch (error) {
            console.error("Error submitting form: ", error);
            if (error.code === 'auth/email-already-in-use') {
                throw error; // Let Form handle it
            }
            alert("Une erreur est survenue lors de l'enregistrement.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Step 2 (Stand)
    const handleStep2Submit = async (standData) => {
        setIsSubmitting(true);
        try {
            const docId = registrationId || userData?.id;
            if (!docId) throw new Error("No registration ID found");

            await updateRegistration(docId, {
                ...standData,
                step: 2
            });

            // Update local state so Step 3 gets the new data immediately
            setUserData(prev => ({ ...prev, ...standData }));

            setCurrentStep(3);
            window.scrollTo(0, 0);
        } catch (e) {
            console.error(e);
            alert("Erreur lors de la sélection du stand");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Step 3 (Formula)
    const handleStep3Submit = async (formulaData) => {
        setIsSubmitting(true);
        try {
            const docId = registrationId || userData?.id;
            if (!docId) throw new Error("No registration ID found");

            await updateRegistration(docId, {
                ...formulaData,
                step: 3
            });

            // Update local state so Step 4 (Recap) gets the new data immediately
            setUserData(prev => ({ ...prev, ...formulaData }));

            // Move to Step 4 (Recap)
            setCurrentStep(4);
            window.scrollTo(0, 0);
        } catch (e) {
            console.error(e);
            alert("Erreur lors de la sélection de la formule");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Step 4 (Finalize)
    const handleStep4Submit = async () => {
        setIsSubmitting(true);
        try {
            const docId = registrationId || userData?.id;
            if (!docId) throw new Error("No registration ID found");

            const finalData = {
                step: 4,
                completed: true
            };

            await updateRegistration(docId, finalData);

            // Update local state to reflect completion (Triggering profile view)
            setUserData(prev => ({ ...prev, ...finalData }));

            // alert("Inscription finalisée avec succès !"); // Removed for smooth transition
            // window.location.reload(); // Removed to show ProfileView
        } catch (e) {
            console.error(e);
            alert("Erreur lors de la finalisation");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleProfileUpdate = async (updatedData) => {
        setIsSubmitting(true);
        try {
            const docId = registrationId || userData?.id;
            if (!docId) throw new Error("No registration ID found");

            await updateRegistration(docId, updatedData);
            setUserData(prev => ({ ...prev, ...updatedData }));
            alert("Profil mis à jour avec succès");
        } catch (error) {
            console.error("Error updating profile:", error);
            alert("Erreur lors de la mise à jour du profil");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loadingUser) {
        return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
    }

    // Logged In View logic removed to allow unified return to handle state


    // Not Logged In View (The Main Registration Flow)
    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            <Header title="Bienvenue au Salon Régional de la Production Algérienne" date="Bejaia le 18, 19 et 20 Janvier 2026" variant="exhibitions" />

            <main className="container mx-auto px-4 py-2">
                {view === 'login' ? (
                    <div className="max-w-4xl mx-auto">
                        <StandSelection
                            userData={userData}
                            onNext={(stand) => console.log('Stand selected:', stand)}
                            onBack={() => console.log('Back clicked')}
                        />
                    </div>
                ) : userData && userData.completed ? (
                    // Completed / Profile View
                    <div className="max-w-4xl mx-auto">
                        <ExhibitionsProfile
                            userData={userData}
                            onSignOut={() => signOut(auth)}
                        />
                    </div>
                ) : (
                    // Registration Flow (Steps)
                    <div className="max-w-3xl mx-auto">
                        <div className="mb-4">
                            <button onClick={() => { setView('login'); setCurrentStep(1); }} className="text-gray-500 hover:text-primary mb-4 flex items-center gap-2">
                                ← Retour à la connexion
                            </button>

                            {/* Stepper Indicator */}
                            <div className="flex items-center justify-between mb-8 px-8">

                                <div className={`flex flex-col items-center ${currentStep >= 1 ? 'text-primary' : 'text-gray-400'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-2 ${currentStep >= 1 ? 'bg-primary text-white' : 'bg-gray-200'}`}>1</div>
                                    <span className="text-sm">Inscription</span>
                                </div>
                                <div className={`flex-1 h-1 mx-4 ${currentStep >= 2 ? 'bg-primary' : 'bg-gray-200'}`}></div>
                                <div className={`flex flex-col items-center ${currentStep >= 2 ? 'text-primary' : 'text-gray-400'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-2 ${currentStep >= 2 ? 'bg-primary text-white' : 'bg-gray-200'}`}>2</div>
                                    <span className="text-sm">Choix du Stand</span>
                                </div>
                                <div className={`flex-1 h-1 mx-4 ${currentStep >= 3 ? 'bg-primary' : 'bg-gray-200'}`}></div>
                                <div className={`flex flex-col items-center ${currentStep >= 3 ? 'text-primary' : 'text-gray-400'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-2 ${currentStep >= 3 ? 'bg-primary text-white' : 'bg-gray-200'}`}>3</div>
                                    <span className="text-sm">Options de Stand</span>
                                </div>
                                <div className={`flex-1 h-1 mx-4 ${currentStep >= 4 ? 'bg-primary' : 'bg-gray-200'}`}></div>
                                <div className={`flex flex-col items-center ${currentStep >= 4 ? 'text-primary' : 'text-gray-400'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-2 ${currentStep >= 4 ? 'bg-primary text-white' : 'bg-gray-200'}`}>4</div>
                                    <span className="text-sm">Récapitulatif</span>
                                </div>
                            </div>
                        </div>

                        {currentStep === 1 && (
                            <RegistrationForm
                                showParticipants={false}
                                onSubmit={handleStep1Submit}
                                isSubmitting={isSubmitting}
                                onCancel={() => setView('login')}
                                initialData={userData} // Enable Pre-filling
                            />
                        )}

                        {currentStep === 2 && (
                            <React.Suspense fallback={<div>Chargement...</div>}>
                                <StandSelection
                                    userData={userData} // Pass user data for initial selection
                                    onNext={handleStep2Submit}
                                    onBack={() => setCurrentStep(1)}
                                />
                            </React.Suspense>
                        )}

                        {currentStep === 3 && (
                            <React.Suspense fallback={<div>Chargement...</div>}>
                                <FormulaSelection
                                    userData={userData} // Pass user data for stand info calculations
                                    onNext={handleStep3Submit}
                                    onBack={() => setCurrentStep(2)}
                                    isSubmitting={isSubmitting}
                                />
                            </React.Suspense>
                        )}

                        {currentStep === 4 && (
                            <React.Suspense fallback={<div>Chargement...</div>}>
                                <RecapStep
                                    userData={userData}
                                    onBack={() => setCurrentStep(3)}
                                    onConfirm={handleStep4Submit}
                                    isSubmitting={isSubmitting}
                                />
                            </React.Suspense>
                        )}
                    </div>
                )
                }
            </main >
        </div >
    );
}

export default ExhibitionsApp;
