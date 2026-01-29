import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import useAuthStore from '../store/authStore';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    const token = searchParams.get('token');
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
        console.error("Auth error:", error);
        alert(`Login failed: ${error}`);
        navigate('/login');
        return;
    }

    if (token) {
        // Direct token from backend redirect
        // Store token temporarily to make API call
        localStorage.setItem('token', token);
        
        // Fetch full user profile
        userService.getMyProfile()
          .then((profile) => {
            const user = { 
              id: profile.id,
              name: profile.full_name || 'User', 
              role: profile.role,
              avatar: profile.avatar_url,
              email: profile.email
            };
            setAuth(user, token);
            navigate('/');
          })
          .catch((err) => {
            console.error("Failed to fetch profile:", err);
            // Fallback to basic user info from URL
            const userName = searchParams.get('user_name');
            const user = { name: userName || 'User', role: 'user' };
            setAuth(user, token);
            navigate('/');
          });
    } else if (code) {
        // Legacy/SPA Code Exchange
      authService.loginCallback(code)
        .then((data) => {
          setAuth(data.user, data.access_token);
          navigate('/');
        })
        .catch((err) => {
          console.error("Login failed", err);
          navigate('/login');
        });
    } else {
      // No token or code
      navigate('/login');
    }
  }, [searchParams, navigate, setAuth]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent mx-auto mb-4"></div>
        <div className="text-xl text-gray-700">Đang xác thực...</div>
        <p className="text-gray-500 mt-2">Vui lòng đợi trong giây lát</p>
      </div>
    </div>
  );
};

export default AuthCallback;

