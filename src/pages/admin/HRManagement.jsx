import { useCallback, useEffect, useState } from 'react';
import { hrService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
// import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
// import SearchableSelect from '../../components/common/SearchableSelect';
import { IoAddOutline } from 'react-icons/io5';

/* Temporarily disabled: Attendance, Leave Requests & Payroll helpers
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const currentMonth = () => today().slice(0, 7);
const emptyLeave = { employeeId: '', leaveType: 'Casual', startDate: today(), endDate: today(), reason: '' };
const timeFromAttendance = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-IN', {
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};
*/
const emptyEmployee = { name: '', designation: '', department: 'General', phone: '', salary: '' };

const HRManagement = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('employees');
  const [employees, setEmployees] = useState([]);
  // const [attendance, setAttendance] = useState([]);
  // const [leaves, setLeaves] = useState([]);
  // const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  // const [attendanceDate, setAttendanceDate] = useState(today());
  // const [payrollMonth, setPayrollMonth] = useState(currentMonth());
  const [isEmployeeOpen, setIsEmployeeOpen] = useState(false);
  // const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  // const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  // const [payrollToAdjust, setPayrollToAdjust] = useState(null);
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee);
  // const [attendanceForm, setAttendanceForm] = useState({ employeeId: '', date: today(), status: 'Present', checkIn: '', checkOut: '', notes: '' });
  // const [leaveForm, setLeaveForm] = useState(emptyLeave);
  // const [payrollForm, setPayrollForm] = useState({ bonus: '', deductions: '' });

  const loadEmployees = useCallback(async () => {
    const res = await hrService.getEmployees();
    setEmployees(res.data?.employees || []);
  }, []);

  /* Temporarily disabled: Attendance, Leave Requests & Payroll loaders
  const loadAttendance = useCallback(async () => {
    if (!attendanceDate) return;
    const res = await hrService.getAttendance({ date: attendanceDate });
    setAttendance(res.data?.attendance || []);
  }, [attendanceDate]);

  const loadLeaves = useCallback(async () => {
    const res = await hrService.getLeaves();
    setLeaves(res.data?.leaves || []);
  }, []);

  const loadPayroll = useCallback(async () => {
    if (!payrollMonth) return;
    const res = await hrService.getPayroll({ month: payrollMonth });
    setPayroll(res.data?.payroll || []);
  }, [payrollMonth]);
  */

  const refresh = useCallback(async () => {
    try {
      await loadEmployees();
      // await Promise.all([loadEmployees(), loadAttendance(), loadLeaves(), loadPayroll()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load HR data.');
    } finally {
      setLoading(false);
    }
  }, [loadEmployees, toast]);

  // The request updates state only after its async responses arrive.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh(); }, [refresh]);

  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await hrService.createEmployee(employeeForm);
      toast.success('Employee added.');
      setEmployeeForm(emptyEmployee);
      setIsEmployeeOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    try {
      await hrService.deleteEmployee(employeeId);
      toast.success('Employee and related HR records removed.');
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete employee.');
    }
  };

  /* Temporarily disabled: Attendance, Leave Requests & Payroll handlers
  const handleAttendance = async (event) => {
    event.preventDefault();
    if (attendanceForm.checkIn && attendanceForm.checkOut) {
      const [inHour, inMinute] = attendanceForm.checkIn.split(':').map(Number);
      const [outHour, outMinute] = attendanceForm.checkOut.split(':').map(Number);
      const inMinutes = (inHour * 60) + inMinute;
      const outMinutes = (outHour * 60) + outMinute;
      if (outMinutes <= inMinutes) {
        toast.error('Check-out time must be later than check-in time.');
        return;
      }
    }
    try {
      await hrService.recordAttendance(attendanceForm);
      toast.success('Attendance saved.');
      setIsAttendanceOpen(false);
      setAttendanceForm({ employeeId: '', date: attendanceDate, status: 'Present', checkIn: '', checkOut: '', notes: '' });
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance.');
    }
  };

  const handleCreateLeave = async (event) => {
    event.preventDefault();
    try {
      await hrService.createLeave(leaveForm);
      toast.success('Leave request submitted.');
      setLeaveForm({ ...emptyLeave, startDate: today(), endDate: today() });
      setIsLeaveOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit leave.');
    }
  };

  const handleReviewLeave = async (leaveId, status) => {
    try {
      await hrService.reviewLeave(leaveId, { status });
      toast.success(`Leave ${status.toLowerCase()}.`);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review leave.');
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      const res = await hrService.generatePayroll({ month: payrollMonth });
      toast.success(res.data?.message || 'Payroll generated.');
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate payroll.');
    }
  };

  const handleAdjustPayroll = async (event) => {
    event.preventDefault();
    try {
      await hrService.updatePayroll(payrollToAdjust._id, {
        action: 'adjust',
        bonus: Number(payrollForm.bonus || 0),
        deductions: Number(payrollForm.deductions || 0)
      });
      toast.success('Payroll adjusted.');
      setPayrollToAdjust(null);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to adjust payroll.');
    }
  };

  const handlePayPayroll = async (record) => {
    try {
      await hrService.updatePayroll(record._id, { action: 'pay' });
      toast.success(`Salary paid to ${record.employeeName}.`);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark payroll paid.');
    }
  };

  const employeeOptions = employees.map((employee) => ({
    value: employee._id,
    label: `${employee.name} · ${employee.empCode} · ${employee.designation}`
  }));
  const attendanceMap = new Map(attendance.map((entry) => [entry.employee, entry]));
  const attendanceRows = employees.map((employee) => ({
    ...employee,
    dailyAttendance: attendanceMap.get(employee._id)
  }));
  */

  const employeeColumns = [
    { header: 'Employee ID', render: (employee) => <strong style={{ fontFamily: 'monospace' }}>{employee.empCode}</strong> },
    { header: 'Name & Role', render: (employee) => <div><strong>{employee.name}</strong><div className="small text-secondary">{employee.designation} · {employee.department}</div></div> },
    { header: 'Phone', render: (employee) => employee.phone || '—' },
    { header: 'Monthly Salary', render: (employee) => <strong>₹{employee.salary?.toLocaleString('en-IN')}</strong> },
    { header: 'Actions', align: 'right', render: (employee) => <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDeleteEmployee(employee._id)} /> }
  ];

  /* Temporarily disabled: Attendance, Leave Requests & Payroll columns
  const attendanceColumns = [
    { header: 'Employee', render: (employee) => <div><strong>{employee.name}</strong><div className="small text-secondary">{employee.empCode} · {employee.designation}</div></div> },
    { header: 'Attendance', render: (employee) => employee.dailyAttendance ? <StatusBadge status={employee.dailyAttendance.status} /> : <span className="text-secondary">Not marked</span> },
    { header: 'Check In', render: (employee) => timeFromAttendance(employee.dailyAttendance?.checkIn) },
    { header: 'Check Out', render: (employee) => timeFromAttendance(employee.dailyAttendance?.checkOut) }
  ];

  const leaveColumns = [
    { header: 'Employee', render: (leave) => <div><strong>{leave.employeeName}</strong><div className="small text-secondary">{leave.leaveType} Leave</div></div> },
    { header: 'Dates', render: (leave) => `${new Date(leave.startDate).toLocaleDateString('en-IN')} – ${new Date(leave.endDate).toLocaleDateString('en-IN')}` },
    { header: 'Reason', render: (leave) => leave.reason },
    { header: 'Status', render: (leave) => <StatusBadge status={leave.status} /> },
    { header: 'Review', align: 'right', render: (leave) => leave.status === 'Pending' ? <div className="d-flex justify-content-end gap-2"><button className="btn btn-sm btn-success" onClick={() => handleReviewLeave(leave._id, 'Approved')}>Approve</button><button className="btn btn-sm btn-outline-danger" onClick={() => handleReviewLeave(leave._id, 'Rejected')}>Reject</button></div> : '—' }
  ];

  const payrollColumns = [
    { header: 'Employee', render: (record) => <div><strong>{record.employeeName}</strong><div className="small text-secondary">{record.month}</div></div> },
    { header: 'Basic', render: (record) => `₹${record.basicSalary.toLocaleString('en-IN')}` },
    { header: 'Bonus', render: (record) => `₹${record.bonus.toLocaleString('en-IN')}` },
    { header: 'Deductions', render: (record) => `₹${record.deductions.toLocaleString('en-IN')}` },
    { header: 'Net Pay', render: (record) => <strong>₹{record.netPay.toLocaleString('en-IN')}</strong> },
    { header: 'Status', render: (record) => <StatusBadge status={record.status} /> },
    { header: 'Actions', align: 'right', render: (record) => record.status === 'Paid' ? 'Paid' : <div className="d-flex justify-content-end gap-2"><button className="btn btn-sm btn-outline-primary" onClick={() => { setPayrollToAdjust(record); setPayrollForm({ bonus: String(record.bonus), deductions: String(record.deductions) }); }}>Adjust</button><button className="btn btn-sm btn-success" onClick={() => handlePayPayroll(record)}>Mark Paid</button></div> }
  ];
  */

  const tabs = [
    ['employees', 'Employees']
    // ['attendance', 'Attendance'],
    // ['leaves', 'Leave Requests'],
    // ['payroll', 'Payroll']
  ];

  return (
    <div>
      <PageHeader
        title="HR Management"
        subtitle="Manage hospital employees and staff directory"
        // subtitle="Manage employees, daily attendance, leave approvals and monthly payroll"
      />
      <div className="d-flex flex-wrap gap-2 mb-3">
        {tabs.map(([key, label]) => <button key={key} type="button" className={activeTab === key ? 'btn-primary-custom' : 'btn-secondary-custom'} onClick={() => setActiveTab(key)}>{label}</button>)}
      </div>

      {activeTab === 'employees' && <GlassCard>
        <div className="d-flex justify-content-end mb-3"><button onClick={() => setIsEmployeeOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Add Employee</button></div>
        <DataTable columns={employeeColumns} data={employees} loading={loading} emptyMessage="No employees found. Add an employee to get started." />
      </GlassCard>}

      {/* Temporarily disabled: Attendance, Leave Requests & Payroll tabs
      {activeTab === 'attendance' && <GlassCard>
        <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <input type="date" className="form-control-custom" style={{ maxWidth: 220 }} value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} />
          <button type="button" className="btn-primary-custom" onClick={() => { setAttendanceForm({ employeeId: '', date: attendanceDate, status: 'Present', checkIn: '', checkOut: '', notes: '' }); setIsAttendanceOpen(true); }}>Mark Attendance</button>
        </div>
        <DataTable columns={attendanceColumns} data={attendanceRows} loading={loading} emptyMessage="No employees available." />
      </GlassCard>}

      {activeTab === 'leaves' && <GlassCard>
        <div className="d-flex justify-content-end mb-3"><button type="button" className="btn-primary-custom" onClick={() => setIsLeaveOpen(true)}>Add Leave Request</button></div>
        <DataTable columns={leaveColumns} data={leaves} loading={loading} emptyMessage="No leave requests found." />
      </GlassCard>}

      {activeTab === 'payroll' && <GlassCard>
        <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <input type="month" className="form-control-custom" style={{ maxWidth: 220 }} value={payrollMonth} onChange={(event) => setPayrollMonth(event.target.value)} />
          <button type="button" className="btn-primary-custom" onClick={handleGeneratePayroll} disabled={!employees.length}>Generate Monthly Payroll</button>
        </div>
        <DataTable columns={payrollColumns} data={payroll} loading={loading} emptyMessage="No payroll for this month. Generate payroll to create salary records." />
      </GlassCard>}
      */}

      <Modal isOpen={isEmployeeOpen} onClose={() => setIsEmployeeOpen(false)} title="Add Employee" maxWidth="560px">
        <form onSubmit={handleCreateEmployee}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label-custom">Full Name *</label><input required maxLength={100} className="form-control-custom" value={employeeForm.name} onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Designation *</label><input required maxLength={100} className="form-control-custom" value={employeeForm.designation} onChange={(event) => setEmployeeForm({ ...employeeForm, designation: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Department</label><input maxLength={100} className="form-control-custom" value={employeeForm.department} onChange={(event) => setEmployeeForm({ ...employeeForm, department: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Phone</label><input type="tel" maxLength={30} className="form-control-custom" value={employeeForm.phone} onChange={(event) => setEmployeeForm({ ...employeeForm, phone: event.target.value })} /></div>
            <div className="col-12"><label className="form-label-custom">Monthly Salary (₹) *</label><input type="number" min="0" step="0.01" required className="form-control-custom" value={employeeForm.salary} onChange={(event) => setEmployeeForm({ ...employeeForm, salary: event.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" disabled={submitting} className="btn-secondary-custom" onClick={() => setIsEmployeeOpen(false)}>Cancel</button><button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Employee'}</button></div>
        </form>
      </Modal>

      {/* Temporarily disabled: Attendance, Leave Requests & Payroll modals
      <Modal isOpen={isAttendanceOpen} onClose={() => setIsAttendanceOpen(false)} title="Record Daily Attendance" maxWidth="560px">
        <form onSubmit={handleAttendance}>
          <div className="row g-3">
            <div className="col-12"><label className="form-label-custom">Employee *</label><SearchableSelect required value={attendanceForm.employeeId} onChange={(event) => setAttendanceForm({ ...attendanceForm, employeeId: event.target.value })} options={employeeOptions} placeholder="Search employee" getOptionValue={(option) => option.value} getOptionLabel={(option) => option.label} /></div>
            <div className="col-md-6"><label className="form-label-custom">Date *</label><input required type="date" className="form-control-custom" value={attendanceForm.date} onChange={(event) => setAttendanceForm({ ...attendanceForm, date: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Status *</label><select className="form-select-custom" value={attendanceForm.status} onChange={(event) => setAttendanceForm({ ...attendanceForm, status: event.target.value })}><option>Present</option><option>Absent</option><option>On Leave</option></select></div>
            <div className="col-md-6"><label className="form-label-custom">Check In</label><input type="time" className="form-control-custom" value={attendanceForm.checkIn} onChange={(event) => setAttendanceForm({ ...attendanceForm, checkIn: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Check Out</label><input type="time" className="form-control-custom" value={attendanceForm.checkOut} onChange={(event) => setAttendanceForm({ ...attendanceForm, checkOut: event.target.value })} /></div>
            <div className="col-12"><label className="form-label-custom">Notes</label><input maxLength={500} className="form-control-custom" value={attendanceForm.notes} onChange={(event) => setAttendanceForm({ ...attendanceForm, notes: event.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" className="btn-secondary-custom" onClick={() => setIsAttendanceOpen(false)}>Cancel</button><button className="btn-primary-custom">Save Attendance</button></div>
        </form>
      </Modal>

      <Modal isOpen={isLeaveOpen} onClose={() => setIsLeaveOpen(false)} title="Create Leave Request" maxWidth="560px">
        <form onSubmit={handleCreateLeave}>
          <div className="row g-3">
            <div className="col-12"><label className="form-label-custom">Employee *</label><SearchableSelect required value={leaveForm.employeeId} onChange={(event) => setLeaveForm({ ...leaveForm, employeeId: event.target.value })} options={employeeOptions} placeholder="Search employee" getOptionValue={(option) => option.value} getOptionLabel={(option) => option.label} /></div>
            <div className="col-12"><label className="form-label-custom">Leave Type *</label><select className="form-select-custom" value={leaveForm.leaveType} onChange={(event) => setLeaveForm({ ...leaveForm, leaveType: event.target.value })}><option>Casual</option><option>Sick</option><option>Annual</option><option>Unpaid</option><option>Other</option></select></div>
            <div className="col-md-6"><label className="form-label-custom">Start Date *</label><input required type="date" className="form-control-custom" value={leaveForm.startDate} onChange={(event) => setLeaveForm({ ...leaveForm, startDate: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">End Date *</label><input required type="date" min={leaveForm.startDate} className="form-control-custom" value={leaveForm.endDate} onChange={(event) => setLeaveForm({ ...leaveForm, endDate: event.target.value })} /></div>
            <div className="col-12"><label className="form-label-custom">Reason *</label><textarea required minLength={3} maxLength={1000} rows={3} className="form-control-custom" value={leaveForm.reason} onChange={(event) => setLeaveForm({ ...leaveForm, reason: event.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" className="btn-secondary-custom" onClick={() => setIsLeaveOpen(false)}>Cancel</button><button className="btn-primary-custom">Submit Request</button></div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(payrollToAdjust)} onClose={() => setPayrollToAdjust(null)} title={`Adjust Payroll${payrollToAdjust ? ` · ${payrollToAdjust.employeeName}` : ''}`} maxWidth="480px">
        <form onSubmit={handleAdjustPayroll}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label-custom">Bonus (₹)</label><input required min="0" step="0.01" type="number" className="form-control-custom" value={payrollForm.bonus} onChange={(event) => setPayrollForm({ ...payrollForm, bonus: event.target.value })} /></div>
            <div className="col-md-6"><label className="form-label-custom">Deductions (₹)</label><input required min="0" step="0.01" type="number" className="form-control-custom" value={payrollForm.deductions} onChange={(event) => setPayrollForm({ ...payrollForm, deductions: event.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" className="btn-secondary-custom" onClick={() => setPayrollToAdjust(null)}>Cancel</button><button className="btn-primary-custom">Save Adjustment</button></div>
        </form>
      </Modal>
      */}
    </div>
  );
};

export default HRManagement;
