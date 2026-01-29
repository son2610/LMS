import api from '../utils/api';

export const commentService = {
  getCommentsByLessonId: async (lessonId) => {
    const response = await api.get(`/lessons/${lessonId}/comments`);
    return response.data;
  },

  createComment: async (lessonId, content, parentId = null) => {
    const response = await api.post(`/lessons/${lessonId}/comments`, {
      content,
      parent_id: parentId
    });
    return response.data;
  },

  deleteComment: async (commentId) => {
    await api.delete(`/comments/${commentId}`);
  }
};
