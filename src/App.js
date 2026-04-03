import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import InternDashboard from './pages/InternDashboard';
import InternLayout from './layouts/InternLayout';
import InternAttendance from './pages/InternAttendance';
import InternReports from './pages/InternReports';
import InternNotifications from './pages/InternNotifications';
import InternDocuments from './pages/InternDocuments';
import { AttendanceProvider } from './context/AttendanceContext';
import { DocumentsProvider } from './context/DocumentsContext';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

  // Persistence: Check for real user session on load
  useEffect(() => {
    const storedAuth = localStorage.getItem('auth');
    if (storedAuth) {
      try {
        const parsed = JSON.parse(storedAuth);
        if (parsed?.role) {
          setIsAuthenticated(true);
          setUserRole(parsed.role);
        }
      } catch (err) {
        localStorage.removeItem('auth');
      }
    }
  }, []);

  // REAL LOGIN HANDLER: Receives user data from Database
  const handleLogin = (userData, token) => {
    console.log("App.js received:", userData);

    // Normalize the role string
    let role = '';
    if (typeof userData.role === 'string') {
      role = userData.role.toLowerCase();
    } else if (userData.isAdmin) {
      role = 'admin';
    }

    if (role === 'admin' || role === 'intern') {
      setIsAuthenticated(true);
      setUserRole(role);
      if (token) {
        localStorage.setItem('token', token);
      }
      localStorage.setItem('auth', JSON.stringify({ role, user: userData }));
    } else {
      console.error("Invalid role detected:", role);
    }
  };

  return (
    <ThemeProvider>
      <NotificationProvider>
        <DocumentsProvider>
          <AttendanceProvider>
            <Router>
              <Routes>
                <Route path="/" element={<Navigate to="/login" />} />

                <Route
                  path="/login"
                  element={
                    isAuthenticated && userRole
                      ? <Navigate to={userRole === 'admin' ? '/admin' : '/intern'} />
                      : <LoginPage onLogin={handleLogin} />
                  }
                />

                {/* Admin Protected Route */}
                <Route
                  path="/admin/*"
                  element={
                    isAuthenticated && userRole === 'admin'
                      ? <AdminDashboard />
                      : <Navigate to="/login" />
                  }
                />

                {/* Intern Protected Routes */}
                <Route
                  path="/intern/*"
                  element={
                    isAuthenticated && userRole === 'intern'
                      ? <InternLayout />
                      : <Navigate to="/login" />
                  }
                >
                  <Route index element={<InternDashboard />} />
                  <Route path="reports" element={<InternReports />} />
                  <Route path="attendance" element={<InternAttendance />} />
                  <Route path="notifications" element={<InternNotifications />} />
                  <Route path="documents" element={<InternDocuments />} />
                </Route>

                <Route path="*" element={<Navigate to="/login" />} />
              </Routes>
            </Router>
          </AttendanceProvider>
        </DocumentsProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}

export default App;