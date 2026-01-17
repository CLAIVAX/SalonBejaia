import React from 'react';
import { AlertCircle, FileText, Calculator, Building2, Check } from 'lucide-react';
import { generateReceipt } from '../../../utils/pdfGenerator';

const ExhibitionsProfile = ({ userData, onSignOut }) => {
    // Financial Constants
    const INSCRIPTION_FEE = 15000;
    const PRICE_NU = 7000;
    const PRICE_AMENAGE = 9500;
    const TVA_RATE = 0.19;

    const {
        raisonSociale,
        nomResponsable,
        email,
        telephone,
        standId,
        standSize,
        formula,
        nif,
        rc
    } = userData;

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

    const handleDownloadProforma = () => {
        const pdfData = { ...userData, eventType: 'exhibition' };
        generateReceipt(pdfData, userData.id);
    };

    return (
        <div className="max-w-6xl mx-auto animate-fade-in space-y-6 pb-12">

            {/* Header / Title & Actions */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
                <h2 className="text-2xl font-bold text-primary">Mon Profil</h2>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleDownloadProforma}
                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2 font-medium transition-colors"
                    >
                        <FileText size={18} />
                        Télécharger Proforma
                    </button>

                    <button
                        onClick={onSignOut}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 flex items-center gap-2 font-medium transition-colors"
                    >
                        Se déconnecter
                    </button>
                </div>
            </div>

            {/* Status Notification */}
            {userData.status === 'confirmed' ? (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded shadow-sm flex items-start gap-3">
                    <div className="bg-white rounded-full p-1">
                        <Check size={20} className="text-green-600" />
                    </div>
                    <div className="space-y-1 w-full">
                        <h3 className="text-green-800 font-bold text-lg">
                            Votre inscription est confirmée
                        </h3>
                        <p className="text-green-700">
                            Merci de votre participation. Vous pouvez désormais télécharger votre reçu.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded shadow-sm flex items-start gap-3">
                    <AlertCircle className="text-red-600 mt-1 flex-shrink-0" size={24} />
                    <div className="space-y-2 w-full">
                        <h3 className="text-red-800 font-bold text-lg">
                            Veuillez vous acquitter des frais d'inscription et confirmer votre paiement auprès de la Chambre de Commerce.
                        </h3>
                        <div className="bg-white/60 p-4 rounded border border-red-100 text-red-900 text-sm font-medium leading-relaxed">
                            <p className="mb-2">Règlement par chèque à l’ordre de la <strong>chambre de wilaya soummam Bejaia</strong> ou par Virement Bancaire.</p>
                            <ul className="list-disc list-inside space-y-1 ml-1">
                                <li><strong>Banque :</strong> BNA – Béjaïa</li>
                                <li><strong>N° De compte :</strong> 001 00356 0300 001104/81</li>
                                <li><strong>Agence :</strong> 356</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Details (Matching RecapStep Layout) */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Information Société */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
                        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2 flex items-center gap-2">
                            <Building2 size={20} className="text-primary" />
                            Information Société
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <p><span className="text-gray-500 block">Raison Sociale:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{raisonSociale}</span></p>
                            <p><span className="text-gray-500 block">Secteur d'Activité:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{userData.secteurActivite || '-'}</span></p>

                            <div className="md:col-span-2 mt-2">
                                <p><span className="text-gray-500 block">Adresse:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{userData.adresse}{userData.wilaya ? `, ${userData.wilaya}` : ''}</span></p>
                            </div>

                            <p className="mt-2"><span className="text-gray-500 block">Responsable:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{nomResponsable}</span></p>
                            <p className="mt-2"><span className="text-gray-500 block">Téléphone:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{telephone}</span></p>
                            <p><span className="text-gray-500 block">Email:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{email}</span></p>

                            <p className="mt-2"><span className="text-gray-500 block">NIF:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{nif || '-'}</span></p>
                            <p className="mt-2"><span className="text-gray-500 block">RC:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{rc || '-'}</span></p>
                            <p className="mt-2"><span className="text-gray-500 block">NIS:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{userData.nis || '-'}</span></p>
                            <p className="mt-2"><span className="text-gray-500 block">ART:</span> <span className="font-bold text-base text-gray-900" style={{ fontFamily: 'Calibri, sans-serif' }}>{userData.art || '-'}</span></p>
                        </div>
                    </div>

                    {/* Choix du Stand */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
                        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Choix du Stand</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <p><span className="text-gray-500 block">Type de Stand:</span> <span className="font-semibold">{standId ? `Stand N° ${standId}` : 'Non sélectionné'}</span></p>
                            <p><span className="text-gray-500 block">Dimensions:</span> <span className="font-semibold">{standSize ? `${standSize} m²` : 'Non sélectionné'}</span></p>
                        </div>
                    </div>

                    {/* Options & Formule */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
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
                </div>

                {/* Right Column: Financial Recap & Actions */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden sticky top-6">
                        <div className="bg-emerald-900 p-4 text-white flex items-center gap-2">
                            <Calculator size={20} />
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
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExhibitionsProfile;
