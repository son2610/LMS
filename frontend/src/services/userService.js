import api from '../utils/api';

export const userService = {
  // Profile APIs
  getMyProfile: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },

  updateMyProfile: async (data) => {
    const response = await api.put('/users/me', data);
    return response.data;
  },

  getMyCourses: async (status = null) => {
    const params = status ? `?status=${status}` : '';
    const response = await api.get(`/users/me/courses${params}`);
    return response.data;
  },

  // Admin APIs
  getUsers: async () => {
    const response = await api.get('/admin/users/');
    return response.data;
  },

  updateUserRole: async (userId, roleName) => {
    const response = await api.put(`/admin/users/${userId}/role`, { role_name: roleName });
    return response.data;
  },

  updateUserStatus: async (userId, isActive) => {
    const response = await api.put(`/admin/users/${userId}/status`, { is_active: isActive });
    return response.data;
  }
};
