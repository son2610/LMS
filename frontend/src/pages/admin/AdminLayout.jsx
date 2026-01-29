import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const AdminLayout = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  if (!user || user.role !== 'admin' && user.role !== 'subadmin') {
      return <div className="p-8 text-red-500">Access Denied. Admins only.</div>;
  }

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-primary-900 text-white flex-shrink-0">
        <div className="p-6 border-b border-primary-800">
          <h1 className="text-xl font-bold tracking-wider">LMS Admin</h1>
          <p className="text-sm text-primary-200 mt-1">Welcome, {user.name}</p>
        </div>
        <nav className="mt-6">
          <Link 
            to="/admin" 
            className={`block px-6 py-3 hover:bg-primary-800 transition-colors ${location.pathname === '/admin' ? 'bg-primary-800 border-r-4 border-cta-500' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/admin/courses" 
            className={`block px-6 py-3 hover:bg-primary-800 transition-colors ${isActive('/admin/courses') ? 'bg-primary-800 border-r-4 border-cta-500' : ''}`}
          >
            Courses
          </Link>
           <Link 
            to="/admin/users" 
            className={`block px-6 py-3 hover:bg-primary-800 transition-colors ${isActive('/admin/users') ? 'bg-primary-800 border-r-4 border-cta-500' : ''}`}
          >
            Users
          </Link>
        </nav>
        <div className="absolute bottom-0 w-64 p-6 border-t border-primary-800">
             <Link to="/" className="block text-sm text-slate-400 hover:text-white mb-4">&larr; Back to App</Link>
             <button onClick={logout} className="text-sm text-red-400 hover:text-red-300">Logout</button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
            <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
