import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { courseService } from '../../services/courseService';

const AdminCourseEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    thumbnail_url: '',
    is_published: false,
    estimated_duration: 0
  });
  
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null); // null means creating new
  const [lessonForm, setLessonForm] = useState({
      title: '',
      video_url: '',
      content: '', // Rich text HTML
      duration: 0
  });

  useEffect(() => {
    if (!isNew) {
      loadCourseData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCourseData = async () => {
    try {
      const [course, lessonsData] = await Promise.all([
        courseService.getCourseById(id),
        courseService.getLessonsByCourseId(id)
      ]);
      setFormData({
        title: course.title,
        description: course.description || '',
        thumbnail_url: course.thumbnail_url || '',
        is_published: course.is_published,
        estimated_duration: course.estimated_duration || 0
      });
      setLessons(lessonsData);
    } catch (error) {
      console.error(error);
      alert('Error loading course');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isNew) {
        await courseService.createCourse(formData);
      } else {
        await courseService.updateCourse(id, formData);
      }
      navigate('/admin/courses');
    } catch (error) {
      console.error(error);
      alert('Error saving course');
    }
  };
  
  const handleDeleteLesson = async (lessonId) => {
      if(window.confirm("Delete this lesson?")) {
          try {
              await courseService.deleteLesson(lessonId);
              setLessons(lessons.filter(l => l.id !== lessonId));
          } catch(error) {
              console.error(error);
              alert("Failed to delete lesson");
          }
      }
  }

  const openLessonModal = (lesson = null) => {
      if (lesson) {
          setEditingLesson(lesson);
          setLessonForm({
              title: lesson.title,
              video_url: lesson.video_url || '',
              content: lesson.content || '',
              duration: lesson.duration || 0
          });
      } else {
          setEditingLesson(null);
          setLessonForm({
              title: '',
              video_url: '',
              content: '',
              duration: 0
          });
      }
      setShowLessonModal(true);
  };

  const handleLessonSubmit = async (e) => {
      e.preventDefault();
      try {
          if (editingLesson) {
              // Update
              const updated = await courseService.updateLesson(editingLesson.id, lessonForm);
              setLessons(lessons.map(l => l.id === updated.id ? updated : l));
          } else {
              // Create
              const newLesson = await courseService.createLesson(id, {
                  ...lessonForm,
                  order_index: lessons.length + 1
              });
              setLessons([...lessons, newLesson]);
          }
          setShowLessonModal(false);
      } catch (error) {
          console.error(error);
          alert("Failed to save lesson");
      }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">{isNew ? 'Create Course' : 'Edit Course'}</h2>
        <Link to="/admin/courses" className="text-gray-600 hover:text-gray-900">Cancel</Link>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">Title</label>
            <input 
              type="text" 
              name="title" 
              value={formData.title} 
              onChange={handleChange} 
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required 
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">Description</label>
            <textarea 
              name="description" 
              value={formData.description} 
              onChange={handleChange} 
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline h-32"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
             <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Thumbnail URL</label>
                <input 
                  type="text" 
                  name="thumbnail_url" 
                  value={formData.thumbnail_url} 
                  onChange={handleChange} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                />
             </div>
             <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Duration (mins)</label>
                <input 
                  type="number" 
                  name="estimated_duration" 
                  value={formData.estimated_duration} 
                  onChange={handleChange} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                />
             </div>
          </div>

          <div className="mb-6">
            <label className="flex items-center">
              <input 
                type="checkbox" 
                name="is_published" 
                checked={formData.is_published} 
                onChange={handleChange} 
                className="mr-2 leading-tight"
              />
              <span className="text-sm text-gray-700 font-bold">Publish Course</span>
            </label>
          </div>

          <div className="flex items-center justify-end">
            <button 
              type="submit" 
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            >
              {isNew ? 'Create Course' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {!isNew && (
        <div className="bg-white rounded-lg shadow p-6">
           <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Lessons</h3>
              <button 
                onClick={() => openLessonModal()}
                className="bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-1 px-3 rounded"
              >
                  + Add Lesson
              </button>
           </div>
           
           <div className="space-y-2">
               {lessons.map((lesson, idx) => (
                   <div key={lesson.id} className="border p-3 rounded flex justify-between items-center bg-gray-50 hover:bg-gray-100 transition-colors">
                       <div className="flex-1">
                           <span className="font-medium">{idx+1}. {lesson.title}</span>
                           {lesson.video_url && <span className="ml-2 text-xs text-blue-500 bg-blue-50 px-2 py-0.5 rounded">Video</span>}
                       </div>
                       <div className="flex gap-2">
                           <button onClick={() => openLessonModal(lesson)} className="text-blue-600 text-sm hover:text-blue-800 font-medium">Edit</button>
                           <button onClick={() => handleDeleteLesson(lesson.id)} className="text-red-500 text-sm hover:text-red-700 font-medium">Delete</button>
                       </div>
                   </div>
               ))}
               {lessons.length === 0 && <p className="text-gray-500 italic">No lessons yet.</p>}
           </div>
        </div>
      )}

      {/* Lesson Modal */}
      {showLessonModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center p-6 border-b">
                      <h3 className="text-xl font-bold">{editingLesson ? 'Edit Lesson' : 'Add New Lesson'}</h3>
                      <button onClick={() => setShowLessonModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
                  </div>
                  <form onSubmit={handleLessonSubmit} className="p-6">
                      <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2">Lesson Title</label>
                          <input 
                              type="text" 
                              value={lessonForm.title} 
                              onChange={e => setLessonForm({...lessonForm, title: e.target.value})}
                              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                              required 
                          />
                      </div>
                      
                      <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2">Video URL (YouTube)</label>
                          <input 
                              type="text" 
                              value={lessonForm.video_url} 
                              onChange={e => setLessonForm({...lessonForm, video_url: e.target.value})}
                              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                              placeholder="https://www.youtube.com/watch?v=..."
                          />
                      </div>
                      
                      <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2">Duration (minutes)</label>
                          <input 
                              type="number" 
                              value={lessonForm.duration} 
                              onChange={e => setLessonForm({...lessonForm, duration: parseInt(e.target.value) || 0})}
                              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                          />
                      </div>
                      
                      <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2">
                              Content (HTML/Markdown)
                              <span className="font-normal text-xs text-gray-500 ml-2">Supports basic HTML tags</span>
                          </label>
                          <textarea 
                              value={lessonForm.content} 
                              onChange={e => setLessonForm({...lessonForm, content: e.target.value})}
                              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline h-64 font-mono text-sm"
                              placeholder="<p>Lesson content goes here...</p>"
                          />
                      </div>

                      <div className="flex justify-end gap-2">
                          <button 
                              type="button"
                              onClick={() => setShowLessonModal(false)}
                              className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded"
                          >
                              Cancel
                          </button>
                          <button 
                              type="submit"
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                          >
                              Save Lesson
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminCourseEdit;
