import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import config from './config/appConfig';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import DoctorManagement from './pages/admin/DoctorManagement';
import DepartmentManagement from './pages/admin/DepartmentManagement';
import BedManagement from './pages/admin/BedManagement';
import EmergencyManagement from './pages/admin/EmergencyManagement';
import RadiologyManagement from './pages/admin/RadiologyManagement';
import OTManagement from './pages/admin/OTManagement';
import BillingManagement from './pages/admin/BillingManagement';
import AccountsManagement from './pages/admin/AccountsManagement';
import InsuranceManagement from './pages/admin/InsuranceManagement';
import NursingManagement from './pages/admin/NursingManagement';
import BloodBankManagement from './pages/admin/BloodBankManagement';
import AmbulanceManagement from './pages/admin/AmbulanceManagement';
import InventoryManagement from './pages/admin/InventoryManagement';
import HRManagement from './pages/admin/HRManagement';
import NotificationManagement from './pages/admin/NotificationManagement';
import PatientManagement from './pages/admin/PatientManagement';
import AppointmentManagement from './pages/admin/AppointmentManagement';
import LabManagement from './pages/admin/LabManagement';
import ReportsSettings from './pages/admin/ReportsSettings';
import HospitalSettings from './pages/admin/HospitalSettings';
import AdminProfilePage from './pages/admin/AdminProfilePage';
import AdminQuotaTrackingPage from './pages/admin/AdminQuotaTrackingPage';
import DriverManagement from './pages/admin/DriverManagement';
import CertificateManagement from './pages/admin/CertificateManagement';

// Super Admin Pages
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import SuperAdminAdminManagement from './pages/superadmin/SuperAdminAdminManagement';
import SuperAdminCreateAdminPage from './pages/superadmin/SuperAdminCreateAdminPage';
import SuperAdminAdminTrackingPage from './pages/superadmin/SuperAdminAdminTrackingPage';
import SuperAdminQuotaRequestsPage from './pages/superadmin/SuperAdminQuotaRequestsPage';
import SuperAdminReportsPage from './pages/superadmin/SuperAdminReportsPage';
import SuperAdminAuditLogsPage from './pages/superadmin/SuperAdminAuditLogsPage';
import SuperAdminProfilePage from './pages/superadmin/SuperAdminProfilePage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';
import DoctorDirectory from './pages/patient/DoctorDirectory';
import BookAppointment from './pages/patient/BookAppointment';
import PatientAppointments from './pages/patient/PatientAppointments';
import PatientMedicalRecords from './pages/patient/PatientMedicalRecords';
import PatientLabReports from './pages/patient/PatientLabReports';
import PatientRadiology from './pages/patient/PatientRadiology';
import PatientBloodBank from './pages/patient/PatientBloodBank';
import PatientInsurance from './pages/patient/PatientInsurance';
import PatientProfilePage from './pages/patient/PatientProfilePage';
import PatientBilling from './pages/patient/PatientBilling';

// Doctor Pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorPatients from './pages/doctor/DoctorPatients';
import DoctorPrescriptions from './pages/doctor/DoctorPrescriptions';
import DoctorLabRequests from './pages/doctor/DoctorLabRequests';
import DoctorRadiology from './pages/doctor/DoctorRadiology';
import DoctorBloodBank from './pages/doctor/DoctorBloodBank';
import DoctorSchedule from './pages/doctor/DoctorSchedule';
import DoctorProfilePage from './pages/doctor/DoctorProfilePage';

// Lab Pages
import LabDashboard from './pages/lab/LabDashboard';
import LabQueue from './pages/lab/LabQueue';
import LabResultEntry from './pages/lab/LabResultEntry';
import LabTestCatalog from './pages/lab/LabTestCatalog';
import LabBloodBank from './pages/lab/LabBloodBank';
import LabProfilePage from './pages/lab/LabProfilePage';

// Radiology Pages
import RadiologyDashboard from './pages/radiology/RadiologyDashboard';
import RadiologyWorkQueue from './pages/radiology/RadiologyWorkQueue';
import RadiologyCatalog from './pages/radiology/RadiologyCatalog';
import RadiologyProfile from './pages/radiology/RadiologyProfile';
import NurseDashboard from './pages/nurse/NurseDashboard';
import NurseCareRecords from './pages/nurse/NurseCareRecords';
import NurseDutyRoster from './pages/nurse/NurseDutyRoster';
import NurseProfile from './pages/nurse/NurseProfile';

// Driver Pages
import DriverDashboard from './pages/driver/DriverDashboard';
import DriverTrips from './pages/driver/DriverTrips';
import DriverVehicle from './pages/driver/DriverVehicle';
import DriverProfile from './pages/driver/DriverProfile';

// Staff Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import StaffBloodBank from './pages/staff/StaffBloodBank';
import StaffProfilePage from './pages/staff/StaffProfilePage';

// Shared Panel Pages
import PanelNotifications from './pages/common/PanelNotifications';

