import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingSupport from './components/FloatingSupport';
import PortalLayout from './components/PortalLayout';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/public/HomePage';
import DepartmentsPage from './pages/public/DepartmentsPage';
import DoctorsPage from './pages/public/DoctorsPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';

import DashboardPage from './pages/portal/DashboardPage';
import VisitsPage from './pages/portal/VisitsPage';
import ClinicalPage from './pages/portal/ClinicalPage';
import TreatmentsPage from './pages/portal/TreatmentsPage';
import BedsPage from './pages/portal/BedsPage';
import PaymentsPage from './pages/portal/PaymentsPage';
import TicketsPage from './pages/portal/TicketsPage';
import AdminPage from './pages/portal/AdminPage';

function ScrollToTopOnRoute() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PublicLayout() {
  const location = useLocation();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main key={location.pathname} className="page-enter" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <FloatingSupport />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTopOnRoute />
        <Routes>
          {/* Multi-Page Public Visitor Portal */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>

          {/* Role-Based Staff Portal (routes strictly match sidebar permissions) */}
          <Route
            path="/portal"
            element={
              <ProtectedRoute>
                <PortalLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="visits" element={<VisitsPage />} />
            <Route
              path="clinical"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Doctor', 'Nurse']}>
                  <ClinicalPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="treatments"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Doctor']}>
                  <TreatmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="beds"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Receptionist']}>
                  <BedsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="payments"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Receptionist']}>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="tickets"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Receptionist']}>
                  <TicketsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
