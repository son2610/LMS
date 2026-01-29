import api from '../utils/api';

export const authService = {
  getLarkAuthUrl: async () => {
    const response = await api.get('/auth/login/lark');
    return response.data.auth_url;
  },

  loginCallback: async (code) => {
    const response = await api.post('/auth/callback', { code });
    return response.data;
  },

  devLogin: async () => {
    const response = await api.post('/auth/dev/login');
    return response.data;
  },
  
  logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
  }
};
