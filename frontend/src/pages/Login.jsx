import React from 'react';
import { authService } from '../services/authService';
import useAuthStore from '../store/authStore';

const Login = () => {
  const handleLogin = async () => {
    try {
      const authUrl = await authService.getLarkAuthUrl();
      window.location.href = authUrl;
    } catch (error) {
      console.error("Failed to get auth URL", error);
      alert("Failed to initialize login. Check console for details.");
    }
  };

  const handleDevLogin = async () => {
      try {
          const data = await authService.devLogin();
          useAuthStore.getState().setAuth(data.user, data.access_token);
          // Redirect to home
          window.location.href = '/'; 
      } catch (error) {
          console.error("Dev login failed", error);
          alert("Dev login failed");
      }
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Left Side - Brand/Marketing */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary-900 justify-center items-center relative overflow-hidden">
        <div className="absolute inset-0 bg-primary-600 opacity-20 pattern-dots"></div>
        <div className="z-10 text-center px-12">
           <h1 className="text-5xl font-bold text-white mb-6">LMS</h1>
           <p className="text-xl text-primary-100 max-w-md mx-auto leading-relaxed">
             Empower your learning journey with our professional course management platform.
           </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Sign in to your account</h2>
            <p className="mt-2 text-sm text-gray-600">
              Access your courses and track your progress
            </p>
          </div>

          <div className="mt-8 space-y-6">
            <button
              onClick={handleLogin}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all duration-200"
            >
              Sign in with Lark
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-50 text-gray-500">Development Access</span>
              </div>
            </div>

            <button
              onClick={handleDevLogin}
              className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all duration-200"
            >
              Dev Login (Bypass)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
