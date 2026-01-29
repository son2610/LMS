import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courseService } from '../services/courseService';

const CourseCard = ({ course }) => (
  <div className="card h-full flex flex-col hover:-translate-y-1 transition-transform duration-300">
    <div className="relative h-48 bg-gray-200 overflow-hidden rounded-t-xl">
        {course.thumbnail_url ? (
          <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary-100 text-primary-400">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold text-primary-700 shadow-sm">
             {course.total_lessons} Lessons
        </div>
    </div>
    
    <div className="p-6 flex-1 flex flex-col">
      <h3 className="text-xl font-bold mb-2 text-gray-900 line-clamp-2">{course.title}</h3>
      <p className="text-gray-500 mb-6 line-clamp-3 text-sm flex-1 leading-relaxed">{course.description}</p>
      
      <div className="flex items-end justify-between mt-auto">
         <div className="flex flex-col xl:flex-row xl:items-center gap-1 xl:gap-3">
             <span className="text-sm text-gray-400 font-medium flex items-center gap-1">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                 {course.estimated_duration ? `${course.estimated_duration} mins` : 'Self-paced'}
             </span>
             {course.total_ratings > 0 && (
                <div className="flex items-center gap-1">
                    <span className="text-yellow-500 font-bold text-sm">{course.average_rating}</span>
                    <svg className="w-4 h-4 text-yellow-400 fill-yellow-400" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                    <span className="text-xs text-gray-400">({course.total_ratings})</span>
                </div>
             )}
         </div>
         <Link 
            to={`/courses/${course.id}`} 
            className="btn btn-primary text-sm px-4 py-2"
         >
            Start Learning
         </Link>
      </div>
    </div>
  </div>
);

const Courses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await courseService.getAllCourses();
        setCourses(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load courses');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  if (loading) return (
      <div className="min-h-screen p-8 flex justify-center items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
  );
  
  if (error) {
      if (typeof error === 'string' && (error.toLowerCase().includes('inactive') || error.toLowerCase().includes('restricted'))) {
          return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden text-center relative">
                    <div className="h-2 bg-red-500 absolute top-0 left-0 right-0"></div>
                    <div className="p-8">
                        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Deactivated</h2>
                        <p className="text-gray-500 mb-8">
                            Your account has been deactivated by an administrator. You cannot access learning content at this time.
                        </p>
                        <div className="space-y-3">
                            <Link to="/" className="btn btn-primary w-full block">
                                Return to Home
                            </Link>
                            <Link to="/profile" className="btn btn-secondary w-full block">
                                Go to Dashboard
                            </Link>
                        </div>
                    </div>
                    <div className="bg-gray-50 px-6 py-4 border-t border-gray-100">
                        <p className="text-xs text-gray-400">Please contact support if you believe this is an error.</p>
                    </div>
                </div>
            </div>
          );
      }
      return (
          <div className="min-h-screen p-8 flex justify-center items-center text-red-500">
              <p>Error: {error}</p>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8 relative">
      {/* Home Icon */}
      <Link to="/" className="absolute top-8 left-8 p-2 bg-white rounded-full shadow-md text-gray-600 hover:text-primary-600 hover:shadow-lg transition-all z-10" title="Back to Home">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
      </Link>

      <div className="max-w-7xl mx-auto pt-4">
          <div className="mb-12 text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-4 tracking-tight">Explore Courses</h1>
              <div className="h-1 w-20 bg-primary-500 mx-auto rounded-full mb-6"></div>
              <p className="text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">Discover new skills and advance your career with our comprehensive learning modules.</p>
          </div>
          
          {courses.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-gray-300 shadow-sm">
                <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                <p className="text-gray-500 text-lg">No courses available at the moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.map(course => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
      </div>
    </div>
  );
};

export default Courses;
