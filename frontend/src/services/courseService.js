import api from '../utils/api';

export const courseService = {
  // Courses
  getAllCourses: async () => {
    const response = await api.get('/courses/');
    return response.data;
  },
  
  getCourseById: async (id) => {
    const response = await api.get(`/courses/${id}`);
    return response.data;
  },

  // Lessons
  getLessonsByCourseId: async (courseId) => {
    const response = await api.get(`/courses/${courseId}/lessons`);
    return response.data;
  },
  
  getLessonById: async (id) => {
    const response = await api.get(`/lessons/${id}`);
    return response.data;
  },

  // Admin Methods
  createCourse: async (courseData) => {
    const response = await api.post('/courses/', courseData);
    return response.data;
  },

  updateCourse: async (id, courseData) => {
    const response = await api.put(`/courses/${id}`, courseData);
    return response.data;
  },

  deleteCourse: async (id) => {
    const response = await api.delete(`/courses/${id}`);
    return response.data;
  },

  createLesson: async (courseId, lessonData) => {
    const response = await api.post(`/courses/${courseId}/lessons`, lessonData);
    return response.data;
  },

  updateLesson: async (id, lessonData) => {
    const response = await api.put(`/lessons/${id}`, lessonData);
    return response.data;
  },

  deleteLesson: async (id) => {
    const response = await api.delete(`/lessons/${id}`);
    return response.data;
  }
};
