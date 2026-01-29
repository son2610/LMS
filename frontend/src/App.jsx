import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Home from './pages/Home';
import Profile from './pages/Profile';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import LessonDetail from './pages/LessonDetail';
import Leaderboard from './pages/Leaderboard';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCourses from './pages/admin/AdminCourses';
import AdminCourseEdit from './pages/admin/AdminCourseEdit';
import AdminUsers from './pages/admin/AdminUsers';

// Helper for debugging
const PrivateRoute = ({ children }) => {
  try {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    console.log('PrivateRoute: Content access attempt. Auth:', isAuthenticated);
    return isAuthenticated ? children : <Navigate to="/login" />;
  } catch (e) {
    console.error("PrivateRoute Error:", e);
    return <div className="text-red-500 p-4">Auth Error: {e.message}</div>;
  }
};

function App() {
  console.log('App Component Rendering...');
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route 
          path="/" 
          element={
            <PrivateRoute>
              <Home />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/leaderboard" 
          element={
            <PrivateRoute>
              <Leaderboard />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/profile" 
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/courses" 
          element={
            <PrivateRoute>
              <Courses />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/courses/:id" 
          element={
            <PrivateRoute>
              <CourseDetail />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/lessons/:id" 
          element={
            <PrivateRoute>
              <LessonDetail />
            </PrivateRoute>
          } 
        />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="courses/new" element={<AdminCourseEdit />} />
          <Route path="courses/:id" element={<AdminCourseEdit />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
