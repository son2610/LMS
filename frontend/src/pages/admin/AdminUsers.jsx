import React, { useEffect, useState } from 'react';
import { userService } from '../../services/userService';
import { statsService } from '../../services/statsService';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userLearning, setUserLearning] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (error) {
      console.error(error);
      alert('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await userService.updateUserRole(userId, newRole);
      setUsers(users.map(u => u.id === userId ? {...u, role: newRole} : u));
    } catch (error) {
      console.error(error);
      alert("Failed to update role");
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      await userService.updateUserStatus(userId, newStatus);
      setUsers(users.map(u => u.id === userId ? {...u, is_active: newStatus} : u));
    } catch (error) {
      console.error(error);
      alert("Failed to update status");
    }
  };

  const handleViewDetails = async (user) => {
    setSelectedUser(user);
    setLoadingDetails(true);
    try {
      const details = await statsService.getUserLearning(user.id);
      setUserLearning(details);
    } catch (error) {
      console.error('Failed to load user details:', error);
      setUserLearning(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeModal = () => {
    setSelectedUser(null);
    setUserLearning(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Quản Lý Users</h2>
      
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} className="h-10 w-10 rounded-full mr-3" alt="" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center mr-3 font-bold text-white text-sm">
                        {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-900">{user.full_name || 'N/A'}</div>
                      <div className="text-xs text-gray-500">ID: {user.id}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <select 
                    value={user.role} 
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-indigo-500 focus:border-indigo-500 block p-1.5"
                  >
                    <option value="user">User</option>
                    <option value="subadmin">SubAdmin</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                  <button 
                    onClick={() => handleViewDetails(user)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    Chi tiết
                  </button>
                  <button 
                    onClick={() => handleStatusToggle(user.id, user.is_active)}
                    className={user.is_active ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'}
                  >
                    {user.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-4">
                {selectedUser.avatar_url ? (
                  <img src={selectedUser.avatar_url} className="h-12 w-12 rounded-full" alt="" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center font-bold text-white">
                    {selectedUser.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selectedUser.full_name}</h3>
                  <p className="text-sm text-gray-500">{selectedUser.email || 'No email'}</p>
                </div>
              </div>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {loadingDetails ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : userLearning ? (
                <>
                  {/* Stats Grid */}
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-blue-600">{userLearning.courses_enrolled}</div>
                      <div className="text-xs text-blue-600/70">Khóa học</div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-green-600">{userLearning.courses_completed}</div>
                      <div className="text-xs text-green-600/70">Hoàn thành</div>
                    </div>
                    <div className="bg-amber-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-amber-600">{userLearning.lessons_completed}</div>
                      <div className="text-xs text-amber-600/70">Bài học</div>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-purple-600">{userLearning.total_points}</div>
                      <div className="text-xs text-purple-600/70">Điểm</div>
                    </div>
                  </div>
                  
                  {/* Last Activity */}
                  {userLearning.last_activity && (
                    <p className="text-sm text-gray-500 mb-4">
                      Hoạt động cuối: {new Date(userLearning.last_activity).toLocaleString('vi-VN')}
                    </p>
                  )}
                  
                  {/* Enrolled Courses */}
                  <h4 className="font-semibold text-gray-900 mb-3">Khóa Học Đã Đăng Ký</h4>
                  {userLearning.enrolled_courses.length === 0 ? (
                    <p className="text-gray-500 text-sm">Chưa đăng ký khóa học nào.</p>
                  ) : (
                    <div className="space-y-3">
                      {userLearning.enrolled_courses.map((course) => (
                        <div key={course.course_id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-gray-900">{course.title}</h5>
                            {course.completed_at && (
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Hoàn thành</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${course.completed_at ? 'bg-green-500' : 'bg-indigo-500'}`}
                                style={{ width: `${course.progress_percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-500 whitespace-nowrap">
                              {course.lessons_completed}/{course.total_lessons} ({course.progress_percentage}%)
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-center text-gray-500 py-8">Không thể tải thông tin học tập.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
