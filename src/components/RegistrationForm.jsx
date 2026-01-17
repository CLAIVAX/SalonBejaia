import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, FileText, User, Calculator } from 'lucide-react';
import { registrationSchema } from '../utils/validation'; // Validates RC, NIF...
import { wilayas } from '../data/wilayas';

const RegistrationForm = ({ onParticipantsChange, onSubmit, isSubmitting, initialData = null, onCancel, showParticipants = true }) => {
    const {
        register,
        handleSubmit,
        watch,
        setError,
        reset, // Destructure reset
        formState: { errors }
    } = useForm({
        resolver: zodResolver(registrationSchema),
        mode: 'onTouched', // Validate on blur/change after touch, prevents aggressive errors while typing
        defaultValues: initialData || {
            raisonSociale: '',
            secteurActivite: '',
            adresse: '',
            wilaya: '',
            rc: '',
            nif: '',
            nis: '',
            art: '',
            nomResponsable: '',
            telephone: '',
            email: '',
            password: '',
            participants: 1
        }
    });

    const participants = watch('participants');

    // Notify parent component about participant count for SummaryCard
    // Notify parent component about participant count for SummaryCard
    useEffect(() => {
        if (onParticipantsChange) {
            onParticipantsChange(participants || 0); // fallback to 0 if undefined
        }
    }, [participants, onParticipantsChange]);

    // Reset form values when initialData changes (e.g. from null to populated or vice versa)
    useEffect(() => {
        if (initialData) {
            reset(initialData);
        } else {
            // Reset to default empty values if initialData becomes null
            reset({
                raisonSociale: '',
                secteurActivite: '',
                adresse: '',
                wilaya: '',
                rc: '',
                nif: '',
                nis: '',
                art: '',
                nomResponsable: '',
                telephone: '',
                email: '',
                password: '',
                participants: 1
            });
        }
    }, [initialData, reset]);

    // Re-usable input style
    const inputClass = (error) => `
    mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-sm shadow-sm placeholder-gray-400
    focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:bg-gray-50 disabled:text-gray-500
    ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
  `;

    const handleFormSubmit = async (data) => {
        try {
            await onSubmit(data);
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                setError('email', {
                    type: 'manual',
                    message: "Cet email est déjà utilisé, veuillez vous connecter avec votre email et mot de passe. Vous pouvez réinitialiser votre mot de passe si vous l'avez oublié."
                });
            }
        }
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">

            {/* SECTION A: Company Info */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
                <div className="flex items-center gap-2 mb-4 text-primary">
                    <Building2 size={24} />
                    <h3 className="text-lg font-bold">Information Société</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Raison Sociale <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            placeholder="Ex: SARL PÂTES ALGÉRIE"
                            {...register('raisonSociale')}
                            className={inputClass(errors.raisonSociale)}
                        />
                        {errors.raisonSociale && <p className="mt-1 text-xs text-red-500">{errors.raisonSociale.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Secteur d'Activité <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            placeholder="Ex: Agroalimentaire"
                            {...register('secteurActivite')}
                            className={inputClass(errors.secteurActivite)}
                        />
                        {errors.secteurActivite && <p className="mt-1 text-xs text-red-500">{errors.secteurActivite.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Adresse <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            placeholder="Adresse Complète"
                            {...register('adresse')}
                            className={inputClass(errors.adresse)}
                        />
                        {errors.adresse && <p className="mt-1 text-xs text-red-500">{errors.adresse.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Wilaya <span className="text-red-500">*</span></label>
                        <select {...register('wilaya')} className={inputClass(errors.wilaya)}>
                            <option value="">Sélectionner une wilaya</option>
                            {wilayas.map((w) => (
                                <option key={w} value={w}>{w}</option>
                            ))}
                        </select>
                        {errors.wilaya && <p className="mt-1 text-xs text-red-500">{errors.wilaya.message}</p>}
                    </div>
                </div>
            </div>

            {/* SECTION B: Identifiants Fiscaux */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
                <div className="flex items-center gap-2 mb-4 text-primary">
                    <FileText size={24} />
                    <h3 className="text-lg font-bold">Identifiants Fiscaux</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">RC (Registre Commerce) <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            placeholder="16/00-1234567B16"
                            {...register('rc')}
                            className={inputClass(errors.rc)}
                        />
                        {errors.rc && <p className="mt-1 text-xs text-red-500">{errors.rc.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">NIF (15+ chiffres) <span className="text-gray-400 font-normal">(Non obligatoire)</span></label>
                        <input
                            type="text"
                            placeholder="000000000000000+"
                            {...register('nif')}
                            className={inputClass(errors.nif)}
                        />
                        {errors.nif && <p className="mt-1 text-xs text-red-500">{errors.nif.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">NIS (15+ chiffres) <span className="text-gray-400 font-normal">(Non obligatoire)</span></label>
                        <input
                            type="text"
                            placeholder="000000000000000+"
                            {...register('nis')}
                            className={inputClass(errors.nis)}
                        />
                        {errors.nis && <p className="mt-1 text-xs text-red-500">{errors.nis.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">ART (Article)</label>
                        <input
                            type="text"
                            placeholder="12345678"
                            {...register('art')}
                            className={inputClass(errors.art)}
                        />
                        {errors.art && <p className="mt-1 text-xs text-red-500">{errors.art.message}</p>}
                    </div>
                </div>
            </div>

            {/* SECTION C: Representative & Cost */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
                <div className="flex items-center gap-2 mb-4 text-primary">
                    <User size={24} />
                    <h3 className="text-lg font-bold">Représentant / Contact</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Nom & Prénom</label>
                        <input
                            type="text"
                            placeholder="Nom du responsable"
                            {...register('nomResponsable')}
                            className={inputClass(errors.nomResponsable)}
                        />
                        {errors.nomResponsable && <p className="mt-1 text-xs text-red-500">{errors.nomResponsable.message}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Téléphone</label>
                            <input
                                type="text"
                                placeholder="05/06/07..."
                                {...register('telephone')}
                                className={inputClass(errors.telephone)}
                            />
                            {errors.telephone && <p className="mt-1 text-xs text-red-500">{errors.telephone.message}</p>}
                        </div>

                        {/* Auth Fields */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Email (pour Login)</label>
                            <input
                                type="email"
                                placeholder="contact@entreprise.dz"
                                {...register('email')}
                                className={inputClass(errors.email)}
                            />
                            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Mot de passe
                                <span className="block text-xs text-gray-400 font-normal mt-0.5">
                                    (8 car. min, 1 majuscule, 1 chiffre, 1 spécial)
                                </span>
                            </label>
                            <input
                                type="password"
                                placeholder="******"
                                {...register('password')}
                                className={inputClass(errors.password)}
                            />
                            {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
                        </div>

                        {showParticipants && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Nombre de participants</label>
                                <select {...register('participants', { valueAsNumber: true })} className={inputClass(errors.participants)}>
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-4 gap-4">
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-lg shadow-sm hover:bg-gray-200 transition-colors"
                    >
                        Annuler
                    </button>
                )}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`
            px-8 py-3 bg-primary text-white font-bold rounded-lg shadow-md hover:bg-green-800 transition-colors
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary
            ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}
          `}
                >
                    {isSubmitting ? 'Traitement...' : (showParticipants ? (initialData ? 'Mettre à jour' : 'Confirmer l\'inscription') : 'Suivant')}
                </button>
            </div>

        </form>
    );
};

export default RegistrationForm;
