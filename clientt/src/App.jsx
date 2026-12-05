// clientt/src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import LandingPage from './pages/LandingPage.jsx';
import Login from './pages/Login.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import TeacherDashboard from './pages/TeacherDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminMovies from './pages/admin/Movies.jsx';
import AdminShows from './pages/admin/Shows.jsx';
import SeatBookingPage from './pages/SeatBookingPage.jsx';
import AdminSeats from './pages/admin/Seats.jsx';
import Ticket from './pages/Ticket.jsx';
import BookingHistory from './pages/BookingHistory.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />

        <Route
  path="/student/ticket/:bookingId"
  element={
    <ProtectedRoute roles={['STUDENT']}>
      <Ticket />
    </ProtectedRoute>
  }
/>
<Route
  path="/student/history"
  element={
    <ProtectedRoute roles={['STUDENT']}>
      <BookingHistory />
    </ProtectedRoute>
  }
/>
<Route
  path="/teacher/ticket/:bookingId"
  element={
    <ProtectedRoute roles={['TEACHER']}>
      <Ticket />
    </ProtectedRoute>
  }
/>
<Route
  path="/teacher/history"
  element={
    <ProtectedRoute roles={['TEACHER']}>
      <BookingHistory />
    </ProtectedRoute>
  }
/>
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute roles={['STUDENT']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute roles={['TEACHER']}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
  path="/admin/movies"
  element={
    <ProtectedRoute roles={['ADMIN']}>
      <AdminMovies />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/shows"
  element={
    <ProtectedRoute roles={['ADMIN']}>
      <AdminShows />
    </ProtectedRoute>
  }
/>
<Route
  path="/student/show/:showId"
  element={
    <ProtectedRoute roles={['STUDENT']}>
      <SeatBookingPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/teacher/show/:showId"
  element={
    <ProtectedRoute roles={['TEACHER']}>
      <SeatBookingPage />
    </ProtectedRoute>
  }
/>

// add:
<Route
  path="/admin/seats"
  element={
    <ProtectedRoute roles={['ADMIN']}>
      <AdminSeats />
    </ProtectedRoute>
  }
/>

        

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}