import api from '../utils/api';

export const progressService = {
  markLessonComplete: async (courseId, lessonId) => {
    const response = await api.post('/progress/complete', {
        course_id: courseId,
        lesson_id: lessonId
    });
    return response.data;
  },

  getCourseProgress: async (courseId) => {
    const response = await api.get(`/progress/course/${courseId}`);
    return response.data;
  }
};
