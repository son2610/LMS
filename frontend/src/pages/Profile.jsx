import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { userService } from '../services/userService';

const Profile = () => {
  const { user, updateUser, logout } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ full_name: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  
  // My Courses states
  const [myCourses, setMyCourses] = useState([]);
  const [coursesTab, setCoursesTab] = useState('all'); // 'all', 'in_progress', 'completed'
  const [loadingCourses, setLoadingCourses] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await userService.getMyProfile();
      setProfile(data);
      setFormData({ 
        full_name: data.full_name || '', 
        email: data.email || '' 
      });
      
      // Load my courses
      loadMyCourses();
    } catch (err) {
      console.error('Failed to load profile:', err);
      setError('Không thể tải thông tin profile');
    } finally {
      setLoading(false);
    }
  };
  
  const loadMyCourses = async (status = null) => {
    try {
      setLoadingCourses(true);
      const courses = await userService.getMyCourses(status);
      setMyCourses(courses);
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setLoadingCourses(false);
    }
  };
  
  const handleTabChange = (tab) => {
    setCoursesTab(tab);
    loadMyCourses(tab === 'all' ? null : tab);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await userService.updateMyProfile(formData);
      setProfile(updated);
      updateUser({ ...user, name: updated.full_name });
      setEditing(false);
    } catch (err) {
      console.error('Failed to update profile:', err);
      setError(err.response?.data?.detail || 'Không thể cập nhật profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 pb-32">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-white/80 hover:text-white text-sm flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Về Dashboard
            </Link>
            <button 
              onClick={logout}
              className="text-white/80 hover:text-white text-sm"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>

      {/* Profile Card */}
      <div className="max-w-5xl mx-auto px-4 -mt-24">
        <div className="card p-8">
          {/* Avatar & Name Section */}
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 mb-8 pb-8 border-b border-gray-100">
            <div className="relative">
              {profile?.avatar_url ? (
                <img 
                  src={profile.avatar_url} 
                  alt={profile.full_name}
                  className="w-28 h-28 rounded-full object-cover ring-4 ring-white shadow-lg"
                />
              ) : (
                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-4xl font-bold ring-4 ring-white shadow-lg">
                  {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 bg-green-500 w-6 h-6 rounded-full border-4 border-white"></div>
            </div>
            
            <div className="text-center md:text-left flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{profile?.full_name || 'User'}</h1>
              <p className="text-gray-500">{profile?.email || 'Chưa có email'}</p>
              <div className="flex items-center justify-center md:justify-start gap-2 mt-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  profile?.role === 'admin' 
                    ? 'bg-red-100 text-red-700' 
                    : profile?.role === 'subadmin'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-primary-100 text-primary-700'
                }`}>
                  {profile?.role?.toUpperCase()}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  profile?.is_active 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
                }`}>
                  {profile?.is_active ? 'ACTIVE' : 'INACTIVE'}
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-500 text-sm">ID: {profile?.id}</span>
              </div>
            </div>

            <button 
              onClick={() => setEditing(!editing)}
              className="btn btn-secondary"
            >
              {editing ? 'Hủy' : 'Chỉnh sửa'}
            </button>
          </div>

          {/* Edit Form */}
          {editing && (
            <form onSubmit={handleSubmit} className="mb-8 pb-8 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Chỉnh sửa thông tin</h2>
              
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="input-field"
                    placeholder="Nhập họ và tên"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field"
                    placeholder="Nhập email"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button 
                  type="submit" 
                  disabled={saving}
                  className="btn btn-primary"
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          )}

          {/* Statistics */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Thống kê học tập</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-xl text-center">
                <div className="text-3xl font-bold text-blue-600">{profile?.courses_enrolled || 0}</div>
                <div className="text-sm text-blue-600/80 mt-1">Khóa học</div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-5 rounded-xl text-center">
                <div className="text-3xl font-bold text-green-600">{profile?.courses_completed || 0}</div>
                <div className="text-sm text-green-600/80 mt-1">Hoàn thành</div>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-5 rounded-xl text-center">
                <div className="text-3xl font-bold text-amber-600">{profile?.lessons_completed || 0}</div>
                <div className="text-sm text-amber-600/80 mt-1">Bài học</div>
              </div>
              <div className="bg-gradient-to-br from-primary-50 to-primary-100 p-5 rounded-xl text-center">
                <div className="text-3xl font-bold text-primary-600">{profile?.total_points || 0}</div>
                <div className="text-sm text-primary-600/80 mt-1">Điểm</div>
              </div>
            </div>
          </div>
          
          {/* My Courses */}
          <div className="mt-8 pt-8 border-t border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Khóa học của tôi</h2>
              <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => handleTabChange('all')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${coursesTab === 'all' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Tất cả
                </button>
                <button
                  onClick={() => handleTabChange('in_progress')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${coursesTab === 'in_progress' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Đang học
                </button>
                <button
                  onClick={() => handleTabChange('completed')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${coursesTab === 'completed' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Hoàn thành
                </button>
              </div>
            </div>
            
            {loadingCourses ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto"></div>
              </div>
            ) : myCourses.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <p>Chưa có khóa học nào</p>
                <Link to="/courses" className="text-primary-600 hover:text-primary-700 font-medium mt-2 inline-block">
                  Khám phá khóa học →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myCourses.map((course) => (
                  <Link
                    key={course.course_id}
                    to={`/courses/${course.course_id}`}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} className="w-20 h-14 rounded-lg object-cover" />
                    ) : (
                      <div className="w-20 h-14 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
                        <svg className="w-8 h-8 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900">{course.title}</h3>
                        {course.is_completed && (
                          <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">Hoàn thành</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all ${course.is_completed ? 'bg-green-500' : 'bg-primary-500'}`}
                            style={{ width: `${course.progress_percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-500 whitespace-nowrap">
                          {course.completed_lessons}/{course.total_lessons} bài học
                        </span>
                      </div>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="mt-8 pt-8 border-t border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Liên kết nhanh</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to="/courses" className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Khóa học</div>
                  <div className="text-sm text-gray-500">Xem tất cả khóa học</div>
                </div>
              </Link>
              
              <Link to="/leaderboard" className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Bảng xếp hạng</div>
                  <div className="text-sm text-gray-500">Xem thứ hạng của bạn</div>
                </div>
              </Link>

              {['admin', 'subadmin'].includes(profile?.role) && (
                <Link to="/admin" className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Admin Panel</div>
                    <div className="text-sm text-gray-500">Quản trị hệ thống</div>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
