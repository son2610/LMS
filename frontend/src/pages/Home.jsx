import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { userService } from '../services/userService';

const Home = () => {
  const { user, logout, updateUser } = useAuthStore();

  useEffect(() => {
    const syncProfile = async () => {
        try {
            const profile = await userService.getMyProfile();
            // Merge existing user info with freshness from profile
            // Profile API returns is_active, role, etc.
            updateUser({
                ...user,
                role: profile.role,
                is_active: profile.is_active,
                name: profile.full_name,
                avatar: profile.avatar_url
            });
        } catch (error) {
            console.error("Failed to sync profile status", error);
        }
    };
    syncProfile();
  }, [updateUser]); // Depend on updateUser to avoid warning, though stable

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-10">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-600 mt-1">Welcome back, <span className="font-semibold text-primary-600">{user?.name}</span>!</p>
            </div>
            <div className="flex items-center gap-4">
                <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-100" />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold">
                            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                    )}
                    <span className="text-sm text-gray-600 hidden md:block">Profile</span>
                </Link>
                <button 
                    onClick={logout}
                    className="text-sm text-gray-500 hover:text-red-500 transition-colors"
                >
                    Sign out
                </button>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="card p-6 border-l-4 border-l-primary-500">
                <div className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Your Role</div>
                <div className="text-2xl font-bold text-gray-900 capitalize">{user?.role}</div>
            </div>
             <div className="card p-6 border-l-4 border-l-cta-500">
                <div className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">User ID</div>
                <div className="text-2xl font-bold text-gray-900 font-mono">{user?.id}</div>
            </div>
             <div className="card p-6 border-l-4 border-l-indigo-400">
                <div className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Status</div>
                <div className={`text-2xl font-bold flex items-center gap-2 ${user?.is_active ? 'text-green-600' : 'text-red-600'}`}>
                    <span className={`w-3 h-3 rounded-full inline-block ${user?.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span>
                    {user?.is_active ? 'Active' : 'Inactive'}
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="card p-8 flex flex-col items-start hover:shadow-lg transition-shadow">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Continue Learning</h3>
                <p className="text-gray-500 mb-6">Browse our catalog of courses and pick up where you left off.</p>
                <Link to="/courses" className="btn btn-primary w-full md:w-auto text-center">
                    Browse Courses
                </Link>
            </div>
            
            <div className="card p-8 flex flex-col items-start hover:shadow-lg transition-shadow">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Leaderboard</h3>
                <p className="text-gray-500 mb-6">See how you stack up against other learners.</p>
                <Link to="/leaderboard" className="btn btn-secondary w-full md:w-auto text-center">
                    View Rankings
                </Link>
            </div>
        </div>
        
        {['admin', 'subadmin'].includes(user?.role) && (
             <div className="mt-8">
                <Link to="/admin" className="block w-full bg-gray-900 text-gray-300 p-4 rounded-lg text-center hover:bg-black hover:text-white transition-colors">
                    Access Admin Panel &rarr;
                </Link>
             </div>
        )}
      </div>
    </div>
  );
};

export default Home;
