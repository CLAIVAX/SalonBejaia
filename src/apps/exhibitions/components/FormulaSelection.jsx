import React, { useState, useEffect } from 'react';
import { Check, ArrowRight, ArrowLeft, Calculator, Store, LayoutGrid } from 'lucide-react';

const FormulaSelection = ({ userData, onNext, onBack, isSubmitting }) => {
    // Default to 'nu' (Standard) if not set, or restore from userData if revisiting
    const [selectedFormula, setSelectedFormula] = useState(userData?.formula || 'nu');

    // Constants
    const INSCRIPTION_FEE = 15000;
    const PRICE_NU = 7000;
    const PRICE_AMENAGE = 9500;
    const TVA_RATE = 0.19;

    // Get stand size from userData (default to 9 if missing for safety)
    const standSize = typeof userData?.standSize === 'number' ? userData.standSize : 9;

    // Calculations
    const getPricePerM2 = () => selectedFormula === 'amenage' ? PRICE_AMENAGE : PRICE_NU;
    const getStandCost = () => standSize * getPricePerM2();
    const getTotalHT = () => INSCRIPTION_FEE + getStandCost();
    const getTVA = () => getTotalHT() * TVA_RATE;
    const getTotalTTC = () => getTotalHT() + getTVA();

    // Formatting helper
    const formatPrice = (price) => {
        return new Intl.NumberFormat('fr-DZ', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(price) + ' DA';
    };

    const handleContinue = () => {
        onNext({
            formula: selectedFormula, // 'nu' or 'amenage'
            formulaPrice: getPricePerM2(),
            totalHT: getTotalHT(),
            totalTTC: getTotalTTC()
        });
    };

    return (
        <div className="animate-fade-in max-w-6xl mx-auto">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800">Configurez votre Stand</h2>
                <p className="text-gray-600 mt-2">
                    Personnalisez votre espace d'exposition pour le Salon Régional. Sélectionnez le type de stand et la surface souhaitée.
                </p>
                <div className="mt-2 inline-flex items-center px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium border border-blue-100">
                    Surface sélectionnée : {standSize} m²
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Selection Area */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">

                        {/* Option 1: Stand Nu */}
                        <div
                            onClick={() => setSelectedFormula('nu')}
                            className={`relative cursor-pointer rounded-xl border-2 p-6 transition-all duration-200 hover:shadow-md ${selectedFormula === 'nu'
                                ? 'border-emerald-500 bg-emerald-50/10 ring-1 ring-emerald-500'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                                }`}
                        >
                            {selectedFormula === 'nu' && (
                                <div className="absolute top-4 right-4 text-emerald-500">
                                    <Check size={24} />
                                </div>
                            )}
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${selectedFormula === 'nu' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                                }`}>
                                <LayoutGrid size={24} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Stand Nu</h3>
                            <p className="text-sm text-gray-500 mb-4">Sol tracé uniquement</p>
                            <div className="text-2xl font-bold text-emerald-600">
                                7,000 <span className="text-sm font-normal text-gray-500">DA/m²</span>
                            </div>
                        </div>

                        {/* Option 2: Stand Aménagé */}
                        <div
                            onClick={() => setSelectedFormula('amenage')}
                            className={`relative cursor-pointer rounded-xl border-2 p-6 transition-all duration-200 hover:shadow-md ${selectedFormula === 'amenage'
                                ? 'border-emerald-500 bg-emerald-50/10 ring-1 ring-emerald-500'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                                }`}
                        >
                            {selectedFormula === 'amenage' && (
                                <div className="absolute top-4 right-4 text-emerald-500">
                                    <Check size={24} />
                                </div>
                            )}
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${selectedFormula === 'amenage' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                                }`}>
                                <Store size={24} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Stand Aménagé</h3>
                            <p className="text-sm text-gray-500 mb-4">Stand clé en main équipé</p>
                            <div className="text-2xl font-bold text-emerald-600">
                                9,500 <span className="text-sm font-normal text-gray-500">DA/m²</span>
                            </div>

                            <div className="mt-6 pt-6 border-t border-gray-100">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">INCLUS :</p>
                                <ul className="text-sm text-gray-600 space-y-2">
                                    <li className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></div>
                                        Moquette et Cloisons (Panneaux)
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></div>
                                        Fronton avec nom de l'entreprise
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></div>
                                        Eclairage (Spots)
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></div>
                                        1 Table + 3 Chaises
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></div>
                                        1 Prise électrique 220V
                                    </li>
                                </ul>
                            </div>
                        </div>

                    </div>

                    <button
                        onClick={onBack}
                        className="mt-6 flex items-center text-gray-600 hover:text-gray-900 transition-colors font-medium px-4 py-2 hover:bg-gray-100 rounded-lg"
                    >
                        <ArrowLeft size={18} className="mr-2" />
                        Retour au choix du stand
                    </button>
                </div>

                {/* Recap Sidebar */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden sticky top-6">
                        <div className="bg-emerald-900 p-4 text-white flex items-center gap-2">
                            <Calculator size={20} />
                            <h3 className="font-bold">Récapitulatif</h3>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600">Frais d'inscription</span>
                                <span className="font-medium text-gray-900 whitespace-nowrap">{formatPrice(INSCRIPTION_FEE)}</span>
                            </div>

                            <div className="flex justify-between text-sm pb-4 border-b border-gray-100">
                                <span className="text-gray-600">
                                    {selectedFormula === 'amenage' ? 'Stand Aménagé' : 'Stand Nu'} ({standSize}m²)
                                </span>
                                <span className="font-medium text-gray-900 whitespace-nowrap">{formatPrice(getStandCost())}</span>
                            </div>

                            <div className="flex justify-between text-sm text-gray-500 pt-2">
                                <span>Total HT</span>
                                <span className="whitespace-nowrap">{formatPrice(getTotalHT())}</span>
                            </div>

                            <div className="flex justify-between text-sm text-gray-500">
                                <span>TVA ({TVA_RATE * 100}%)</span>
                                <span className="whitespace-nowrap">{formatPrice(getTVA())}</span>
                            </div>

                            <div className="pt-4 mt-2 border-t border-gray-100 flex justify-between items-center">
                                <span className="font-bold text-gray-900">Total TTC</span>
                                <span className="font-bold text-emerald-600 text-base whitespace-nowrap">{formatPrice(getTotalTTC())}</span>
                            </div>

                            <button
                                onClick={handleContinue}
                                disabled={isSubmitting}
                                className="w-full mt-6 bg-emerald-600 text-white rounded-lg py-3 px-4 font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? 'Traitement...' : 'Suivant'}
                                {!isSubmitting && <ArrowRight size={18} />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FormulaSelection;
