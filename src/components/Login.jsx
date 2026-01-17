import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth, checkEmailRegistered } from '../config/firebase';
import { Loader2, ArrowLeft } from 'lucide-react';

const Login = ({ onRegisterClick }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [resetMessage, setResetMessage] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await signInWithEmailAndPassword(auth, email, password);
            // Auth state change will be handled by parent
        } catch (err) {
            console.error("Login error:", err);
            setError("Email ou mot de passe incorrect.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (!email) {
            setError("Veuillez entrer votre email.");
            return;
        }
        setLoading(true);
        setError('');
        setResetMessage('');

        try {
            // Check if user is actually registered in our database
            const isRegistered = await checkEmailRegistered(email);
            if (!isRegistered) {
                setError("Aucun compte n'est associé à cet email.");
                setLoading(false);
                return;
            }

            await sendPasswordResetEmail(auth, email);
            setResetMessage("Un lien de réinitialisation a été envoyé à votre adresse email.");

            // Clear message and switch back after a delay
            setTimeout(() => {
                setIsResetting(false);
                setResetMessage('');
            }, 6000);
        } catch (err) {
            console.error("Reset error:", err);
            if (err.code === 'auth/user-not-found') {
                setError("Aucun utilisateur trouvé avec cet email.");
            } else {
                setError("Erreur lors de l'envoi de l'email. Veuillez réessayer.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-sm mx-auto mt-2">
            <div className="bg-white p-4 rounded-lg shadow-md">
                <h2 className="text-lg font-bold text-center text-primary mb-3">
                    {isResetting ? 'Réinitialiser le mot de passe' : 'Connexion'}
                </h2>

                {error && (
                    <div className="bg-red-50 text-red-600 p-2 rounded mb-3 text-xs">
                        {error}
                    </div>
                )}

                {resetMessage && (
                    <div className="bg-green-50 text-green-600 p-2 rounded mb-3 text-xs">
                        {resetMessage}
                    </div>
                )}

                {isResetting ? (
                    <form onSubmit={handleResetPassword} className="space-y-3">
                        <p className="text-xs text-gray-600 mb-2">Entrez votre adresse email pour recevoir un lien de réinitialisation.</p>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary text-white py-2 rounded hover:bg-green-700 transition-colors flex justify-center items-center gap-2 text-sm"
                        >
                            {loading ? <Loader2 className="animate-spin" size={16} /> : 'Envoyer le lien'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setIsResetting(false); setError(''); }}
                            className="w-full text-gray-500 text-xs hover:text-gray-700 flex items-center justify-center gap-2"
                        >
                            <ArrowLeft size={14} /> Retour
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleLogin} className="space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Mot de passe</label>
                            <input
                                type="password"
                                required
                                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <div className="text-right mt-1">
                                <button
                                    type="button"
                                    onClick={() => { setIsResetting(true); setError(''); }}
                                    className="text-xs text-primary hover:underline font-medium"
                                >
                                    Mot de passe oublié ?
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary text-white py-2 rounded hover:bg-green-700 transition-colors flex justify-center items-center gap-2 text-sm"
                        >
                            {loading ? <Loader2 className="animate-spin" size={16} /> : 'Se connecter'}
                        </button>
                    </form>
                )}

                {!isResetting && (
                    <div className="mt-4 text-center text-xs text-gray-600">
                        Pas encore inscrit ?{' '}
                        <button
                            onClick={onRegisterClick}
                            className="text-primary font-bold hover:underline"
                        >
                            S'inscrire au séminaire
                        </button>
                    </div>
                )}
            </div>
            <div className="mt-4 text-center text-xs text-gray-500 font-medium">Développé par CLAIVAX Solutions</div>
        </div>
    );
};

export default Login;
