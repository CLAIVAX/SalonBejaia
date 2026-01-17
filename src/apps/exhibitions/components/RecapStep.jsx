import React from 'react';

const RecapStep = ({ userData, onBack, onConfirm, isSubmitting }) => {
    if (!userData) return <div>Chargement des données...</div>;

    const {
        raisonSociale,
        nomResponsable,
        email,
        telephone,
        standId,
        standSize,
        formula,
        options,
        nif,
        rc,
        nis,
        art,
        adresse,
        wilaya
    } = userData;

    // Financial Calculations
    const INSCRIPTION_FEE = 15000;
    const PRICE_NU = 7000;
    const PRICE_AMENAGE = 9500;
    const TVA_RATE = 0.19;

    const pricePerM2 = formula === 'amenage' ? PRICE_AMENAGE : PRICE_NU;
    const size = typeof standSize === 'number' ? standSize : 0;
    const standCost = size * pricePerM2;
    const totalHT = INSCRIPTION_FEE + standCost;
    const tva = totalHT * TVA_RATE;
    const totalTTC = totalHT + tva;

    const formatPrice = (price) => {
        return new Intl.NumberFormat('fr-DZ', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(price) + ' DA';
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 animate-fade-in max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <span className="bg-primary text-white w-8 h-8 rounded-full flex items-center justify-center text-sm">4</span>
                Récapitulatif
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Details */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Information Société */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Information Société</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <p><span className="text-gray-500 block">Raison Sociale:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{raisonSociale}</span></p>
                            <p><span className="text-gray-500 block">Responsable:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{nomResponsable}</span></p>
                            <p><span className="text-gray-500 block">Email:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{email}</span></p>
                            <p><span className="text-gray-500 block">Téléphone:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{telephone}</span></p>
                            <p><span className="text-gray-500 block">NIF:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{nif || '-'}</span></p>
                            <p><span className="text-gray-500 block">RC:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{rc || '-'}</span></p>
                            <p><span className="text-gray-500 block">NIS:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{nis || '-'}</span></p>
                            <p><span className="text-gray-500 block">ART:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{art || '-'}</span></p>
                            <div className="md:col-span-2">
                                <p><span className="text-gray-500 block">Adresse:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{adresse}{wilaya ? `, ${wilaya}` : ''}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Choix du Stand */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Choix du Stand</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <p><span className="text-gray-500 block">Type de Stand:</span> <span className="font-semibold">{standId ? `Stand N° ${standId}` : 'Non sélectionné'}</span></p>
                            <p><span className="text-gray-500 block">Dimensions:</span> <span className="font-semibold">{standSize ? `${standSize} m²` : 'Non sélectionné'}</span></p>
                        </div>
                    </div>

                    {/* Options / Formule */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Options & Formule</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <p>
                                <span className="text-gray-500 block">Formule choisie:</span>
                                <span className="font-semibold">
                                    {formula === 'amenage' ? 'Stand Aménagé' : formula === 'nu' ? 'Stand Nu' : 'Aucune'}
                                </span>
                            </p>

                        </div>
                    </div>

                    {/* Navigation Buttons (Desktop Layout) */}
                    <div className="flex justify-between pt-4 border-t border-gray-100">
                        <button
                            onClick={onBack}
                            disabled={isSubmitting}
                            className="px-6 py-2 text-gray-600 font-medium hover:text-gray-800 transition-colors disabled:opacity-50"
                        >
                            ← Retour
                        </button>
                    </div>
                </div>

                {/* Right Column: Financial Recap */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden sticky top-6">
                        <div className="bg-emerald-900 p-4 text-white flex items-center gap-2">
                            {/* Calculator Icon */}
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-calculator"><rect width="16" height="20" x="4" y="2" rx="2" /><line x1="8" x2="16" y1="6" y2="6" /><line x1="16" x2="16" y1="14" y2="18" /><path d="M16 10h.01" /><path d="M12 10h.01" /><path d="M8 10h.01" /><path d="M12 14h.01" /><path d="M8 14h.01" /><path d="M12 18h.01" /><path d="M8 18h.01" /></svg>
                            <h3 className="font-bold">Récapitulatif</h3>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600 w-1/2">Frais d'inscription</span>
                                <span className="font-medium text-gray-900 text-right w-1/2 whitespace-nowrap">{formatPrice(INSCRIPTION_FEE)}</span>
                            </div>

                            <div className="flex justify-between text-sm pb-4 border-b border-gray-100">
                                <span className="text-gray-600 w-1/2">
                                    {formula === 'amenage' ? 'Stand Aménagé' : 'Stand Nu'} ({size}m²)
                                </span>
                                <span className="font-medium text-gray-900 text-right w-1/2 whitespace-nowrap">{formatPrice(standCost)}</span>
                            </div>

                            <div className="flex justify-between text-sm text-gray-500 pt-2">
                                <span>Total HT</span>
                                <span className="whitespace-nowrap">{formatPrice(totalHT)}</span>
                            </div>

                            <div className="flex justify-between text-sm text-gray-500">
                                <span>TVA (19%)</span>
                                <span className="whitespace-nowrap">{formatPrice(tva)}</span>
                            </div>

                            <div className="pt-4 mt-2 border-t border-gray-100 flex justify-between items-center">
                                <span className="font-bold text-gray-900">Total TTC</span>
                                <div className="text-right">
                                    <span className="font-bold text-emerald-600 text-lg block whitespace-nowrap">{formatPrice(totalTTC)}</span>
                                </div>
                            </div>

                            <button
                                onClick={onConfirm}
                                disabled={isSubmitting}
                                className="w-full mt-6 bg-emerald-600 text-white rounded-lg py-3 px-4 font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? 'Finalisation...' : 'Confirmer l\'inscription'}
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-right"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RecapStep;


