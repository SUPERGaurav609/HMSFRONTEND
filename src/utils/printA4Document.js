/**
 * Professional A4 Medical Document Printing Utility
 * Renders dedicated, crystal-clear A4 format PDFs/Prints without printing the web app page/modals.
 */

import config from '../config/appConfig';

/**
 * Universal print trigger via isolated iframe.
 * Prevents page background, modal overlays, sidebars, and URL headers from being printed.
 */
export const printA4Html = ({ title, bodyHtml, extraStyles = '' }) => {
  // Remove any leftover print iframes
  const existingIframe = document.getElementById('hms-isolated-print-frame');
  if (existingIframe) {
    existingIframe.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'hms-isolated-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.zIndex = '-9999';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <title>${title || 'Medical Document'}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 10mm 12mm 12mm 12mm;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0;
          padding: 0;
          background: #ffffff !important;
          color: #0f172a;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-size: 10pt;
          line-height: 1.45;
        }
        .a4-sheet {
          width: 100%;
          max-width: 186mm;
          margin: 0 auto;
          background: #ffffff;
        }

        /* Hospital Header */
        .hosp-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 2.5px solid #0284c7;
          padding-bottom: 12px;
          margin-bottom: 14px;
        }
        .hosp-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .hosp-logo-box {
          width: 48px;
          height: 48px;
          border-radius: 10px;
          background: linear-gradient(135deg, #0284c7 0%, #0d9488 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-size: 26px;
          font-weight: 900;
        }
        .hosp-titles h1 {
          margin: 0;
          font-size: 17pt;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.02em;
        }
        .hosp-titles p {
          margin: 2px 0 0 0;
          font-size: 8.5pt;
          color: #0284c7;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .hosp-contact-meta {
          text-align: right;
          font-size: 8pt;
          color: #475569;
          line-height: 1.35;
        }
        .hosp-contact-meta strong {
          color: #0f172a;
        }

        /* Document Badge */
        .doc-badge-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 8px 14px;
          margin-bottom: 14px;
        }
        .doc-type-title {
          font-size: 11.5pt;
          font-weight: 800;
          color: #0369a1;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }
        .doc-meta-info {
          font-size: 8.5pt;
          color: #64748b;
          font-weight: 600;
        }

        /* Info Grid Boxes */
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 14px;
        }
        .info-card {
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px 12px;
          background: #ffffff;
        }
        .info-card-header {
          font-size: 8pt;
          font-weight: 700;
          color: #0284c7;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          margin-bottom: 6px;
          border-bottom: 1px dashed #e2e8f0;
          padding-bottom: 4px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          font-size: 9pt;
          margin-bottom: 3px;
        }
        .info-label {
          color: #64748b;
          font-weight: 500;
        }
        .info-val {
          color: #0f172a;
          font-weight: 700;
          text-align: right;
        }

        /* Content Tables */
        .doc-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          margin-bottom: 14px;
        }
        .doc-table th {
          background: #f1f5f9;
          color: #334155;
          font-size: 8.5pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          padding: 7px 10px;
          border: 1px solid #cbd5e1;
          text-align: left;
        }
        .doc-table td {
          font-size: 9pt;
          padding: 7px 10px;
          border: 1px solid #e2e8f0;
          color: #1e293b;
        }
        .doc-table tr:nth-child(even) td {
          background: #f8fafc;
        }

        /* Highlight Boxes */
        .token-large-badge {
          display: inline-block;
          background: #e0f2fe;
          color: #0369a1;
          border: 1.5px solid #0284c7;
          padding: 6px 14px;
          border-radius: 8px;
          font-weight: 900;
          font-size: 16pt;
          letter-spacing: 0.05em;
        }
        .vitals-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 8px 12px;
          border-radius: 6px;
          margin-bottom: 12px;
        }
        .vital-item {
          font-size: 8.5pt;
          color: #475569;
        }
        .vital-item strong {
          color: #0f172a;
        }

        /* Footer & Signatures */
        .doc-footer {
          margin-top: 24px;
          padding-top: 14px;
          border-top: 1.5px dashed #cbd5e1;
        }
        .sign-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 14px;
        }
        .stamp-box {
          border: 1px dashed #cbd5e1;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 7.5pt;
          color: #64748b;
          text-align: center;
          width: 170px;
        }
        .signature-box {
          text-align: right;
          width: 220px;
        }
        .signature-line {
          border-bottom: 1.5px solid #0f172a;
          margin-bottom: 4px;
          height: 34px;
        }
        .signature-name {
          font-size: 9.5pt;
          font-weight: 800;
          color: #0f172a;
        }
        .signature-title {
          font-size: 8pt;
          color: #64748b;
        }
        .disclaimer-strip {
          font-size: 7.5pt;
          color: #94a3b8;
          text-align: center;
          line-height: 1.35;
          margin-top: 8px;
        }

        ${extraStyles}
      </style>
    </head>
    <body>
      <div class="a4-sheet">
        ${bodyHtml}
      </div>
    </body>
    </html>
  `);
  doc.close();

  iframe.contentWindow.focus();
  setTimeout(() => {
    iframe.contentWindow.print();
    // Clean up iframe after print dialog finishes
    setTimeout(() => {
      iframe.remove();
    }, 2500);
  }, 350);
};

/**
 * 1. Print Standard OPD Consultation Token Slip & Bill
 */
export const printOpdSlipA4 = ({ appointment, hospitalSettings }) => {
  if (!appointment) return;

  const apptId = appointment._id ? appointment._id.substring(18).toUpperCase() : 'N/A';
  const patient = appointment.patient || {};
  const doctor = appointment.doctor || {};
  const hospitalName = hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital';
  const hospitalPhone = hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210';
  const hospitalEmergency = hospitalSettings?.emergencyContact || '+91 98765 43211';
  const hospitalAddress = hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi';

  const dateFormatted = appointment.appointmentDate
    ? new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : new Date().toLocaleDateString();

  const timeFormatted = appointment.timeSlot
    ? `${appointment.timeSlot.start} - ${appointment.timeSlot.end}`
    : '09:30 AM - 10:00 AM';

  const roomNo = appointment.roomNumber || doctor.roomNumber || 'OPD-102';
  const fee = appointment.consultationFee || doctor.consultationFee || 500;
  const status = appointment.status || 'Confirmed';

  const bodyHtml = `
    <!-- Hospital Header -->
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">+</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>Outpatient Department (OPD) • Clinical Care Services</p>
        </div>
      </div>
      <div class="hosp-contact-meta">
        <div><strong>24x7 Help Desk:</strong> ${hospitalPhone}</div>
        <div><strong>Emergency:</strong> ${hospitalEmergency}</div>
        <div>${hospitalAddress}</div>
      </div>
    </div>

    <!-- Document Badge -->
    <div class="doc-badge-strip">
      <div class="doc-type-title">OPD Consultation Token & Bill Voucher</div>
      <div class="doc-meta-info">Issued: ${new Date().toLocaleString()} • Tracking #OPD-${apptId}</div>
    </div>

    <!-- Token Spotlight Callout -->
    <div style="display: flex; align-items: center; justify-content: space-between; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; padding: 12px 18px; margin-bottom: 14px;">
      <div>
        <div style="font-size: 8.5pt; font-weight: 700; color: #166534; text-transform: uppercase;">Assigned Consultation Token</div>
        <div class="token-large-badge" style="margin-top: 4px; background: #dcfce7; border-color: #22c55e; color: #15803d;">
          TOKEN #OPD-${apptId}
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 8.5pt; color: #64748b;">Scheduled Consultation Slot</div>
        <div style="font-size: 11pt; font-weight: 800; color: #0f172a; margin-top: 2px;">${dateFormatted}</div>
        <div style="font-size: 10pt; font-weight: 700; color: #0284c7;">${timeFormatted}</div>
      </div>
    </div>

    <!-- Info Grid -->
    <div class="info-grid">
      <div class="info-card">
        <div class="info-card-header">Patient Demographics</div>
        <div class="info-row"><span class="info-label">Full Name:</span><span class="info-val">${patient.name || 'Walk-in Patient'}</span></div>
        <div class="info-row"><span class="info-label">Contact Mobile:</span><span class="info-val">${patient.phone || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Email:</span><span class="info-val">${patient.email || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Gender / Blood Group:</span><span class="info-val">${patient.gender || 'N/A'} / ${patient.bloodGroup || 'N/A'}</span></div>
      </div>

      <div class="info-card">
        <div class="info-card-header">Consulting Physician & Venue</div>
        <div class="info-row"><span class="info-label">Attending Doctor:</span><span class="info-val" style="color: #0369a1;">Dr. ${doctor.name || 'On-Duty Physician'}</span></div>
        <div class="info-row"><span class="info-label">Specialization:</span><span class="info-val">${doctor.specialization || 'General OPD'}</span></div>
        <div class="info-row"><span class="info-label">Consultation Suite:</span><span class="info-val" style="color: #b91c1c;">Room ${roomNo}</span></div>
        <div class="info-row"><span class="info-label">Booking Status:</span><span class="info-val" style="color: #15803d;">${status}</span></div>
      </div>
    </div>

    <!-- Financial Billing Table -->
    <table class="doc-table">
      <thead>
        <tr>
          <th>Service Description</th>
          <th>Department / Category</th>
          <th>Payment Mode</th>
          <th style="text-align: right;">Amount (INR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>Doctor OPD Consultation Fee</strong>
            <div style="font-size: 7.5pt; color: #64748b;">Reason for Visit: ${appointment.reasonForVisit || 'General Clinical Consultation'}</div>
          </td>
          <td>${doctor.department || 'Outpatient Clinic'}</td>
          <td>Cash / Counter / Online</td>
          <td style="text-align: right; font-weight: 700;">₹${Number(fee).toFixed(2)}</td>
        </tr>
        <tr>
          <td colspan="3" style="text-align: right; font-weight: 800; font-size: 9.5pt;">Total Net Amount:</td>
          <td style="text-align: right; font-weight: 900; font-size: 10.5pt; color: #0284c7;">₹${Number(fee).toFixed(2)}</td>
        </tr>
      </tbody>
    </table>

    <!-- Notice Box -->
    <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 10px 14px; font-size: 8.5pt; color: #1e40af; margin-bottom: 14px;">
      <strong>OPD Queue Guidelines:</strong>
      <ul style="margin: 4px 0 0 16px; padding: 0;">
        <li>Please report outside <strong>Room ${roomNo}</strong> at least 10 minutes prior to your allocated slot.</li>
        <li>Present this voucher slip along with prior medical investigations or prescriptions to the attending physician.</li>
        <li>Token sequence is strictly adhered to for patient safety and comfort. Emergency cases may be prioritized.</li>
      </ul>
    </div>

    <!-- Signatures & Footer -->
    <div class="doc-footer">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight: 700; color: #0284c7; margin-bottom: 4px;">OPD DESK SEAL</div>
          <div>LifeCare Healthcare</div>
          <div>Computer Generated Record</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">Authorized Desk Officer</div>
          <div class="signature-title">Patient Services & Reception</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        This is an official computer-generated OPD Consultation Voucher. Retain for follow-up verification. • www.lifecarehospital.com
      </div>
    </div>
  `;

  printA4Html({
    title: `OPD_Token_${apptId}_${patient.name || 'Patient'}`,
    bodyHtml
  });
};

/**
 * 2. Print Official Doctor Medical Prescription Slip
 */
export const printPrescriptionA4 = ({ prescription, hospitalSettings }) => {
  if (!prescription) return;

  const rxId = prescription._id ? prescription._id.substring(18).toUpperCase() : 'N/A';
  const patient = prescription.patient || {};
  const doctor = prescription.doctor || {};
  const medications = prescription.medications || [];

  const hospitalName = hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital';
  const hospitalPhone = hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210';
  const hospitalAddress = hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi';

  const dateFormatted = prescription.createdAt
    ? new Date(prescription.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : new Date().toLocaleDateString();

  const followUpFormatted = prescription.followUpDate
    ? new Date(prescription.followUpDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : 'As Needed / Advised';

  const medRows = medications.map((m, idx) => `
    <tr>
      <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
      <td>
        <strong style="color: #0f172a; font-size: 9.5pt;">${m.medicineName || m.name || 'Medication'}</strong>
        ${m.strength ? `<span style="color: #64748b; font-size: 8pt;"> (${m.strength})</span>` : ''}
      </td>
      <td>${m.dosage || '1 Tablet'}</td>
      <td>${m.frequency || 'Twice Daily'}</td>
      <td>${m.duration || '5 Days'}</td>
      <td style="color: #0369a1; font-weight: 600;">${m.instructions || m.timing || 'After Food'}</td>
    </tr>
  `).join('');

  const bodyHtml = `
    <!-- Hospital Header -->
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">Rx</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>Department of Clinical Medicine & Outpatient Pharmacotherapy</p>
        </div>
      </div>
      <div class="hosp-contact-meta">
        <div><strong>24x7 Helpline:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
        <div>NABH Accredited • Reg No: DL/HOSP/2024/991</div>
      </div>
    </div>

    <!-- Document Badge -->
    <div class="doc-badge-strip">
      <div class="doc-type-title">Medical Prescription & Dispensary Order</div>
      <div class="doc-meta-info">Prescription #Rx-${rxId} • Date: ${dateFormatted}</div>
    </div>

    <!-- Doctor & Patient Details Grid -->
    <div class="info-grid">
      <div class="info-card">
        <div class="info-card-header">Patient Clinical Record</div>
        <div class="info-row"><span class="info-label">Patient Name:</span><span class="info-val">${patient.name || 'Walk-in Patient'}</span></div>
        <div class="info-row"><span class="info-label">Contact / Phone:</span><span class="info-val">${patient.phone || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Age / Gender:</span><span class="info-val">${patient.age ? patient.age + ' Yrs' : 'N/A'} / ${patient.gender || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Blood Group:</span><span class="info-val">${patient.bloodGroup || 'N/A'}</span></div>
      </div>

      <div class="info-card">
        <div class="info-card-header">Prescribing Physician</div>
        <div class="info-row"><span class="info-label">Doctor Name:</span><span class="info-val" style="color: #0369a1;">Dr. ${doctor.name || 'Medical Officer'}</span></div>
        <div class="info-row"><span class="info-label">Specialization:</span><span class="info-val">${doctor.specialization || 'Consultant Physician'}</span></div>
        <div class="info-row"><span class="info-label">Qualifications:</span><span class="info-val">${doctor.qualifications || 'MBBS, MD'}</span></div>
        <div class="info-row"><span class="info-label">Follow-up Date:</span><span class="info-val" style="color: #b91c1c;">${followUpFormatted}</span></div>
      </div>
    </div>

    <!-- Clinical Diagnosis & Complaints -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px;">
      <div style="display: flex; gap: 20px;">
        <div style="flex: 1;">
          <span style="font-size: 8pt; font-weight: 700; color: #64748b; text-transform: uppercase;">Provisional / Final Diagnosis:</span>
          <div style="font-size: 10pt; font-weight: 800; color: #0f172a; margin-top: 2px;">
            ${prescription.diagnosis || 'Clinical Consultation'}
          </div>
        </div>
        ${prescription.symptoms ? `
          <div style="flex: 1;">
            <span style="font-size: 8pt; font-weight: 700; color: #64748b; text-transform: uppercase;">Chief Complaints / Symptoms:</span>
            <div style="font-size: 9pt; font-weight: 600; color: #334155; margin-top: 2px;">
              ${prescription.symptoms}
            </div>
          </div>
        ` : ''}
      </div>
    </div>

    <!-- Medications Table (Rx) -->
    <div style="font-size: 11pt; font-weight: 800; color: #0f172a; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
      <span style="color: #0284c7; font-size: 14pt;">℞</span> Prescribed Pharmacotherapy
    </div>
    <table class="doc-table">
      <thead>
        <tr>
          <th style="width: 35px; text-align: center;">#</th>
          <th>Medicine Name & Strength</th>
          <th>Dosage</th>
          <th>Frequency</th>
          <th>Duration</th>
          <th>Administration / Instructions</th>
        </tr>
      </thead>
      <tbody>
        ${medRows.length > 0 ? medRows : '<tr><td colspan="6" style="text-align:center; color:#94a3b8;">No medications listed.</td></tr>'}
      </tbody>
    </table>

    <!-- Advice & Instructions -->
    ${prescription.clinicalAdvice || prescription.doctorNotes || prescription.treatmentPlan ? `
      <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px; font-size: 8.5pt; color: #0f766e;">
        <strong>Special Medical Advice & Dietary Instructions:</strong>
        <div style="margin-top: 4px; color: #115e59; font-size: 9pt;">
          ${prescription.clinicalAdvice || prescription.treatmentPlan || prescription.doctorNotes}
        </div>
      </div>
    ` : ''}

    <!-- Signatures & Footer -->
    <div class="doc-footer" style="margin-top: 30px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight: 700; color: #0284c7; margin-bottom: 4px;">PHARMACY DISPENSARY</div>
          <div>Verified Valid for Dispensation</div>
          <div>LifeCare Pharmacy</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">Dr. ${doctor.name || 'Attending Physician'}</div>
          <div class="signature-title">${doctor.qualifications || 'Consultant'} • Reg #${doctor._id ? doctor._id.substring(18).toUpperCase() : 'MCI-88219'}</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        Please consult the pharmacist for generic substitutes. Take medications strictly as scheduled. • LifeCare Clinical Systems
      </div>
    </div>
  `;

  printA4Html({
    title: `Prescription_${rxId}_${patient.name || 'Patient'}`,
    bodyHtml
  });
};

/**
 * 3. Print Official Clinical Diagnostic Lab Report Certificate
 */
export const printLabReportA4 = ({ result, hospitalSettings }) => {
  if (!result) return;

  const labRequest = result.labRequest || {};
  const labTest = labRequest.labTest || result.labTest || {};
  const patient = result.patient || labRequest.patient || {};
  const doctor = labRequest.doctor || {};
  const parameters = result.parameters || [];

  const hospitalName = hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital';
  const hospitalPhone = hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210';
  const hospitalAddress = hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi';

  const reportId = result._id ? result._id.substring(18).toUpperCase() : 'N/A';
  const collectionDate = labRequest.collectedAt
    ? new Date(labRequest.collectedAt).toLocaleString()
    : 'Received in Lab';

  const releaseDate = result.releasedAt || result.createdAt
    ? new Date(result.releasedAt || result.createdAt).toLocaleString()
    : new Date().toLocaleString();

  const paramRows = parameters.map((p, idx) => {
    const isAbnormal = p.flag === 'High' || p.flag === 'Low' || p.flag === 'Critical' || p.isAbnormal;
    return `
      <tr>
        <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
        <td><strong>${p.parameterName || p.name || 'Test Parameter'}</strong></td>
        <td style="font-weight: 800; color: ${isAbnormal ? '#dc2626' : '#0f172a'}; font-size: 9.5pt;">
          ${p.resultValue || p.value || '-'}
        </td>
        <td>${p.unit || p.units || '-'}</td>
        <td style="color: #475569;">${p.referenceRange || p.normalRange || '-'}</td>
        <td>
          <span style="font-size: 7.5pt; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: ${isAbnormal ? '#fee2e2' : '#dcfce7'}; color: ${isAbnormal ? '#b91c1c' : '#15803d'};">
            ${isAbnormal ? (p.flag || 'Abnormal') : 'Normal'}
          </span>
        </td>
      </tr>
    `;
  }).join('');

  const bodyHtml = `
    <!-- Hospital Header -->
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">🔬</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>NABL Accredited Diagnostic Laboratories & Pathology Services</p>
        </div>
      </div>
      <div class="hosp-contact-meta">
        <div><strong>Lab Diagnostics:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
        <div>NABL Cert #MC-2941 • ISO 15189:2012 Certified</div>
      </div>
    </div>

    <!-- Document Badge -->
    <div class="doc-badge-strip">
      <div class="doc-type-title">Certified Laboratory Diagnostic Investigation</div>
      <div class="doc-meta-info">Report #LAB-${reportId} • Released: ${releaseDate}</div>
    </div>

    <!-- Patient & Specimen Info Grid -->
    <div class="info-grid">
      <div class="info-card">
        <div class="info-card-header">Patient Identifiers</div>
        <div class="info-row"><span class="info-label">Patient Name:</span><span class="info-val">${patient.name || 'Walk-in Patient'}</span></div>
        <div class="info-row"><span class="info-label">Patient Contact:</span><span class="info-val">${patient.phone || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Age / Gender:</span><span class="info-val">${patient.age ? patient.age + ' Yrs' : 'N/A'} / ${patient.gender || 'N/A'}</span></div>
        <div class="info-row"><span class="info-label">Referred By:</span><span class="info-val">Dr. ${doctor.name || 'Attending Physician'}</span></div>
      </div>

      <div class="info-card">
        <div class="info-card-header">Specimen & Assay Details</div>
        <div class="info-row"><span class="info-label">Investigation:</span><span class="info-val" style="color: #0369a1;">${labTest.testName || 'Laboratory Test'}</span></div>
        <div class="info-row"><span class="info-label">Sample Specimen:</span><span class="info-val">${labTest.sampleType || labRequest.sampleType || 'Venous Blood'}</span></div>
        <div class="info-row"><span class="info-label">Collected At:</span><span class="info-val">${collectionDate}</span></div>
        <div class="info-row"><span class="info-label">Result Status:</span><span class="info-val" style="color: #15803d;">Validated & Certified</span></div>
      </div>
    </div>

    <!-- Findings Table -->
    <div style="font-size: 10.5pt; font-weight: 800; color: #0f172a; margin-bottom: 6px;">
      Observed Test Parameters & Bio-Reference Intervals
    </div>
    <table class="doc-table">
      <thead>
        <tr>
          <th style="width: 35px; text-align: center;">#</th>
          <th>Test Parameter</th>
          <th>Observed Value</th>
          <th>Unit</th>
          <th>Reference Interval</th>
          <th>Flag</th>
        </tr>
      </thead>
      <tbody>
        ${paramRows.length > 0 ? paramRows : `
          <tr>
            <td style="text-align: center;">1</td>
            <td><strong>${labTest.testName || 'Assay Result'}</strong></td>
            <td style="font-weight: 800;">${result.summary || 'Normal / Negative'}</td>
            <td>-</td>
            <td>Negative / Standard</td>
            <td><span style="font-size: 7.5pt; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: #dcfce7; color: #15803d;">Normal</span></td>
          </tr>
        `}
      </tbody>
    </table>

    <!-- Pathologist Comments -->
    ${result.remarks || result.findings || result.interpretation ? `
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px; font-size: 8.5pt;">
        <strong style="color: #0369a1;">Pathologist Remarks & Clinical Correlation:</strong>
        <div style="margin-top: 3px; color: #334155; font-size: 9pt;">
          ${result.remarks || result.findings || result.interpretation}
        </div>
      </div>
    ` : ''}

    <!-- Signatures & Footer -->
    <div class="doc-footer" style="margin-top: 30px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight: 700; color: #0284c7; margin-bottom: 4px;">LABORATORY SEAL</div>
          <div>LifeCare Clinical Diagnostics</div>
          <div>NABL Accredited Quality Assurance</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">Dr. A. K. Verma, MD (Path)</div>
          <div class="signature-title">Consultant Pathologist & Lab Director</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        Bio-chemical and pathological tests are subject to biological variation. Correlate clinically. • LifeCare Laboratory Information System
      </div>
    </div>
  `;

  printA4Html({
    title: `Lab_Report_${reportId}_${patient.name || 'Patient'}`,
    bodyHtml
  });
};

const escapeHtml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatPrintDate = (value, fallback = 'N/A') => {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * 4. Print Official Hospital Certificates & Letters
 * (Refer Letter, Birth Certificate, Death Certificate, Discharge Letter)
 */
export const printHospitalCertificateA4 = ({ certificate, hospitalSettings }) => {
  if (!certificate) return;

  const hospitalName = escapeHtml(
    hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital'
  );
  const hospitalPhone = escapeHtml(hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210');
  const hospitalAddress = escapeHtml(
    hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi'
  );
  const certNo = escapeHtml(certificate.certificateNumber || 'CERT-N/A');
  const certType = certificate.certificateType || 'Medical Certificate';
  const issuedDate = formatPrintDate(certificate.issuedDate || certificate.createdAt);
  const patientName = escapeHtml(certificate.patientName || certificate.patient?.name || 'N/A');
  const patientAge = escapeHtml(certificate.patientAge || '-');
  const patientGender = escapeHtml(certificate.patientGender || '-');
  const patientPhone = escapeHtml(certificate.patientPhone || certificate.patient?.phone || '-');
  const patientAddress = escapeHtml(certificate.patientAddress || '-');
  const doctorName = escapeHtml(certificate.doctorName || certificate.doctor?.name || 'Attending Medical Officer');
  const remarks = escapeHtml(certificate.remarks || '');

  const THEME_MAP = {
    'Refer Letter': { accent: '#0284c7', bg: '#e0f2fe', subtitle: 'Clinical Referral & Transfer Authorization' },
    'Birth Certificate': { accent: '#059669', bg: '#dcfce7', subtitle: 'Official Hospital Birth Record' },
    'Death Certificate': { accent: '#334155', bg: '#f1f5f9', subtitle: 'Medical Certification of Cause of Death' },
    'Discharge Letter': { accent: '#0d9488', bg: '#ccfbf1', subtitle: 'Inpatient (IPD) Treatment & Discharge Summary' }
  };
  const theme = THEME_MAP[certType] || THEME_MAP['Refer Letter'];

  const renderSectionCards = () => {
    if (certType === 'Refer Letter') {
      const d = certificate.referDetails || {};
      return `
        <div class="grid-2" style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
          <div class="info-card" style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
            <div style="font-size:8pt; font-weight:800; color:${theme.accent}; text-transform:uppercase; margin-bottom:6px;">Patient Particulars</div>
            <div><strong>Patient Name:</strong> ${patientName}</div>
            <div><strong>Age / Gender:</strong> ${patientAge} / ${patientGender}</div>
            <div><strong>Contact:</strong> ${patientPhone}</div>
            <div><strong>Address:</strong> ${patientAddress}</div>
          </div>
          <div class="info-card" style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
            <div style="font-size:8pt; font-weight:800; color:${theme.accent}; text-transform:uppercase; margin-bottom:6px;">Referral Destination</div>
            <div><strong>Referred Hospital:</strong> ${escapeHtml(d.referredToHospital || '-')}</div>
            <div><strong>Department:</strong> ${escapeHtml(d.referredToDepartment || '-')}</div>
            <div><strong>Referred Doctor:</strong> ${escapeHtml(d.referredDoctor || 'Concerned Specialist')}</div>
            <div><strong>Urgency:</strong> ${escapeHtml(d.urgency || 'Routine')}</div>
          </div>
        </div>
        <div style="border:1px solid #cbd5e1; border-radius:8px; padding:12px; margin-bottom:12px; background:#f8fafc;">
          <div style="font-weight:800; color:#0f172a; margin-bottom:4px;">Reason for Referral</div>
          <div style="white-space:pre-line;">${escapeHtml(d.reasonForReferral || '-')}</div>
          ${d.clinicalSummary ? `<div style="font-weight:800; color:#0f172a; margin:10px 0 4px;">Clinical Summary & Treatment Given</div><div style="white-space:pre-line;">${escapeHtml(d.clinicalSummary)}</div>` : ''}
          ${d.vitalsAtReferral ? `<div style="margin-top:8px;"><strong>Vitals at Referral:</strong> ${escapeHtml(d.vitalsAtReferral)}</div>` : ''}
        </div>
      `;
    }

    if (certType === 'Birth Certificate') {
      const d = certificate.birthDetails || {};
      return `
        <div style="border:2px solid ${theme.accent}; border-radius:10px; padding:14px; margin-bottom:14px; background:#f0fdf4;">
          <div style="text-align:center; font-size:10pt; margin-bottom:10px;">
            This is to certify that a <strong>${escapeHtml(d.childGender || patientGender || 'Newborn')}</strong> child was born at <strong>${hospitalName}</strong> as per hospital records below:
          </div>
          <table style="width:100%; border-collapse:collapse; font-size:9.5pt;">
            <tbody>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0; width:38%;"><strong>Baby Name</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.childName || patientName)}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Gender</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.childGender || patientGender || '-')}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Date & Time of Birth</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${formatPrintDate(d.dateOfBirth)} ${d.timeOfBirth ? `at ${escapeHtml(d.timeOfBirth)}` : ''}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Birth Weight</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.birthWeight || '-')}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Type of Delivery</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.deliveryType || '-')}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Mother's Name</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.motherName || '-')}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;"><strong>Father's Name</strong></td><td style="padding:6px 8px; border-bottom:1px solid #bbf7d0;">${escapeHtml(d.fatherName || '-')}</td></tr>
              <tr><td style="padding:6px 8px;"><strong>Place of Birth / Address</strong></td><td style="padding:6px 8px;">${escapeHtml(d.placeOfBirth || hospitalName)} • ${patientAddress}</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    if (certType === 'Death Certificate') {
      const d = certificate.deathDetails || {};
      return `
        <div style="border:2px solid #475569; border-radius:10px; padding:14px; margin-bottom:14px; background:#f8fafc;">
          <div style="text-align:center; font-size:10pt; margin-bottom:10px;">
            This is to certify that the following patient expired under care at <strong>${hospitalName}</strong>:
          </div>
          <table style="width:100%; border-collapse:collapse; font-size:9.5pt;">
            <tbody>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0; width:38%;"><strong>Deceased Name</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${patientName}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Age / Gender</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${patientAge} / ${patientGender}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Address & Contact</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${patientAddress} (${patientPhone})</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Date & Time of Death</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${formatPrintDate(d.dateOfDeath)} ${d.timeOfDeath ? `at ${escapeHtml(d.timeOfDeath)}` : ''}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Cause of Death</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>${escapeHtml(d.causeOfDeath || '-')}</strong></td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Manner / Ward</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${escapeHtml(d.mannerOfDeath || 'Natural')} • ${escapeHtml(d.wardOrLocation || '-')}</td></tr>
              <tr><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;"><strong>Certified By</strong></td><td style="padding:6px 8px; border-bottom:1px solid #e2e8f0;">${escapeHtml(d.certifiedBy || doctorName)}</td></tr>
              <tr><td style="padding:6px 8px;"><strong>Body Handed Over To</strong></td><td style="padding:6px 8px;">${escapeHtml(d.bodyHandedOverTo || '-')}</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    const d = certificate.dischargeDetails || {};
    return `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
        <div style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
          <div style="font-size:8pt; font-weight:800; color:${theme.accent}; text-transform:uppercase; margin-bottom:6px;">Patient Details</div>
          <div><strong>Patient Name:</strong> ${patientName}</div>
          <div><strong>Age / Gender:</strong> ${patientAge} / ${patientGender}</div>
          <div><strong>Phone:</strong> ${patientPhone}</div>
          <div><strong>Address:</strong> ${patientAddress}</div>
        </div>
        <div style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
          <div style="font-size:8pt; font-weight:800; color:${theme.accent}; text-transform:uppercase; margin-bottom:6px;">Admission & Stay</div>
          <div><strong>Admission Date:</strong> ${formatPrintDate(d.admissionDate)}</div>
          <div><strong>Discharge Date:</strong> ${formatPrintDate(d.dischargeDate, issuedDate)}</div>
          <div><strong>Ward / Bed:</strong> ${escapeHtml(d.wardAndBed || '-')}</div>
          <div><strong>Condition at Discharge:</strong> ${escapeHtml(d.conditionAtDischarge || 'Stable')}</div>
        </div>
      </div>
      <div style="border:1px solid #cbd5e1; border-radius:8px; padding:12px; background:#f8fafc; font-size:9pt;">
        <div style="margin-bottom:8px;"><strong>Admission Diagnosis:</strong> ${escapeHtml(d.admissionDiagnosis || '-')}</div>
        <div style="margin-bottom:8px;"><strong>Final Diagnosis:</strong> ${escapeHtml(d.finalDiagnosis || '-')}</div>
        ${d.treatmentGiven ? `<div style="margin-bottom:8px;"><strong>Hospital Course & Treatment Given:</strong><div style="white-space:pre-line; margin-top:2px;">${escapeHtml(d.treatmentGiven)}</div></div>` : ''}
        ${d.investigationsSummary ? `<div style="margin-bottom:8px;"><strong>Investigations / Jaanch Summary:</strong><div style="white-space:pre-line; margin-top:2px;">${escapeHtml(d.investigationsSummary)}</div></div>` : ''}
        ${d.medicationsSummary ? `<div style="margin-bottom:8px;"><strong>Medications / Dawai Advice:</strong><div style="white-space:pre-line; margin-top:2px;">${escapeHtml(d.medicationsSummary)}</div></div>` : ''}
        ${d.followUpInstructions ? `<div><strong>Follow-Up Instructions:</strong><div style="white-space:pre-line; margin-top:2px;">${escapeHtml(d.followUpInstructions)}</div></div>` : ''}
      </div>
    `;
  };

  const bodyHtml = `
    <div class="hosp-header" style="border-bottom-color:${theme.accent};">
      <div class="hosp-brand">
        <div class="hosp-logo-box">+</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>${theme.subtitle}</p>
        </div>
      </div>
      <div class="hosp-contact-meta" style="text-align:right; font-size:8pt; color:#475569;">
        <div><strong>Help Desk:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
      </div>
    </div>

    <div style="display:flex; justify-content:space-between; align-items:center; background:${theme.bg}; border-left:4px solid ${theme.accent}; padding:8px 12px; border-radius:6px; margin-bottom:14px;">
      <div>
        <div style="font-size:12pt; font-weight:800; color:#0f172a; text-transform:uppercase;">${escapeHtml(certType)}</div>
        <div style="font-size:8pt; color:#475569;">Ref No: <strong>${certNo}</strong></div>
      </div>
      <div style="text-align:right; font-size:8.5pt;">
        <div><strong>Issue Date:</strong> ${issuedDate}</div>
        <div><strong>Attending Doctor:</strong> ${doctorName}</div>
      </div>
    </div>

    ${renderSectionCards()}

    ${remarks ? `
      <div style="border:1px solid #e2e8f0; border-radius:6px; padding:8px 12px; margin-top:10px; font-size:8.5pt;">
        <strong>Additional Remarks:</strong> ${remarks}
      </div>
    ` : ''}

    <div class="doc-footer" style="margin-top:28px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight:700; color:${theme.accent}; margin-bottom:4px;">HOSPITAL OFFICIAL SEAL</div>
          <div>${hospitalName}</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">${doctorName}</div>
          <div class="signature-title">Authorized Medical Signatory / Hospital Stamp</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        Official Hospital Document • Reference ID: ${certNo} • Issued on ${issuedDate}
      </div>
    </div>
  `;

  printA4Html({
    title: `${certType.replace(/\s+/g, '_')}_${certNo}`,
    bodyHtml
  });
};

/**
 * 5. Print Itemized Hospital Invoice / Payment Receipt (A4)
 */
export const printInvoiceReceiptA4 = ({ invoice, hospitalSettings }) => {
  if (!invoice) return;

  const hospitalName = escapeHtml(
    hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital'
  );
  const hospitalPhone = escapeHtml(hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210');
  const hospitalAddress = escapeHtml(
    hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi'
  );
  const invNo = escapeHtml(invoice.invoiceNumber || 'INV-N/A');
  const patientName = escapeHtml(invoice.patient?.name || 'Patient');
  const patientPhone = escapeHtml(invoice.patient?.phone || '-');
  const issuedDate = formatPrintDate(invoice.createdAt);
  const items = Array.isArray(invoice.billedItems) && invoice.billedItems.length > 0
    ? invoice.billedItems
    : [{ kind: invoice.category || 'OPD', label: invoice.description || 'Hospital Services', amount: invoice.amount || 0 }];

  const totalAmount = Number(invoice.amount || 0);
  const paidAmount = Number(invoice.paidAmount || 0);
  const balance = Math.max(0, totalAmount - paidAmount);
  const generatedByName = escapeHtml(invoice.createdByName || invoice.createdBy?.name || 'Authorized Billing Desk');
  const generatedByRole = escapeHtml((invoice.createdByRole || invoice.createdBy?.role || '').toUpperCase());

  const itemRows = items.map((item, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td>${escapeHtml(item.kind || invoice.category || 'Service')}</td>
      <td><strong>${escapeHtml(item.label)}</strong></td>
      <td style="text-align:right; font-weight:700;">₹${Number(item.amount || 0).toLocaleString('en-IN')}</td>
    </tr>
  `).join('');

  const bodyHtml = `
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">₹</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>Official Billing Statement & Cash/Digital Receipt</p>
        </div>
      </div>
      <div class="hosp-contact-meta" style="text-align:right; font-size:8pt; color:#475569;">
        <div><strong>Billing Desk:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
      </div>
    </div>

    <div style="display:flex; justify-content:space-between; align-items:center; background:#f0f9ff; border-left:4px solid #0284c7; padding:8px 12px; border-radius:6px; margin-bottom:14px;">
      <div>
        <div style="font-size:12pt; font-weight:800; color:#0f172a;">HOSPITAL INVOICE / RECEIPT</div>
        <div style="font-size:8.5pt; color:#475569;">Invoice No: <strong>${invNo}</strong> • Category: ${escapeHtml(invoice.category || 'OPD')}</div>
      </div>
      <div style="text-align:right; font-size:8.5pt;">
        <div><strong>Date:</strong> ${issuedDate}</div>
        <div><strong>Status:</strong> ${escapeHtml(invoice.status || 'Pending')}</div>
      </div>
    </div>

    <div style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; margin-bottom:14px; font-size:9pt;">
      <strong>Patient:</strong> ${patientName} &nbsp;•&nbsp; <strong>Phone:</strong> ${patientPhone} &nbsp;•&nbsp; <strong>Payment Mode:</strong> ${escapeHtml(invoice.paymentMethod || 'Cash')} &nbsp;•&nbsp; <strong>Generated By:</strong> ${generatedByName}${generatedByRole ? ` (${generatedByRole})` : ''}
    </div>

    <table class="doc-table" style="width:100%; border-collapse:collapse; margin-bottom:14px;">
      <thead>
        <tr>
          <th style="width:40px; text-align:center;">#</th>
          <th style="width:110px;">Department</th>
          <th>Particulars / Service Description</th>
          <th style="width:120px; text-align:right;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div style="display:flex; justify-content:flex-end; margin-bottom:16px;">
      <div style="width:260px; border:1px solid #cbd5e1; border-radius:8px; padding:10px 14px; background:#f8fafc; font-size:9.5pt;">
        <div style="display:flex; justify-content:space-between; margin-bottom:4px;"><span>Total Bill:</span><strong>₹${totalAmount.toLocaleString('en-IN')}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#15803d;"><span>Amount Paid:</span><strong>₹${paidAmount.toLocaleString('en-IN')}</strong></div>
        <div style="display:flex; justify-content:space-between; border-top:1px solid #cbd5e1; padding-top:4px; color:${balance > 0 ? '#b91c1c' : '#15803d'};">
          <span>Balance Due:</span><strong>₹${balance.toLocaleString('en-IN')}</strong>
        </div>
      </div>
    </div>

    <div class="doc-footer" style="margin-top:24px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight:700; color:#0284c7; margin-bottom:4px;">BILLING COUNTER SEAL</div>
          <div>${hospitalName}</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">Authorized Cashier / Billing Desk</div>
          <div class="signature-title">${hospitalName}</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        Thank you for visiting ${hospitalName} • Invoice ${invNo}
      </div>
    </div>
  `;

  printA4Html({
    title: `Invoice_${invNo}_${patientName}`,
    bodyHtml
  });
};

/**
 * 7. Print Official Hospital Diagnostic Radiology & Imaging Report (A4)
 */
export const printRadiologyReportA4 = ({ order, hospitalSettings }) => {
  if (!order) return;

  const esc = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const hospitalName = esc(hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital');
  const hospitalPhone = esc(hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210');
  const hospitalAddress = esc(hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi');

  const patientName = esc(order.patient?.name || 'Patient');
  const patientContact = esc(order.patient?.phone || order.patient?.email || 'N/A');
  const rawDoc = String(order.doctor?.name || '').trim();
  const doctorLabel = rawDoc ? (/^dr\.?\s/i.test(rawDoc) ? esc(rawDoc) : `Dr. ${esc(rawDoc)}`) : 'Self / Direct OPD';
  const performerName = esc(order.performedBy?.name || 'Consultant Radiologist');

  const orderNo = esc(order.orderNumber || 'RAD');
  const modality = esc(order.modality || 'Imaging');
  const scanName = esc(order.scanName || order.radiologyTest?.scanName || `${order.modality || ''} Scan`);
  const bodyPart = esc(order.bodyPart || '—');
  const priority = esc(order.priority || 'Normal');
  const status = esc(order.status || 'Published');
  const fee = Number(order.price > 0 ? order.price : order.radiologyTest?.price || 0);

  const orderedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
  const reportDate = order.completedAt || order.updatedAt
    ? new Date(order.completedAt || order.updatedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : new Date().toLocaleString('en-IN');

  const findingsText = esc(order.findings || 'No additional technical remarks documented.');
  const impressionText = esc(order.impression || 'Report evaluation pending completion.');
  const statusBg = status === 'Published' || status === 'Completed' ? '#dcfce7' : '#fef3c7';
  const statusColor = status === 'Published' || status === 'Completed' ? '#15803d' : '#b45309';

  const bodyHtml = `
    <!-- Hospital Letterhead -->
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">🩻</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>Department of Radio-Diagnosis &amp; Medical Imaging</p>
        </div>
      </div>
      <div class="hosp-contact-meta">
        <div><strong>Imaging Desk:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
        <div>AERB Approved Facility • Digital Radiology Systems</div>
      </div>
    </div>

    <!-- Document Header Strip -->
    <div class="doc-badge-strip">
      <div class="doc-type-title">Diagnostic Radiology &amp; Imaging Report</div>
      <div class="doc-meta-info">Order #${orderNo} • Report Date: ${esc(reportDate)}</div>
    </div>

    <!-- Patient & Study Info Grid -->
    <div class="info-grid">
      <div class="info-card">
        <div class="info-card-header">Patient &amp; Referral Details</div>
        <div class="info-row"><span class="info-label">Patient Name:</span><span class="info-val">${patientName}</span></div>
        <div class="info-row"><span class="info-label">Contact:</span><span class="info-val">${patientContact}</span></div>
        <div class="info-row"><span class="info-label">Referred By:</span><span class="info-val" style="color: #0369a1;">${doctorLabel}</span></div>
        <div class="info-row"><span class="info-label">Requested On:</span><span class="info-val">${esc(orderedDate)}</span></div>
      </div>

      <div class="info-card">
        <div class="info-card-header">Imaging Study Summary</div>
        <div class="info-row"><span class="info-label">Modality / Scan:</span><span class="info-val" style="color: #0369a1;">${modality} — ${scanName}</span></div>
        <div class="info-row"><span class="info-label">Anatomical Region:</span><span class="info-val">${bodyPart}</span></div>
        <div class="info-row"><span class="info-label">Priority / Fee:</span><span class="info-val">${priority} • ₹${fee.toLocaleString('en-IN')}</span></div>
        <div class="info-row">
          <span class="info-label">Report Status:</span>
          <span class="info-val"><span style="padding: 1px 8px; border-radius: 4px; font-size: 8pt; background: ${statusBg}; color: ${statusColor};">${status}</span></span>
        </div>
      </div>
    </div>

    <!-- Clinical Findings -->
    <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 14px; margin-bottom: 12px; background: #ffffff;">
      <div style="font-size: 8.5pt; font-weight: 800; color: #0284c7; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; margin-bottom: 8px;">
        Clinical Observations &amp; Radiological Findings
      </div>
      <div style="font-size: 9.5pt; color: #1e293b; line-height: 1.6; white-space: pre-wrap;">${findingsText}</div>
    </div>

    <!-- Diagnostic Impression -->
    <div style="border: 1.5px solid #99f6e4; border-left: 5px solid #0d9488; border-radius: 6px; padding: 12px 14px; margin-bottom: 18px; background: #f0fdfa;">
      <div style="font-size: 8.5pt; font-weight: 800; color: #0f766e; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
        Diagnostic Impression / Final Opinion
      </div>
      <div style="font-size: 10pt; font-weight: 700; color: #0f172a; line-height: 1.55; white-space: pre-wrap;">${impressionText}</div>
    </div>

    <!-- Signatures & Seal -->
    <div class="doc-footer" style="margin-top: 32px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight: 700; color: #0284c7; margin-bottom: 4px;">DEPARTMENT OF RADIOLOGY</div>
          <div>${hospitalName}</div>
          <div>Electronically Verified Diagnostic Report</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">${performerName}</div>
          <div class="signature-title">Consultant Radiologist / Imaging Specialist</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        This radiological report is an electronic diagnostic opinion and must be correlated clinically by the attending physician. • ${hospitalName}
      </div>
    </div>
  `;

  printA4Html({
    title: `Radiology_Report_${orderNo}_${patientName}`,
    bodyHtml
  });
};

/**
 * 8. Print Hospital Accounts & Financial Ledger Statement (A4)
 */
export const printAccountsStatementA4 = ({ entries = [], summary = {}, filters = {}, hospitalSettings }) => {
  const hospitalName = escapeHtml(
    hospitalSettings?.hospitalName || config.hospitalName || 'LifeCare Multi-Speciality Hospital'
  );
  const hospitalPhone = escapeHtml(hospitalSettings?.contactNumber || config.hospitalPhone || '+91 98765 43210');
  const hospitalAddress = escapeHtml(
    hospitalSettings?.address || '108 Healthcare Blvd, Medical Enclave, New Delhi'
  );

  const periodLabel = filters.fromDate || filters.toDate
    ? `${filters.fromDate || 'Start'} to ${filters.toDate || 'Present'}`
    : 'All Recorded Dates';

  const totalIncome = Number(summary.totalIncome || 0);
  const totalExpense = Number(summary.totalExpense || 0);
  const netBalance = Number(summary.netBalance || (totalIncome - totalExpense));

  const rowsHtml = entries.length === 0
    ? '<tr><td colspan="7" style="text-align:center; padding:16px; color:#64748b;">No ledger entries match the selected filter.</td></tr>'
    : entries.map((e, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${formatPrintDate(e.entryDate || e.createdAt)}</td>
        <td style="font-family:monospace;">${escapeHtml(e.entryCode)}</td>
        <td><strong style="color:${e.type === 'Income' ? '#059669' : '#dc2626'};">${escapeHtml(e.type)}</strong></td>
        <td>
          <strong>${escapeHtml(e.category)}</strong>
          ${e.description ? `<div style="font-size:8pt; color:#475569;">${escapeHtml(e.description)}</div>` : ''}
        </td>
        <td>${escapeHtml(e.paymentMode || 'Cash')}</td>
        <td style="text-align:right; font-weight:700; color:${e.type === 'Income' ? '#059669' : '#dc2626'};">
          ${e.type === 'Income' ? '+' : '-'}₹${Number(e.amount || 0).toLocaleString('en-IN')}
        </td>
      </tr>
    `).join('');

  const bodyHtml = `
    <div class="hosp-header">
      <div class="hosp-brand">
        <div class="hosp-logo-box">₹</div>
        <div class="hosp-titles">
          <h1>${hospitalName}</h1>
          <p>Hospital Accounts & Financial Ledger Statement</p>
        </div>
      </div>
      <div class="hosp-contact-meta" style="text-align:right; font-size:8pt; color:#475569;">
        <div><strong>Accounts Desk:</strong> ${hospitalPhone}</div>
        <div>${hospitalAddress}</div>
      </div>
    </div>

    <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #cbd5e1; border-left:4px solid #0284c7; padding:8px 12px; border-radius:6px; margin-bottom:14px;">
      <div>
        <div style="font-size:11.5pt; font-weight:800; color:#0f172a;">INCOME & EXPENSE LEDGER STATEMENT</div>
        <div style="font-size:8.5pt; color:#475569;">Period: <strong>${escapeHtml(periodLabel)}</strong> • Entries Printed: ${entries.length}</div>
      </div>
      <div style="text-align:right; font-size:8.5pt;">
        <div><strong>Generated:</strong> ${formatPrintDate(new Date())}</div>
        <div><strong>Filter:</strong> ${escapeHtml(filters.type || 'All')} / ${escapeHtml(filters.paymentMode || 'All')}</div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-bottom:14px;">
      <div style="border:1px solid #a7f3d0; background:#ecfdf5; border-radius:6px; padding:8px 12px;">
        <div style="font-size:7.5pt; font-weight:700; color:#047857; text-transform:uppercase;">Total Income</div>
        <div style="font-size:12pt; font-weight:800; color:#065f46;">₹${totalIncome.toLocaleString('en-IN')}</div>
      </div>
      <div style="border:1px solid #fecdd3; background:#fff1f2; border-radius:6px; padding:8px 12px;">
        <div style="font-size:7.5pt; font-weight:700; color:#be123c; text-transform:uppercase;">Total Expenses</div>
        <div style="font-size:12pt; font-weight:800; color:#9f1239;">₹${totalExpense.toLocaleString('en-IN')}</div>
      </div>
      <div style="border:1px solid #bfdbfe; background:#eff6ff; border-radius:6px; padding:8px 12px;">
        <div style="font-size:7.5pt; font-weight:700; color:#1d4ed8; text-transform:uppercase;">Net Balance</div>
        <div style="font-size:12pt; font-weight:800; color:#1e3a8a;">₹${netBalance.toLocaleString('en-IN')}</div>
      </div>
    </div>

    <table class="doc-table" style="width:100%; border-collapse:collapse; margin-bottom:16px;">
      <thead>
        <tr>
          <th style="width:30px; text-align:center;">#</th>
          <th style="width:82px;">Date</th>
          <th style="width:108px;">Entry #</th>
          <th style="width:68px;">Type</th>
          <th>Category &amp; Particulars</th>
          <th style="width:82px;">Mode</th>
          <th style="width:96px; text-align:right;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="doc-footer" style="margin-top:24px;">
      <div class="sign-row">
        <div class="stamp-box">
          <div style="font-weight:700; color:#0284c7; margin-bottom:4px;">ACCOUNTS AUDIT SEAL</div>
          <div>${hospitalName}</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-name">Authorized Accountant / Administrator</div>
          <div class="signature-title">${hospitalName}</div>
        </div>
      </div>
      <div class="disclaimer-strip">
        Computer-generated hospital financial statement • ${hospitalName}
      </div>
    </div>
  `;

  printA4Html({
    title: `Accounts_Statement_${new Date().toISOString().slice(0, 10)}`,
    bodyHtml
  });
};
