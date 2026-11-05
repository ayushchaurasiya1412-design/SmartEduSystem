/**
 * SmartEdu PDF Export Utilities
 * Uses jsPDF + jspdf-autotable to generate downloadable PDFs
 */
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ── Brand colours ────────────────────────────────────────────
const PRIMARY   = [37, 99, 235];   // blue-600
const DARK      = [17, 24, 39];    // gray-900
const MID       = [107, 114, 128]; // gray-500
const LIGHT     = [249, 250, 251]; // gray-50
const GREEN     = [16, 185, 129];
const RED       = [239, 68, 68];
const AMBER     = [245, 158, 11];

// ── Shared helpers ────────────────────────────────────────────

/** Add a branded header to every page */
function addHeader(doc, title, subtitle = '') {
  const W = doc.internal.pageSize.getWidth();

  // Top bar
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, W, 18, 'F');

  // Logo text
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('SmartEdu', 10, 12);

  // Right: generated date
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, W - 10, 12, { align: 'right' });

  // Title block
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text(title, 10, 30);

  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MID);
    doc.text(subtitle, 10, 37);
  }

  // Divider line
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.5);
  doc.line(10, subtitle ? 41 : 35, W - 10, subtitle ? 41 : 35);
}

/** Add page numbers to every page (called after all content is added) */
function addPageNumbers(doc) {
  const total = doc.internal.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(...MID);
    doc.text(`Page ${i} of ${total}`, W / 2, H - 8, { align: 'center' });
    doc.text('SmartEdu Portal — Confidential', 10, H - 8);
  }
}

