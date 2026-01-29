import api from '../utils/api';

export const ratingService = {
  /**
   * Submit or update a rating for a lesson
   * @param {number} lessonId - The lesson ID
   * @param {number} rating - Rating value 1-5
   */
  submitRating: async (lessonId, rating) => {
    const response = await api.post(`/ratings/lesson/${lessonId}`, { rating });
    return response.data;
  },

  /**
   * Get current user's rating for a lesson
   * @param {number} lessonId - The lesson ID
   * @returns {object|null} - Rating object or null if not rated
   */
  getMyRating: async (lessonId) => {
    const response = await api.get(`/ratings/lesson/${lessonId}`);
    return response.data;
  },

  /**
   * Get rating statistics (average and count) for a lesson
   * @param {number} lessonId - The lesson ID
   * @returns {object} - { lesson_id, average_rating, total_ratings }
   */
  getRatingStats: async (lessonId) => {
    const response = await api.get(`/ratings/lesson/${lessonId}/stats`);
    return response.data;
  }
};
