import React, { useEffect, useState } from 'react';
import { User, Mail, Calendar, Settings, Shield } from 'lucide-react';
import AlertModal from './AlertModal';

const Profile = ({ username }) => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await fetch(`http://localhost:5001/api/user/${username}`);
                const result = await response.json();

                if (result.success) {
                    setUserData(result.user);
                } else {
                    setError(result.message);
                }
            } catch (err) {
                setError("Failed to load profile data.");
            } finally {
                setLoading(false);
            }
        };

        if (username) {
            fetchUser();
        }
    }, [username]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error || !userData) {
        return (
            <div className="min-h-screen bg-[#0f172a] flex items-center justify-center text-red-400">
                <AlertModal message={error || "Profile not found"} type="error" onClose={() => { }} />
            </div>
        );
    }

    const joinDate = userData.created_at
        ? new Date(userData.created_at).toLocaleDateString()
        : "Unknown";

    return (
        <div className="min-h-screen bg-[#0f172a] py-12 px-4 text-white">
            <div className="max-w-4xl mx-auto">
                <div className="bg-gray-800 rounded-3xl shadow-2xl border border-gray-700 overflow-hidden">
                    {/* Header */}
                    <div className="bg-gray-900 px-8 py-6 border-b border-gray-700">
                        <div className="flex items-center space-x-6">
                            <div className="w-20 h-20 bg-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-purple-900/50">
                                <User className="w-10 h-10 text-white" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold text-white capitalize">{userData.username}</h1>
                                <p className="text-purple-400 font-medium tracking-wide">QAi Trader</p>
                            </div>
                        </div>
                    </div>

                    {/* Profile Content */}
                    <div className="p-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                            {/* Left Column */}
                            <div className="space-y-6">
                                <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 shadow-inner">
                                    <div className="flex items-center space-x-3 mb-4">
                                        <Mail className="w-6 h-6 text-purple-400" />
                                        <h2 className="text-xl font-bold text-white">Contact Info</h2>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-gray-400">
                                            <span className="font-semibold text-gray-300">Email:</span> {userData.email}
                                        </p>
                                        <p className="text-gray-400">
                                            <span className="font-semibold text-gray-300">Username:</span> {userData.username}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 shadow-inner">
                                    <div className="flex items-center space-x-3 mb-4">
                                        <Calendar className="w-6 h-6 text-purple-400" />
                                        <h2 className="text-xl font-bold text-white">Account Details</h2>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-gray-400">
                                            <span className="font-semibold text-gray-300">Member since:</span> {joinDate}
                                        </p>
                                        <p className="text-gray-400">
                                            <span className="font-semibold text-gray-300">Status:</span> <span className="text-green-400">Active</span>
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-6">
                                <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 shadow-inner">
                                    <div className="flex items-center space-x-3 mb-4">
                                        <Settings className="w-6 h-6 text-purple-400" />
                                        <h2 className="text-xl font-bold text-white">Settings</h2>
                                    </div>
                                    <div className="space-y-3">
                                        <button className="w-full text-left px-4 py-3 bg-gray-800 border border-gray-700 hover:border-purple-500 hover:bg-gray-700 rounded-lg transition-all text-gray-300 font-medium">
                                            Change Password
                                        </button>
                                        <button className="w-full text-left px-4 py-3 bg-gray-800 border border-gray-700 hover:border-purple-500 hover:bg-gray-700 rounded-lg transition-all text-gray-300 font-medium">
                                            Email Notifications
                                        </button>
                                        <button className="w-full text-left px-4 py-3 bg-gray-800 border border-gray-700 hover:border-purple-500 hover:bg-gray-700 rounded-lg transition-all text-gray-300 font-medium">
                                            Trading Preferences
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 shadow-inner">
                                    <div className="flex items-center space-x-3 mb-4">
                                        <Shield className="w-6 h-6 text-purple-400" />
                                        <h2 className="text-xl font-bold text-white">Security</h2>
                                    </div>
                                    <div className="space-y-3">
                                        <button className="w-full text-left px-4 py-3 bg-gray-800 border border-gray-700 hover:border-purple-500 hover:bg-gray-700 rounded-lg transition-all text-gray-300 font-medium">
                                            Two-Factor Authentication
                                        </button>
                                        <button className="w-full text-left px-4 py-3 bg-gray-800 border border-gray-700 hover:border-purple-500 hover:bg-gray-700 rounded-lg transition-all text-gray-300 font-medium">
                                            Login History
                                        </button>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