import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Root index redirect
const RootRedirect = () => {
  const { isAuthenticated, user, loading, getDefaultRouteForRole } = useAuth();

  if (loading) {
    return <LoadingSpinner fullPage text={`Connecting to ${config.hospitalName} terminal...`} />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
};

function App() {
  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      {/* Super Admin Module */}
      <Route
        path="/superadmin"
        element={
          <ProtectedRoute allowedRoles={['superadmin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<SuperAdminDashboard />} />
        <Route path="admins" element={<SuperAdminAdminManagement />} />
        <Route path="admins/create" element={<SuperAdminCreateAdminPage />} />
        <Route path="admins/:id/edit" element={<SuperAdminCreateAdminPage />} />
        <Route path="admins/:id/tracking" element={<SuperAdminAdminTrackingPage />} />
        <Route path="quota-requests" element={<SuperAdminQuotaRequestsPage />} />
        <Route path="reports" element={<SuperAdminReportsPage />} />
        <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<SuperAdminProfilePage />} />
      </Route>

      {/* Admin Module */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route
          path="users"
          element={
            <ProtectedRoute
              allowedRoles={['admin']}
              requiredPermission={['canManageDoctors', 'canManageStaffs', 'canManagePatients', 'canManageDrivers']}
            >
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="doctors"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageDoctors">
              <DoctorManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="departments"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageDepartments">
              <DepartmentManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="beds"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageBeds">
              <BedManagement />
            </ProtectedRoute>
          }
        />
        <Route path="emergency" element={<EmergencyManagement />} />
        <Route path="radiology" element={<RadiologyManagement />} />
        <Route path="ot" element={<OTManagement />} />
        <Route path="billing" element={<BillingManagement />} />
        <Route path="accounts" element={<AccountsManagement />} />
        <Route path="insurance" element={<InsuranceManagement />} />
        <Route path="nursing" element={<NursingManagement />} />
        <Route path="blood-bank" element={<BloodBankManagement />} />
        <Route
          path="ambulance"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageAmbulances">
              <AmbulanceManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="drivers"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageDrivers">
              <DriverManagement />
            </ProtectedRoute>
          }
        />
        <Route path="inventory" element={<InventoryManagement />} />
        <Route path="hr" element={<HRManagement />} />
        <Route path="notifications" element={<NotificationManagement />} />
        <Route
          path="patients"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManagePatients">
              <PatientManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="appointments"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageAppointments">
              <AppointmentManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="opd"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageAppointments">
              <AppointmentManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="ipd"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageBeds">
              <BedManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="laboratory"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageLabs">
              <LabManagement />
            </ProtectedRoute>
          }
        />
        <Route path="reports" element={<ReportsSettings />} />
        <Route path="certificates" element={<CertificateManagement />} />
        <Route path="quota-requests" element={<AdminQuotaTrackingPage />} />
        <Route
          path="settings"
          element={
            <ProtectedRoute allowedRoles={['admin']} requiredPermission="canManageSettings">
              <HospitalSettings />
            </ProtectedRoute>
          }
        />
        <Route path="profile" element={<AdminProfilePage />} />
      </Route>

      {/* Patient Module */}
      <Route
        path="/patient"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<PatientDashboard />} />
        <Route path="doctors" element={<DoctorDirectory />} />
        <Route path="book" element={<BookAppointment />} />
        <Route path="appointments" element={<PatientAppointments />} />
        <Route path="medical-records" element={<PatientMedicalRecords />} />
        <Route path="lab-reports" element={<PatientLabReports />} />
        <Route path="radiology" element={<PatientRadiology />} />
        <Route path="blood-bank" element={<PatientBloodBank />} />
        <Route path="billing" element={<PatientBilling />} />
        <Route path="insurance" element={<PatientInsurance />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<PatientProfilePage />} />
      </Route>

      {/* Doctor Module */}
      <Route
        path="/doctor"
        element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<DoctorDashboard />} />
        <Route path="appointments" element={<DoctorAppointments />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="prescriptions" element={<DoctorPrescriptions />} />
        <Route path="lab-requests" element={<DoctorLabRequests />} />
        <Route path="radiology" element={<DoctorRadiology />} />
        <Route path="blood-bank" element={<DoctorBloodBank />} />
        <Route path="schedule" element={<DoctorSchedule />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<DoctorProfilePage />} />
      </Route>

      {/* Nurse Module */}
      <Route
        path="/nurse"
        element={
          <ProtectedRoute allowedRoles={['nurse']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<NurseDashboard />} />
        <Route path="care" element={<NurseCareRecords />} />
        <Route path="roster" element={<NurseDutyRoster />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<NurseProfile />} />
      </Route>

      {/* Lab Module */}
      <Route
        path="/lab"
        element={
          <ProtectedRoute allowedRoles={['lab']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<LabDashboard />} />
        <Route path="queue" element={<LabQueue />} />
        <Route path="results" element={<LabResultEntry />} />
        <Route path="catalog" element={<LabTestCatalog />} />
        <Route path="blood-bank" element={<LabBloodBank />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<LabProfilePage />} />
      </Route>

      {/* Radiologist Module */}
      <Route
        path="/radiology"
        element={
          <ProtectedRoute allowedRoles={['radiologist']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<RadiologyDashboard />} />
        <Route path="orders" element={<RadiologyWorkQueue />} />
        <Route path="catalog" element={<RadiologyCatalog />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<RadiologyProfile />} />
      </Route>

      {/* Driver Module */}
      <Route
        path="/driver"
        element={
          <ProtectedRoute allowedRoles={['driver']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<DriverDashboard />} />
        <Route path="trips" element={<DriverTrips />} />
        <Route path="vehicle" element={<DriverVehicle />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<DriverProfile />} />
      </Route>

      {/* Front-Desk / Counter Staff Module */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StaffDashboard />} />
        <Route path="patients" element={<PatientManagement />} />
        <Route path="opd" element={<AppointmentManagement />} />
        <Route path="ipd" element={<BedManagement />} />
        <Route path="certificates" element={<CertificateManagement />} />
        <Route path="blood-bank" element={<StaffBloodBank />} />
        <Route path="billing" element={<BillingManagement />} />
        <Route path="notifications" element={<PanelNotifications />} />
        <Route path="profile" element={<StaffProfilePage />} />
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
