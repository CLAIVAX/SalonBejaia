import React, { useState } from 'react';
import { UserPlus, Trash2, Shield } from 'lucide-react';

const AdministrationTab = ({ admins, onAddAdmin, onRemoveAdmin }) => {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: '' }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email) return;

        setIsSubmitting(true);
        setStatusMessage(null);
        try {
            await onAddAdmin(email);
            setEmail("");
            setStatusMessage({ type: 'success', text: "Administrateur ajouté et email d'invitation envoyé." });
            // Clear success message after 5 seconds
            setTimeout(() => setStatusMessage(null), 5000);
        } catch (error) {
            setStatusMessage({ type: 'error', text: error.message || "Erreur lors de l'ajout de l'administrateur." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Gestion des Administrateurs</h2>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <UserPlus size={20} className="text-primary" />
                    Ajouter un administrateur
                </h3>
                <form onSubmit={handleSubmit} className="flex gap-4 items-start">
                    <div className="flex-1 max-w-md">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email de l'utilisateur</label>
                        <input
                            type="email"
                            required
                            placeholder="ex: new.admin@claivax.com"
                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent ${statusMessage?.type === 'error' ? 'border-red-300 focus:ring-red-200' : 'border-gray-300'}`}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        {statusMessage && (
                            <p className={`text-sm mt-2 ${statusMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                                {statusMessage.text}
                            </p>
                        )}
                    </div>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-6 px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-green-800 transition-colors disabled:opacity-50 h-[42px]"
                    >
                        {isSubmitting ? 'Ajout...' : 'Ajouter'}
                    </button>
                </form>
                <p className="text-sm text-gray-500 mt-2">
                    L'utilisateur pourra accéder au dashboard administratif lors de sa prochaine connexion.
                </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                        <Shield size={20} className="text-gray-600" />
                        Administrateurs Actuels ({admins.length})
                    </h3>
                </div>
                <div className="divide-y divide-gray-100">
                    {admins.map((admin, index) => (
                        <div key={admin.id || index} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                                    {admin.email.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium text-gray-700">{admin.email}</span>
                                {admin.email === 'samir.bechar@claivax.com' && (
                                    <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded ml-2">Super Admin</span>
                                )}
                            </div>
                            {admin.email !== 'samir.bechar@claivax.com' && (
                                <button
                                    onClick={() => onRemoveAdmin && onRemoveAdmin(admin.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    title="Supprimer l'accès"
                                >
                                    <Trash2 size={18} />
                                </button>
                            )}
                        </div>
                    ))}
                    {admins.length === 0 && (
                        <div className="px-6 py-8 text-center text-gray-500">
                            Aucun administrateur configuré (Super Admin uniquement).
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdministrationTab;