/** Grade helper */
function getGrade(pct) {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

/** Status colour for cells */
function statusColor(status = '') {
  const s = status.toLowerCase();
  if (s === 'paid' || s === 'present' || s === 'graded')   return [220, 252, 231]; // green-100
  if (s === 'partial' || s === 'late' || s === 'pending')  return [254, 243, 199]; // amber-100
  if (s === 'overdue' || s === 'absent' || s === 'rejected') return [254, 226, 226]; // red-100
  return [255, 255, 255];
}

// ════════════════════════════════════════════════════════════════
// 1. PERFORMANCE REPORT
// ════════════════════════════════════════════════════════════════
/**
 * @param {object} data  – response from /performance/student or /analysis
 * @param {string} studentName
 * @param {string} studentEmail
 */
export function exportPerformancePDF(data, studentName, studentEmail) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W   = doc.internal.pageSize.getWidth();

  addHeader(doc, 'Student Performance Report', `${studentName} (${studentEmail})`);

  let y = 47;

  // ── Summary KPI boxes ───────────────────────────────────────
  const kpis = [
    { label: 'Total Marks', value: `${data.total_marks_obtained ?? '—'} / ${data.total_overall_marks ?? '—'}` },
    { label: 'Avg Score',   value: `${data.average_score_percent ?? '—'}%` },
    { label: 'Attendance',  value: `${data.overall_attendance_percent ?? '—'}%` },
    { label: 'Grade',       value: getGrade(data.average_score_percent ?? 0) },
  ];

  const boxW = (W - 20 - 9) / 4;   // 4 boxes with 3 gaps of 3mm
  kpis.forEach((k, i) => {
    const x = 10 + i * (boxW + 3);
    doc.setFillColor(...LIGHT);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(x, y, boxW, 18, 2, 2, 'FD');
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY);
    doc.text(k.value, x + boxW / 2, y + 10, { align: 'center' });
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MID);
    doc.text(k.label, x + boxW / 2, y + 15.5, { align: 'center' });
  });

  y += 24;

  // ── Subject breakdown table ─────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text('Subject-wise Performance', 10, y);
  y += 5;

  const subjects = data.subjects || [];
  autoTable(doc, {
    startY: y,
    head: [['Subject', 'Marks Obtained', 'Total Marks', 'Score %', 'Grade', 'Attendance %']],
    body: subjects.map(s => {
      const pct = s.total_marks > 0 ? +((s.marks_obtained / s.total_marks) * 100).toFixed(1) : 0;
      return [
        s.subject,
        s.marks_obtained,
        s.total_marks,
        `${pct}%`,
        getGrade(pct),
        `${s.attendance_percent ?? '—'}%`,
      ];
    }),
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: LIGHT },
    columnStyles: {
      0: { cellWidth: 55 },
      3: { halign: 'center' },
      4: { halign: 'center', fontStyle: 'bold' },
      5: { halign: 'center' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 4) {
        const grade = data.cell.raw;
        if (['A+', 'A'].includes(grade)) data.cell.styles.textColor = GREEN;
        else if (grade === 'F')          data.cell.styles.textColor = RED;
        else                             data.cell.styles.textColor = AMBER;
      }
    },
    margin: { left: 10, right: 10 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // ── Performance timeline if available ──────────────────────
  if (data.timeline?.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text('Monthly Performance Timeline', 10, y);
    y += 5;

    autoTable(doc, {
      startY: y,
      head: [['Month', 'Average Score %']],
      body: data.timeline.map(t => [t.month, `${t.average_score}%`]),
      headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9, halign: 'center' },
      alternateRowStyles: { fillColor: LIGHT },
      columnStyles: { 0: { halign: 'left' } },
      margin: { left: 10, right: 10 },
      tableWidth: 80,
    });
  }

  addPageNumbers(doc);
  doc.save(`Performance_Report_${studentName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ════════════════════════════════════════════════════════════════
// 2. FEE RECEIPT / STATEMENT
// ════════════════════════════════════════════════════════════════
/**
 * @param {Array}  fees        – list of fee records from /fees
 * @param {string} studentName
 * @param {string} studentEmail
 */
export function exportFeesPDF(fees, studentName, studentEmail) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W   = doc.internal.pageSize.getWidth();

  addHeader(doc, 'Fee Statement', `${studentName} (${studentEmail})`);

  let y = 47;

  // ── Summary boxes ───────────────────────────────────────────
  const totalDue       = fees.reduce((a, f) => a + f.amount, 0);
  const totalPaid      = fees.reduce((a, f) => a + f.total_paid, 0);
  const totalBalance   = fees.reduce((a, f) => a + Math.max(0, f.balance), 0);
  const paidCount      = fees.filter(f => f.status === 'Paid').length;

  const kpis = [
    { label: 'Total Due',   value: `₹${totalDue.toLocaleString('en-IN')}` },
    { label: 'Paid',        value: `₹${totalPaid.toLocaleString('en-IN')}` },
    { label: 'Balance',     value: `₹${totalBalance.toLocaleString('en-IN')}` },
    { label: 'Settled',     value: `${paidCount}/${fees.length}` },
  ];

  const boxW = (W - 20 - 9) / 4;
  kpis.forEach((k, i) => {
    const x = 10 + i * (boxW + 3);
    doc.setFillColor(...LIGHT);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(x, y, boxW, 18, 2, 2, 'FD');
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY);
    doc.text(k.value, x + boxW / 2, y + 10, { align: 'center' });
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MID);
    doc.text(k.label, x + boxW / 2, y + 15.5, { align: 'center' });
  });

  y += 24;

  // ── Fee records table ───────────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text('Fee Records', 10, y);
  y += 5;

  autoTable(doc, {
    startY: y,
    head: [['Title', 'Type', 'Year', 'Due Date', 'Amount (₹)', 'Paid (₹)', 'Balance (₹)', 'Status']],
    body: fees.map(f => [
      f.title,
      f.fee_type,
      f.academic_year || '—',
      f.due_date,
      f.amount.toLocaleString('en-IN'),
      f.total_paid.toLocaleString('en-IN'),
      Math.max(0, f.balance).toLocaleString('en-IN'),
      f.status,
    ]),
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: LIGHT },
    columnStyles: {
      0: { cellWidth: 42 },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'center', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 7) {
        data.cell.styles.fillColor = statusColor(data.cell.raw);
      }
    },
    margin: { left: 10, right: 10 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // ── Payment history per fee ─────────────────────────────────
  fees.forEach(fee => {
    if (!fee.payments?.length) return;

    // Check if new page needed
    if (y > 240) { doc.addPage(); y = 25; }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text(`Payment History — ${fee.title}`, 10, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Date', 'Amount Paid (₹)', 'Mode', 'Transaction ID', 'Remarks']],
      body: fee.payments.map(p => [
        p.payment_date,
        p.amount_paid.toLocaleString('en-IN'),
        p.payment_mode,
        p.transaction_id || '—',
        p.remarks || '—',
      ]),
      headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [240, 253, 244] },
      columnStyles: { 1: { halign: 'right' } },
      margin: { left: 10, right: 10 },
    });

    y = doc.lastAutoTable.finalY + 6;
  });

  addPageNumbers(doc);
  doc.save(`Fee_Statement_${studentName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ════════════════════════════════════════════════════════════════
// 3. ATTENDANCE REPORT
// ════════════════════════════════════════════════════════════════
/**
 * @param {Array}  records  – from /attendance
 * @param {Array}  summary  – from /attendance/summary
 * @param {string} studentName
 * @param {string} studentEmail
 */
export function exportAttendancePDF(records, summary, studentName, studentEmail) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W   = doc.internal.pageSize.getWidth();

  addHeader(doc, 'Attendance Report', `${studentName} (${studentEmail})`);

  let y = 47;

  // ── Summary table ───────────────────────────────────────────
  if (summary?.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text('Subject-wise Summary', 10, y);
    y += 5;

    autoTable(doc, {
      startY: y,
      head: [['Subject', 'Total', 'Present', 'Absent', 'Late', 'Attendance %']],
      body: summary.map(s => [
        s.subject,
        s.total ?? (s.present + s.absent + s.late),
        s.present,
        s.absent,
        s.late,
        `${s.percent ?? 0}%`,
      ]),
      headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: LIGHT },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { halign: 'center' },
        2: { halign: 'center' },
        3: { halign: 'center' },
        4: { halign: 'center' },
        5: { halign: 'center', fontStyle: 'bold' },
      },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 5) {
          const pct = parseFloat(data.cell.raw);
          data.cell.styles.textColor = pct >= 75 ? GREEN : pct >= 50 ? AMBER : RED;
        }
      },
      margin: { left: 10, right: 10 },
    });

    y = doc.lastAutoTable.finalY + 8;
  }

  // ── Detailed records table ──────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text('Detailed Attendance Records', 10, y);
  y += 5;

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Subject / Course', 'Status', 'Marked By']],
    body: records.map(r => [
      r.date,
      r.subject || r.course || '—',
      r.status,
      r.marked_by || '—',
    ]),
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: LIGHT },
    columnStyles: {
      0: { cellWidth: 30 },
      2: { halign: 'center', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 2) {
        data.cell.styles.fillColor = statusColor(data.cell.raw);
      }
    },
    margin: { left: 10, right: 10 },
  });

  addPageNumbers(doc);
  doc.save(`Attendance_Report_${studentName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ════════════════════════════════════════════════════════════════
// 4. TIMETABLE PDF
// ════════════════════════════════════════════════════════════════
/**
 * @param {object} week  – grouped timetable { Monday: [...], ... }
 */
export function exportTimetablePDF(week) {
  const doc  = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  addHeader(doc, 'Weekly Class Timetable', 'SmartEdu — Academic Schedule');

  let y = 47;

  DAYS.forEach(day => {
    const entries = (week[day] || []).slice().sort((a, b) => a.start_time.localeCompare(b.start_time));
    if (!entries.length) return;

    // Check if new page needed
    if (y > 170) { doc.addPage(); y = 25; }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY);
    doc.text(day, 10, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Time', 'Subject', 'Instructor', 'Room / Lab', 'Duration']],
      body: entries.map(e => {
        const [sh, sm] = e.start_time.split(':').map(Number);
        const [eh, em] = e.end_time.split(':').map(Number);
        const dur = (eh * 60 + em) - (sh * 60 + sm);
        const fmt12 = t => {
          const [h, m] = t.split(':').map(Number);
          return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
        };
        return [
          `${fmt12(e.start_time)} – ${fmt12(e.end_time)}`,
          e.subject,
          e.instructor || '—',
          e.room       || '—',
          `${dur} min`,
        ];
      }),
      headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: LIGHT },
      columnStyles: {
        0: { cellWidth: 48 },
        1: { fontStyle: 'bold' },
        4: { halign: 'center', cellWidth: 22 },
      },
      margin: { left: 10, right: 10 },
    });

    y = doc.lastAutoTable.finalY + 5;
  });

  addPageNumbers(doc);
  doc.save(`Timetable_SmartEdu_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ════════════════════════════════════════════════════════════════
// 5. ASSIGNMENTS REPORT
// ════════════════════════════════════════════════════════════════
/**
 * @param {Array}  assignments – from /assignments
 * @param {string} studentName
 * @param {string} role – 'student' or 'mentor'/'admin'
 */
export function exportAssignmentsPDF(assignments, studentName, role) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  addHeader(doc, 'Assignments Report',
    role === 'student' ? `${studentName} — Student Report` : 'All Assignments Overview');

  let y = 47;

  autoTable(doc, {
    startY: y,
    head: role === 'student'
      ? [['Title', 'Course', 'Due Date', 'Total Marks', 'Status', 'Marks Received']]
      : [['Title', 'Course', 'Due Date', 'Total Marks', 'Submissions', 'Graded']],
    body: assignments.map(a => role === 'student'
      ? [
          a.title,
          a.course || '—',
          a.due_date,
          a.total_marks,
          a.my_submission?.status || 'Pending',
          a.my_submission?.marks_awarded != null
            ? `${a.my_submission.marks_awarded} / ${a.total_marks}`
            : '—',
        ]
      : [
          a.title,
          a.course || '—',
          a.due_date,
          a.total_marks,
          a.total_submissions ?? 0,
          a.graded_submissions ?? 0,
        ]
    ),
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: LIGHT },
    columnStyles: {
      0: { cellWidth: 55 },
      4: { halign: 'center', fontStyle: 'bold' },
      5: { halign: 'center' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 4 && role === 'student') {
        data.cell.styles.fillColor = statusColor(data.cell.raw);
      }
    },
    margin: { left: 10, right: 10 },
  });

  addPageNumbers(doc);
  doc.save(`Assignments_${studentName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
