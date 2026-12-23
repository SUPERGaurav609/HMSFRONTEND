import axios from 'axios';
import config from '../config/appConfig';

const API = axios.create({
  baseURL: config.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach bearer token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hms_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors gracefully
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If unauthorized on a protected endpoint, clear session
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login')) {
        localStorage.removeItem('hms_token');
        localStorage.removeItem('hms_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH SERVICES ==================== //
export const authService = {
  login: (credentials) => API.post('/auth/login', credentials),
  register: (patientData) => API.post('/auth/register', patientData),
  getMe: () => API.get('/auth/me'),
  getNotifications: () => API.get('/auth/notifications'),
  forgotPassword: (email) => API.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => API.post(`/auth/reset-password/${token}`, { newPassword }),
  updatePassword: (passwords) => API.put('/auth/update-password', passwords)
};

// ==================== USER MANAGEMENT ==================== //
export const userService = {
  getUsers: (params) => API.get('/users', { params }),
  getUserById: (id) => API.get(`/users/${id}`),
  createUser: (userData) => API.post('/users', userData),
  updateUser: (id, userData) => API.put(`/users/${id}`, userData),
  deleteUser: (id) => API.delete(`/users/${id}`),
  toggleStatus: (id) => API.patch(`/users/${id}/toggle-status`),
  blockAdmin: (id, data) => API.patch(`/users/${id}/block`, data),
  getAdminStats: (id) => API.get(`/users/${id}/admin-stats`),
  adminResetPassword: (id, newPassword) => API.patch(`/users/${id}/reset-password`, { newPassword }),
  uploadAvatar: (formData) =>
    API.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  removeAvatar: () => API.delete('/users/avatar'),
  updateMyProfile: (profileData) => API.put('/users/profile', profileData)
};

// ==================== DOCTOR SERVICES ==================== //
export const doctorService = {
  getDoctors: (params) => API.get('/doctors', { params }),
  getDoctorById: (id) => API.get(`/doctors/${id}`),
  getAvailableSlots: (id, date) => API.get(`/doctors/${id}/available-slots`, { params: { date } }),
  updateProfile: (id, profileData) => API.put(`/doctors/${id}`, profileData),
  deleteDoctor: (id) => API.delete(`/doctors/${id}`),
  getDashboard: (params) => API.get('/doctors/dashboard', { params }),
  getPatients: (params) => API.get('/doctors/patients', { params }),
  getPatientDetails: (patientId) => API.get(`/doctors/patients/${patientId}`)
};

// ==================== DEPARTMENT SERVICES ==================== //
export const departmentService = {
  getDepartments: (params) => API.get('/departments', { params }),
  getDepartmentById: (id) => API.get(`/departments/${id}`),
  createDepartment: (departmentData) => API.post('/departments', departmentData),
  updateDepartment: (id, departmentData) => API.put(`/departments/${id}`, departmentData),
  deleteDepartment: (id) => API.delete(`/departments/${id}`)
};

// ==================== PATIENT SERVICES ==================== //
export const patientService = {
  getPatients: (params) => API.get('/patients', { params }),
  getPatientById: (id) => API.get(`/patients/${id}`),
  getDashboard: (id) => API.get(`/patients/${id}/dashboard`),
  updateProfile: (id, profileData) => API.put(`/patients/${id}`, profileData),
  deletePatient: (id) => API.delete(`/patients/${id}`),
  getHistory: (id) => API.get(`/patients/${id}/history`)
};

// ==================== APPOINTMENT SERVICES ==================== //
export const appointmentService = {
  getAppointments: (params) => API.get('/appointments', { params }),
  getAppointmentById: (id) => API.get(`/appointments/${id}`),
  getAvailableSlots: (doctorId, date) => API.get('/appointments/available-slots', { params: { doctorId, date } }),
  bookAppointment: (data) => API.post('/appointments', data),
  updateStatus: (id, statusData) => API.patch(`/appointments/${id}/status`, statusData),
  updateVitals: (id, vitalsData) => API.patch(`/appointments/${id}/vitals`, vitalsData),
  reschedule: (id, data) => API.put(`/appointments/${id}/reschedule`, data),
  deleteAppointment: (id) => API.delete(`/appointments/${id}`)
};


// ==================== LAB SERVICES ==================== //
export const labService = {
  getDashboardStats: () => API.get('/lab/dashboard-stats'),
  getEligibleSpecialists: (params) => API.get('/lab/specialists', { params }),
  getTests: (params) => API.get('/lab/tests', { params }),
  getTestById: (id) => API.get(`/lab/tests/${id}`),
  createTest: (testData) => API.post('/lab/tests', testData),
  updateTest: (id, testData) => API.put(`/lab/tests/${id}`, testData),
  toggleTestStatus: (id) => API.patch(`/lab/tests/${id}/toggle-status`),
  deleteTest: (id) => API.delete(`/lab/tests/${id}`),
  getRequests: (params) => API.get('/lab/requests', { params }),
  getRequestById: (id) => API.get(`/lab/requests/${id}`),
  createRequest: (requestData) => API.post('/lab/requests', requestData),
  updateRequestStatus: (id, statusData) => API.patch(`/lab/requests/${id}/status`, statusData),
  deleteRequest: (id) => API.delete(`/lab/requests/${id}`),
  recordResult: (formData) => {
    return API.post('/lab/results', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  reviewAndReleaseResult: (requestId, data) => API.patch(`/lab/results/${requestId}/review`, data),
  getResult: (requestId) => API.get(`/lab/results/${requestId}`),
  downloadReportFile: (requestId) =>
    API.get(`/lab/reports/${requestId}/download`, {
      responseType: 'blob'
    })
};

// ==================== PRESCRIPTION SERVICES ==================== //
export const prescriptionService = {
  getPrescriptions: (params) => API.get('/prescriptions', { params }),
  getPrescriptionById: (id) => API.get(`/prescriptions/${id}`),
  createPrescription: (data) => API.post('/prescriptions', data)
};

// ==================== MEDICAL RECORD SERVICES ==================== //
export const medicalRecordService = {
  getRecords: (params) => API.get('/medical-records', { params }),
  getRecordById: (id) => API.get(`/medical-records/${id}`),
  createRecord: (data) => API.post('/medical-records', data)
};

// ==================== REPORTS & DASHBOARD ==================== //
export const reportService = {
  getAdminDashboard: () => API.get('/reports/admin-dashboard'),
  getSummary: (params) => API.get('/reports/summary', { params }),
  getAuditLogs: (params) => API.get('/reports/audit-logs', { params }),
  getSuperAdminAnalytics: () => API.get('/reports/superadmin-analytics')
};

// ==================== BED SERVICES ==================== //
export const bedService = {
  getBeds: (params) => API.get('/beds', { params }),
  getDepartmentBedSummary: () => API.get('/beds/summary'),
  getNextBedNumber: (params) => API.get('/beds/next-number', { params }),
  createBed: (data) => API.post('/beds', data),
  updateBed: (id, data) => API.put(`/beds/${id}`, data),
  updateStatus: (id, statusData) => API.patch(`/beds/${id}/status`, statusData),
  deleteBed: (id) => API.delete(`/beds/${id}`),
  checkIn: (id, data) => API.post(`/beds/${id}/check-in`, data),
  transfer: (id, data) => API.post(`/beds/${id}/transfer`, data),
  getDischargeContext: (id) => API.get(`/beds/${id}/discharge-context`),
  checkOut: (id, data) => API.post(`/beds/${id}/check-out`, data),
  getHistory: (id) => API.get(`/beds/${id}/history`),
  getActiveAdmissions: () => API.get('/beds/admissions/active')
};

// ==================== HOSPITAL SETTINGS ==================== //
export const settingService = {
  getSettings: () => API.get('/settings'),
  updateSettings: (settingsData) => API.put('/settings', settingsData),
  getBranches: () => API.get('/settings/branches'),
  createBranch: (data) => API.post('/settings/branches', data),
  updateBranch: (id, data) => API.patch(`/settings/branches/${id}`, data),
  deleteBranch: (id) => API.delete(`/settings/branches/${id}`)
};

// ==================== QUOTA REQUEST SERVICES ==================== //
export const quotaRequestService = {
  createRequest: (data) => API.post('/quota-requests', data),
  getRequests: (params) => API.get('/quota-requests', { params }),
  reviewRequest: (id, data) => API.patch(`/quota-requests/${id}/review`, data)
};

export const emergencyService = {
  getCases: (params) => API.get('/emergency', { params }),
  createCase: (data) => API.post('/emergency', data),
  updateCase: (id, data) => API.patch(`/emergency/${id}`, data),
  deleteCase: (id) => API.delete(`/emergency/${id}`)
};

export const radiologyService = {
  getTests: (params) => API.get('/radiology/tests', { params }),
  createTest: (data) => API.post('/radiology/tests', data),
  updateTest: (id, data) => API.put(`/radiology/tests/${id}`, data),
  toggleTestStatus: (id) => API.patch(`/radiology/tests/${id}/toggle`),
  deleteTest: (id) => API.delete(`/radiology/tests/${id}`),
  getOrders: (params) => API.get('/radiology', { params }),
  createOrder: (data) => API.post('/radiology', data),
  updateOrder: (id, data) => API.patch(`/radiology/${id}`, data),
  uploadReport: (id, formData) =>
    API.post(`/radiology/${id}/upload-report`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  deleteOrder: (id) => API.delete(`/radiology/${id}`)
};

export const otService = {
  getSurgeries: (params) => API.get('/ot', { params }),
  createSurgery: (data) => API.post('/ot', data),
  updateSurgery: (id, data) => API.patch(`/ot/${id}`, data),
  deleteSurgery: (id) => API.delete(`/ot/${id}`)
};

export const billingService = {
  getInvoices: (params) => API.get('/billing', { params }),
  getPatientCharges: (patientId) => API.get(`/billing/patient-charges/${patientId}`),
  createInvoice: (data) => API.post('/billing', data),
  updateInvoice: (id, data) => API.patch(`/billing/${id}`, data),
  recordPayment: (id, data) => API.post(`/billing/${id}/payment`, data),
  refundInvoice: (id, data) => API.post(`/billing/${id}/refund`, data),
  deleteInvoice: (id) => API.delete(`/billing/${id}`)
};

export const accountsService = {
  getEntries: (params) => API.get('/accounts', { params }),
  createEntry: (data) => API.post('/accounts', data),
  updateEntry: (id, data) => API.patch(`/accounts/${id}`, data),
  deleteEntry: (id) => API.delete(`/accounts/${id}`)
};

export const insuranceService = {
  getClaims: (params) => API.get('/insurance', { params }),
  createClaim: (data) => API.post('/insurance', data),
  updateClaim: (id, data) => API.patch(`/insurance/${id}`, data),
  deleteClaim: (id) => API.delete(`/insurance/${id}`)
};

export const nursingService = {
  getNotes: (params) => API.get('/nursing', { params }),
  createNote: (data) => API.post('/nursing', data),
  updateNote: (id, data) => API.patch(`/nursing/${id}`, data),
  getMyAssignments: (params) => API.get('/nursing/assignments', { params }),
  getDutyRoster: (params) => API.get('/nursing/roster', { params }),
  createDutyRoster: (data) => API.post('/nursing/roster', data),
  updateDutyRoster: (id, data) => API.patch(`/nursing/roster/${id}`, data),
  deleteDutyRoster: (id) => API.delete(`/nursing/roster/${id}`),
  deleteNote: (id) => API.delete(`/nursing/${id}`)
};

export const bloodBankService = {
  getUnits: (params) => API.get('/blood-bank', { params }),
  getDonors: (params) => API.get('/blood-bank/donors', { params }),
  createUnit: (data) => API.post('/blood-bank', data),
  updateUnit: (id, data) => API.patch(`/blood-bank/${id}`, data),
  deleteUnit: (id) => API.delete(`/blood-bank/${id}`)
};

export const ambulanceService = {
  getVehicles: (params) => API.get('/ambulance/vehicles', { params }),
  createVehicle: (data) => API.post('/ambulance/vehicles', data),
  updateVehicle: (id, data) => API.put(`/ambulance/vehicles/${id}`, data),
  updateDriverVehicleStatus: (id, data) => API.patch(`/ambulance/vehicles/${id}/driver-status`, data),
  deleteVehicle: (id) => API.delete(`/ambulance/vehicles/${id}`),
  getTrips: (params) => API.get('/ambulance', { params }),
  createTrip: (data) => API.post('/ambulance', data),
  updateTrip: (id, data) => API.patch(`/ambulance/${id}`, data),
  deleteTrip: (id) => API.delete(`/ambulance/${id}`)
};

export const inventoryService = {
  getItems: (params) => API.get('/inventory', { params }),
  getTransactions: (params) => API.get('/inventory/transactions', { params }),
  createItem: (data) => API.post('/inventory', data),
  updateItem: (id, data) => API.patch(`/inventory/${id}`, data),
  recordTransaction: (id, data) => API.post(`/inventory/${id}/transaction`, data),
  deleteItem: (id) => API.delete(`/inventory/${id}`)
};

export const hrService = {
  getEmployees: (params) => API.get('/hr', { params }),
  createEmployee: (data) => API.post('/hr', data),
  updateEmployee: (id, data) => API.patch(`/hr/${id}`, data),
  deleteEmployee: (id) => API.delete(`/hr/${id}`),
  getAttendance: (params) => API.get('/hr/attendance', { params }),
  recordAttendance: (data) => API.post('/hr/attendance', data),
  getLeaves: (params) => API.get('/hr/leaves', { params }),
  createLeave: (data) => API.post('/hr/leaves', data),
  reviewLeave: (id, data) => API.patch(`/hr/leaves/${id}/review`, data),
  getPayroll: (params) => API.get('/hr/payroll', { params }),
  generatePayroll: (data) => API.post('/hr/payroll/generate', data),
  updatePayroll: (id, data) => API.patch(`/hr/payroll/${id}`, data)
};

export const notificationService = {
  getSent: (params) => API.get('/notifications/sent', { params }),
  getMy: (params) => API.get('/notifications/my', { params }),
  sendNotification: (data) => API.post('/notifications', data),
  markRead: (id) => API.patch(`/notifications/${id}/read`),
  markAllRead: () => API.patch('/notifications/read-all'),
  registerFcmToken: (data) => API.post('/notifications/fcm-token', data),
  removeFcmToken: (data) => API.delete('/notifications/fcm-token', { data }),
  deleteNotification: (id) => API.delete(`/notifications/${id}`)
};

// ==================== CERTIFICATES & PATIENT DOCUMENTS ==================== //
export const certificateService = {
  getCertificates: (params) => API.get('/certificates', { params }),
  getCertificateById: (id) => API.get(`/certificates/${id}`),
  createCertificate: (data) => API.post('/certificates', data),
  updateCertificate: (id, data) => API.put(`/certificates/${id}`, data),
  deleteCertificate: (id) => API.delete(`/certificates/${id}`),
  getDocuments: (params) => API.get('/certificates/documents', { params }),
  uploadDocument: (formData) =>
    API.post('/certificates/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  downloadDocument: (id) =>
    API.get(`/certificates/documents/${id}/download`, {
      responseType: 'blob'
    }),
  deleteDocument: (id) => API.delete(`/certificates/documents/${id}`)
};

export default API;
