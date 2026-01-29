import api from '../utils/api';

export const statsService = {
  /**
   * Get admin dashboard overview statistics
   * @returns {object} - Overview stats
   */
  getOverview: async () => {
    const response = await api.get('/admin/stats/overview');
    return response.data;
  },

  /**
   * Get recent activity feed
   * @param {number} limit - Max items to return
   * @returns {array} - Activity items
   */
  getActivity: async (limit = 20) => {
    const response = await api.get(`/admin/stats/activity?limit=${limit}`);
    return response.data;
  },

  /**
   * Get top courses by enrollment
   * @param {number} limit - Max courses to return
   * @returns {array} - Top courses
   */
  getTopCourses: async (limit = 5) => {
    const response = await api.get(`/admin/stats/top-courses?limit=${limit}`);
    return response.data;
  },

  /**
   * Get detailed learning info for a specific user
   * @param {number} userId - User ID
   * @returns {object} - User learning details
   */
  getUserLearning: async (userId) => {
    const response = await api.get(`/admin/stats/users/${userId}/learning`);
    return response.data;
  }
};
