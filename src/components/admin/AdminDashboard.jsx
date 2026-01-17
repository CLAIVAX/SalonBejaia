import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Settings, LogOut } from 'lucide-react';
import DashboardTab from './DashboardTab';
import InscriptionsTab from './InscriptionsTab';
import AdministrationTab from './AdministrationTab';
import { getAllRegistrations, addAdminUser, getAdmins, updateRegistration } from '../../config/firebase';

const AdminDashboard = ({ currentUser, onLogout }) => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [registrations, setRegistrations] = useState([]);
    const [admins, setAdmins] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Initial Data Fetch
    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                // Fetch registrations
                const regData = await getAllRegistrations();
                setRegistrations(regData);

                // Fetch admins
                const adminData = await getAdmins();
                setAdmins(adminData);
            } catch (error) {
                console.error("Error fetching admin data:", error);
                alert("Erreur lors du chargement des données.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleAddAdmin = async (email) => {
        try {
            await addAdminUser(email);
            // Refresh admins list
            const adminData = await getAdmins();
            setAdmins(adminData);
        } catch (error) {
            console.error("Error adding admin:", error);
            throw error; // Re-throw to let child component handle UI
        }
    };

    const handleStatusUpdate = async (id, status) => {
        try {
            await updateRegistration(id, { status });
            // Optimistic update
            setRegistrations(prev => prev.map(r => r.id === id ? { ...r, status } : r));
        } catch (error) {
            console.error("Error updating status:", error);
            alert("Erreur lors de la mise à jour du statut.");
        }
    };

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            );
        }

        switch (activeTab) {
            case 'dashboard':
                return <DashboardTab registrations={registrations} />;
            case 'inscriptions':
                return <InscriptionsTab registrations={registrations} onStatusUpdate={handleStatusUpdate} />;
            case 'admin':
                return <AdministrationTab admins={admins} onAddAdmin={handleAddAdmin} />;
            default:
                return <DashboardTab registrations={registrations} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Admin Header */}
            <header className="bg-white shadow-sm z-10 sticky top-0">
                <div className="container mx-auto px-4 h-24 relative flex items-center justify-between">
                    {/* Logo Section - Absolute Left on Desktop */}
                    <div className="flex items-center justify-center gap-3 text-left md:absolute md:left-4 md:top-1/2 md:-translate-y-1/2">
                        <img
                            src="/Logo.png"
                            alt="CCISB"
                            className="h-16 w-auto object-contain"
                        />
                        <div className="flex flex-col leading-none">
                            <span className="text-xl font-bold text-[#006837] tracking-tighter">CCI SOUMMAM</span>
                            <span className="text-xl font-bold text-[#006837] tracking-tighter">BÉJAÏA</span>
                        </div>
                    </div>

                    {/* Centered Title - Absolute Center on Desktop */}
                    <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                        <h1 className="text-3xl font-extrabold text-[#006837] tracking-wide uppercase">
                            Administration
                        </h1>
                    </div>

                    {/* Right Section - Absolute Right on Desktop */}
                    <div className="flex items-center gap-4 md:absolute md:right-4 md:top-1/2 md:-translate-y-1/2">
                        <span className="text-sm text-gray-500 hidden md:block">
                            {currentUser.email}
                        </span>
                        <button
                            onClick={onLogout}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <LogOut size={16} />
                            Déconnexion
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Layout */}
            <div className="flex-1 container mx-auto px-4 py-8 flex flex-col md:flex-row gap-8">
                {/* Sidebar / Tabs */}
                <aside className="w-full md:w-64 flex-shrink-0">
                    <nav className="space-y-2 sticky top-24">
                        <button
                            onClick={() => setActiveTab('dashboard')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-primary text-white shadow-md' : 'text-gray-600 hover:bg-white hover:shadow-sm'
                                }`}
                        >
                            <LayoutDashboard size={20} />
                            Dashboard
                        </button>
                        <button
                            onClick={() => setActiveTab('inscriptions')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${activeTab === 'inscriptions' ? 'bg-primary text-white shadow-md' : 'text-gray-600 hover:bg-white hover:shadow-sm'
                                }`}
                        >
                            <Users size={20} />
                            Inscriptions
                        </button>
                        <button
                            onClick={() => setActiveTab('admin')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${activeTab === 'admin' ? 'bg-primary text-white shadow-md' : 'text-gray-600 hover:bg-white hover:shadow-sm'
                                }`}
                        >
                            <Settings size={20} />
                            Administration
                        </button>
                    </nav>
                </aside>

                {/* Content Area */}
                <main className="flex-1">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};

export default AdminDashboard;
