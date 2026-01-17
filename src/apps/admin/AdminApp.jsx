import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from 'react-router-dom';
import { auth, checkIsAdmin } from '../../config/firebase';
import AdminDashboard from '../../components/admin/AdminDashboard';
import AdminLogin from './AdminLogin';

const AdminApp = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    const handleLogout = async () => {
        await signOut(auth);
        navigate('/');
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                try {
                    const adminStatus = await checkIsAdmin(currentUser.email);
                    setIsAdmin(adminStatus);
                } catch (error) {
                    console.error("Error verifying admin status:", error);
                    setIsAdmin(false);
                }
            } else {
                setIsAdmin(false);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user) {
        return <AdminLogin />;
    }

    if (!isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 flex-col gap-4">
                <div className="text-center p-8 bg-white rounded-lg shadow-md">
                    <h1 className="text-2xl font-bold text-red-600 mb-2">Accès Refusé</h1>
                    <p className="text-gray-600 mb-4">Vous n'avez pas les droits d'administration.</p>
                    <button
                        onClick={handleLogout}
                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-gray-800"
                    >
                        Se déconnecter
                    </button>
                </div>
            </div>
        );
    }

    return <AdminDashboard currentUser={user} onLogout={handleLogout} />;
};

export default AdminApp;
