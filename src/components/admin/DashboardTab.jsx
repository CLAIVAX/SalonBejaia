import React from 'react';
import { Users, CheckCircle, DollarSign, TrendingUp } from 'lucide-react';
import { UNIT_PRICE, TVA_RATE } from '../../utils/constants';

const DinarSymbol = () => <span className="font-bold text-xl">DA</span>;

const DashboardTab = ({ registrations }) => {
    const totalRegistrations = registrations.length;

    // Assuming we'll have a 'status' field later, for now we can simulate or just count all
    const confirmedRegistrations = registrations.filter(r => r.status === 'confirmed').length;

    // Helper to calculate amount per registration
    const getAmount = (reg) => {
        if (reg.eventType === 'exhibitions' && reg.totalTTC) {
            return parseFloat(reg.totalTTC) || 0;
        }
        return (parseInt(reg.participants) || 1) * UNIT_PRICE * (1 + TVA_RATE);
    };

    // Calculate total revenue TTC
    const totalRevenue = registrations.reduce((acc, curr) => {
        return acc + getAmount(curr);
    }, 0);

    // Calculate CONFIRMED revenue
    const confirmedRevenue = registrations
        .filter(r => r.status === 'confirmed')
        .reduce((acc, curr) => {
            return acc + getAmount(curr);
        }, 0);

    const stats = [
        {
            title: "Total Inscriptions",
            value: totalRegistrations,
            icon: Users,
            color: "text-blue-600",
            bg: "bg-blue-100"
        },
        {
            title: "Montant Estimé (TTC)",
            value: `${totalRevenue.toLocaleString('fr-DZ')} DA`,
            icon: DinarSymbol,
            color: "text-amber-600",
            bg: "bg-amber-100"
        },
        {
            title: "Inscriptions Confirmées",
            value: confirmedRegistrations,
            icon: CheckCircle,
            color: "text-green-600",
            bg: "bg-green-100"
        },
        {
            title: "Montant Confirmé (TTC)",
            value: `${confirmedRevenue.toLocaleString('fr-DZ')} DA`,
            icon: DinarSymbol,
            color: "text-emerald-600",
            bg: "bg-emerald-100"
        }
    ];

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Vue d'ensemble</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                    <div key={index} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 mb-1">{stat.title}</p>
                            <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
                        </div>
                        <div className={`p-4 rounded-full ${stat.bg} ${stat.color}`}>
                            <stat.icon size={24} />
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-8">
                <div className="flex items-center gap-2 mb-4">
                    <TrendingUp size={20} className="text-primary" />
                    <h3 className="text-lg font-bold text-gray-800">Activité Récente</h3>
                </div>
                <div className="space-y-4">
                    {(() => {
                        const now = new Date();
                        const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));

                        const recentRegistrations = registrations
                            .filter(r => {
                                if (!r.createdAt) return false;
                                // Handle Firestore Timestamp (seconds) or Date object
                                const date = r.createdAt.toDate ? r.createdAt.toDate() : new Date(r.createdAt);
                                return date > twentyFourHoursAgo;
                            })
                            // Sort locally just in case, though prop is sorted
                            .sort((a, b) => {
                                const dateA = a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
                                const dateB = b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
                                return dateB - dateA;
                            })
                            .slice(0, 5);

                        if (recentRegistrations.length === 0) {
                            return (
                                <div className="text-gray-500 text-sm italic">
                                    Aucune inscription ces dernières 24 heures.
                                </div>
                            );
                        }

                        return recentRegistrations.map((reg) => {
                            const date = reg.createdAt?.toDate ? reg.createdAt.toDate() : new Date(reg.createdAt);
                            const timeString = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

                            return (
                                <div key={reg.id} className="flex items-center justify-between border-b border-gray-50 last:border-0 pb-3 last:pb-0">
                                    <div>
                                        <p className="font-bold text-gray-800">{reg.raisonSociale || 'Société Inconnue'}</p>
                                        <p className="text-xs text-gray-500">{reg.nomResponsable} • {reg.email}</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs font-semibold bg-green-50 text-green-700 px-2 py-1 rounded-full inline-block">
                                            {reg.participants} part.
                                        </div>
                                        <p className="text-[10px] text-gray-400 mt-1">{timeString}</p>
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>
            </div>
        </div>
    );
};

export default DashboardTab;
