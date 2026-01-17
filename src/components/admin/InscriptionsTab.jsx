import React, { useState } from 'react';
import { Search, Download, FileText, Check, X, Filter } from 'lucide-react';
import { UNIT_PRICE, TVA_RATE } from '../../utils/constants';

import * as XLSX from 'xlsx';

const InscriptionsTab = ({ registrations, onStatusUpdate }) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [filterType, setFilterType] = useState("all"); // 'all', 'training', 'exhibitions'

    // Filter logic
    const filteredRegistrations = registrations.filter(reg => {
        const matchesSearch =
            reg.raisonSociale?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            reg.nomResponsable?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            reg.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'all' || (reg.status || 'pending') === filterStatus;

        const regType = reg.eventType || 'training';
        const matchesType = filterType === 'all' || regType === filterType;

        return matchesSearch && matchesStatus && matchesType;
    });

    const getStatusBadge = (status) => {
        switch (status) {
            case 'confirmed':
                return <span className="px-2 py-1 text-xs font-semibold bg-green-100 text-green-800 rounded-full">Confirmé</span>;
            default:
                return <span className="px-2 py-1 text-xs font-semibold bg-yellow-100 text-yellow-800 rounded-full">En attente</span>;
        }
    };

    const getTypeBadge = (type) => {
        if (type === 'exhibitions') {
            return <span className="px-2 py-1 text-xs font-semibold bg-purple-100 text-purple-800 rounded-full">Exposition</span>;
        }
        return <span className="px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-800 rounded-full">Formation</span>;
    };

    // calculate amount
    const getAmount = (reg) => {
        if (reg.eventType === 'exhibitions' && reg.totalTTC) {
            return reg.totalTTC;
        }
        return (reg.participants || 1) * UNIT_PRICE * (1 + TVA_RATE);
    };

    // Export to Excel (Full Data)
    const handleExportExcel = () => {
        if (!filteredRegistrations.length) return;

        // Map data to English/French headers
        const dataToExport = filteredRegistrations.map(reg => ({
            "ID": reg.id,
            "Type": reg.eventType === 'exhibitions' ? 'Exposition' : 'Formation',
            "Raison Sociale": reg.raisonSociale,
            "Secteur d'Activité": reg.secteurActivite,
            "Adresse": reg.adresse,
            "Wilaya": reg.wilaya,
            "RC": reg.rc,
            "NIF": reg.nif,
            "NIS": reg.nis || '',
            "ART": reg.art || '',
            "Nom Responsable": reg.nomResponsable,
            "Téléphone": reg.telephone,
            "Email": reg.email,
            "Détails": reg.eventType === 'exhibitions' ? `Stand ${reg.standId} (${reg.standSize}m²)` : `${reg.participants} participants`,
            "Montant (DA)": getAmount(reg),
            "Statut": reg.status === 'confirmed' ? 'Confirmé' : (reg.status === 'rejected' ? 'Rejeté' : 'En attente'),
            "Date Inscription": reg.createdAt?.seconds ? new Date(reg.createdAt.seconds * 1000).toLocaleDateString('fr-FR') : ''
        }));

        // Create Worksheet
        const ws = XLSX.utils.json_to_sheet(dataToExport);

        // Adjust column widths (optional but nice)
        const wscols = [
            { wch: 20 }, // ID
            { wch: 15 }, // Type
            { wch: 30 }, // Raison Sociale
            { wch: 20 }, // Secteur
            { wch: 30 }, // Adresse
            { wch: 15 }, // Wilaya
            { wch: 15 }, // RC
            { wch: 15 }, // NIF
            { wch: 15 }, // NIS
            { wch: 10 }, // ART
            { wch: 20 }, // Responsable
            { wch: 15 }, // Tel
            { wch: 25 }, // Email
            { wch: 20 }, // Détails
            { wch: 15 }, // Montant
            { wch: 10 }, // Statut
            { wch: 15 }  // Date
        ];
        ws['!cols'] = wscols;

        // Create Workbook
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Inscriptions");

        // Save File
        XLSX.writeFile(wb, `CCISB_Inscriptions_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Inscriptions en cours</h2>

                <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
                    {/* Filters */}
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white"
                    >
                        <option value="all">Tous les types</option>
                        <option value="training">Formation</option>
                        <option value="exhibitions">Expositions</option>
                    </select>

                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white"
                    >
                        <option value="all">Tous les statuts</option>
                        <option value="pending">En attente</option>
                        <option value="confirmed">Confirmé</option>
                    </select>

                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={handleExportExcel}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        title="Exporter en Excel"
                    >
                        <FileText size={18} />
                        <span className="hidden md:inline">XLS</span>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Société</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Responsable</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Détails</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Formule</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">État</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredRegistrations.length > 0 ? (
                                filteredRegistrations.map((reg) => (
                                    <tr key={reg.id} className="hover:bg-gray-50 transition-colors">

                                        {/* Société */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="font-medium text-gray-900">{reg.raisonSociale}</div>
                                            <div className="text-xs text-gray-500">{reg.wilaya}</div>
                                        </td>

                                        {/* Responsable */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900">{reg.nomResponsable}</div>
                                        </td>

                                        {/* Contact */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{reg.telephone}</div>
                                            <div className="text-xs text-gray-500">{reg.email}</div>
                                        </td>

                                        {/* Détails */}
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            {reg.eventType === 'exhibitions' ? (
                                                <div className="text-sm font-medium text-gray-900">
                                                    Stand {reg.standId} <span className="text-xs text-gray-500">({reg.standSize}m²)</span>
                                                </div>
                                            ) : (
                                                <span className="text-sm font-medium text-gray-900">
                                                    {reg.participants || 1} partic.
                                                </span>
                                            )}
                                        </td>

                                        {/* Formule (New Column) */}
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            {reg.eventType === 'exhibitions' && (
                                                <div className="text-sm font-medium text-gray-900">
                                                    {reg.formula === 'amenage' ? 'Stand Aménagé' : 'Stand Nu'}
                                                </div>
                                            )}
                                            {reg.eventType !== 'exhibitions' && (
                                                <span className="text-xs text-gray-400">-</span>
                                            )}
                                        </td>

                                        {/* Montant */}
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-900">
                                            {getAmount(reg).toLocaleString('fr-DZ')} DA
                                        </td>

                                        {/* État */}
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            {getStatusBadge(reg.status || 'pending')}
                                        </td>

                                        {/* Actions */}
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                {/* If not confirmed, show Confirm button */}
                                                {(reg.status !== 'confirmed') && (
                                                    <button
                                                        onClick={() => onStatusUpdate && onStatusUpdate(reg.id, 'confirmed')}
                                                        className="p-1 hover:bg-green-100 text-green-600 rounded"
                                                        title="Valider"
                                                    >
                                                        <Check size={18} />
                                                    </button>
                                                )}

                                                {/* If confirmed, show Cancel/Unconfirm button (sets back to pending) */}
                                                {(reg.status === 'confirmed') && (
                                                    <button
                                                        onClick={() => onStatusUpdate && onStatusUpdate(reg.id, 'pending')}
                                                        className="p-1 hover:bg-red-100 text-red-600 rounded"
                                                        title="Annuler la confirmation"
                                                    >
                                                        <X size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8" className="px-6 py-10 text-center text-gray-500">
                                        Aucune inscription trouvée
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default InscriptionsTab;
