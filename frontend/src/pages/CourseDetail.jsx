import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { progressService } from '../services/progressService';

const CourseDetail = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [completedLessonIds, setCompletedLessonIds] = useState([]);
  const [progressPercent, setProgressPercent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const [courseData, lessonsData, progressData] = await Promise.all([
          courseService.getCourseById(id),
          courseService.getLessonsByCourseId(id),
          progressService.getCourseProgress(id)
        ]);
        setCourse(courseData);
        setLessons(lessonsData);
        setCompletedLessonIds(progressData.completed_lesson_ids || []);
        setProgressPercent(progressData.percentage || 0);
      } catch (err) {
        setError('Failed to load course details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [id]);

  const toggleComplete = async (e, lessonId) => {
      e.preventDefault();
      // Optimistic update
      if (!completedLessonIds.includes(lessonId)) {
           try {
               await progressService.markLessonComplete(id, lessonId);
               const newCompleted = [...completedLessonIds, lessonId];
               setCompletedLessonIds(newCompleted);
               // Recalc percent simple
               setProgressPercent(Math.floor((newCompleted.length / lessons.length) * 100));
           } catch(e) {
               console.error("Failed to mark complete", e);
               alert("Failed to update progress");
           }
      }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!course) return <div className="p-8 text-center">Course not found</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* Header with Gradient */}
      <div className="bg-gradient-to-r from-primary-900 to-primary-700 text-white pt-12 pb-24 px-8 shadow-lg">
          <div className="max-w-5xl mx-auto">
             <Link to="/courses" className="text-primary-100 hover:text-white mb-6 inline-block flex items-center gap-2 transition-colors">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                 Back to Courses
             </Link>
             <h1 className="text-4xl md:text-5xl font-bold mb-4">{course.title}</h1>
             <p className="text-xl text-primary-100 max-w-3xl leading-relaxed">{course.description}</p>
             
             <div className="flex gap-6 mt-8 text-sm font-medium text-primary-200">
                <span className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                    {course.total_lessons} Lessons
                </span>
                <span className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {course.estimated_duration ? `${course.estimated_duration} mins` : 'Self-paced'}
                </span>
             </div>
          </div>
      </div>

      <div className="max-w-5xl mx-auto px-8 -mt-16 relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content: Lessons */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-800">Course Curriculum</h2>
                </div>
                <div>
                {lessons.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">No lessons released yet.</div>
                ) : (
                    <ul className="divide-y divide-gray-100">
                    {lessons.map((lesson, index) => {
                        const isCompleted = completedLessonIds.includes(lesson.id);
                        // Locked if previous lesson exists and is NOT completed
                        const isLocked = index > 0 && !completedLessonIds.includes(lessons[index-1].id);
                        
                        return (
                        <li key={lesson.id} className={`group transition-colors duration-200 ${isCompleted ? 'bg-green-50/50' : isLocked ? 'bg-gray-50 opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}>
                        <div className="px-6 py-5 flex items-center justify-between">
                            <div className="flex items-center flex-1 gap-4">
                                <button 
                                    onClick={(e) => !isLocked && toggleComplete(e, lesson.id)}
                                    disabled={isLocked}
                                    className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm border
                                        ${isCompleted 
                                            ? 'bg-cta-500 border-cta-500 text-white scale-100' 
                                            : isLocked 
                                                ? 'bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed'
                                                : 'bg-white border-gray-300 text-gray-400 group-hover:border-primary-400 group-hover:text-primary-500'
                                        }`}
                                    title={isLocked ? "Complete previous lesson to unlock" : isCompleted ? "Mark as Incomplete" : "Mark as Complete"}
                                >
                                    {isCompleted ? (
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                    ) : isLocked ? (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                    ) : (
                                        <span className="text-sm font-semibold">{index + 1}</span>
                                    )}
                                </button>
                                
                                <div>
                                    {isLocked ? (
                                        <span className="text-base font-semibold text-gray-400 cursor-not-allowed">
                                            {lesson.title}
                                        </span>
                                    ) : (
                                        <Link to={`/lessons/${lesson.id}`} className={`text-base font-semibold transition-colors ${isCompleted ? 'text-gray-900' : 'text-gray-700 group-hover:text-primary-600'}`}>
                                            {lesson.title}
                                        </Link>
                                    )}
                                    {lesson.duration && (
                                        <p className="text-xs text-gray-400 mt-1">{lesson.duration} min read</p>
                                    )}
                                </div>
                            </div>
                            
                            {!isLocked && (
                                <Link to={`/lessons/${lesson.id}`} className="text-gray-300 group-hover:text-primary-400 transition-colors">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                </Link>
                            )}
                            {isLocked && (
                                <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                            )}
                        </div>
                        </li>
                    )})}
                    </ul>
                )}
                </div>
            </div>
          </div>

          {/* Sidebar: Progress */}
          <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 sticky top-8">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Your Progress</h3>
                  
                  <div className="flex items-end gap-2 mb-2">
                      <span className="text-4xl font-bold text-primary-600">{progressPercent}%</span>
                      <span className="text-sm text-gray-500 mb-1">completed</span>
                  </div>
                  
                  <div className="w-full bg-gray-100 rounded-full h-3 mb-6 overflow-hidden">
                      <div 
                        className="bg-cta-500 h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(34,197,94,0.4)]" 
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                  </div>
                  
                  <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Lessons Completed</span>
                          <span className="font-semibold text-gray-900">{completedLessonIds.length} / {lessons.length}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-3 border-t border-gray-100">
                          <span className="text-gray-500">Certificate</span>
                          <span className={`font-semibold ${progressPercent === 100 ? 'text-cta-600' : 'text-gray-400'}`}>
                              {progressPercent === 100 ? 'Available 🏆' : 'Locked 🔒'}
                          </span>
                      </div>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};

export default CourseDetail;
