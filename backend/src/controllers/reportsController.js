import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/AppError.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { buildDashboardForRole } from '../services/dashboardMetricsService.js'

function normalizeRole(role) {
  return String(role ?? '').trim().toLowerCase()
}

function escapeCsv(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`
  }
  return text
}

function buildCsv(rows) {
  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n')
}

function escapePdfText(value) {
  return String(value ?? '')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)')
}

function buildPdf(lines) {
  const contentLines = [
    `BT /F1 16 Tf 50 780 Td (${escapePdfText('SGIP Placement Report')}) Tj ET`,
    ...lines.map((line, index) => `BT /F1 11 Tf 50 ${744 - index * 16} Td (${escapePdfText(line)}) Tj ET`),
  ]
  const contentStream = contentLines.join('\n')

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    `5 0 obj << /Length ${Buffer.byteLength(contentStream, 'utf8')} >> stream\n${contentStream}\nendstream endobj\n`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = ['0000000000 65535 f \n']

  for (const object of objects) {
    offsets.push(`${String(Buffer.byteLength(pdf, 'utf8')).padStart(10, '0')} 00000 n \n`)
    pdf += object
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${offsets.length}\n${offsets.join('')}trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  return Buffer.from(pdf, 'utf8')
}

function buildPlacementReportRows(data) {
  const statsRows = (data.placementStatistics ?? []).map((item) => [
    item.label,
    item.value,
    item.description ?? '',
  ])

  const departmentRows = (data.departmentPlacementRates ?? []).map((item) => [
    item.department,
    item.placed,
    item.total,
    item.placementRate,
  ])

  return {
    statsRows,
    departmentRows,
  }
}

async function getPlacementReportData(userRole, userId) {
  if (!['placementofficer', 'placement_officer', 'admin'].includes(normalizeRole(userRole))) {
    throw new AppError('You do not have permission to export this report.', 403)
  }

  return buildDashboardForRole('placementofficer', userId)
}

export const exportReportsCsv = asyncHandler(async (req, res) => {
  const data = await getPlacementReportData(req.user.role, req.user._id)
  const { statsRows, departmentRows } = buildPlacementReportRows(data)

  const csv = buildCsv([
    ['Placement Statistics'],
    ['Metric', 'Value', 'Description'],
    ...statsRows,
    [],
    ['Department Placement Rates'],
    ['Department', 'Placed', 'Total', 'Placement Rate %'],
    ...departmentRows,
  ])

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="placement-report.csv"')
  res.status(200).send(csv)

  await recordAuditEvent({
    req,
    action: 'REPORT_EXPORTED',
    entityType: 'Report',
    entityId: req.user._id,
    changes: {
      format: 'csv',
      scope: 'placement',
    },
  })
})

export const exportReportsPdf = asyncHandler(async (req, res) => {
  const data = await getPlacementReportData(req.user.role, req.user._id)
  const lines = [
    `Placed students: ${data.placementStatistics?.[0]?.value ?? 0}`,
    `Internships: ${data.placementStatistics?.[1]?.value ?? 0}`,
    `Offers: ${data.placementStatistics?.[2]?.value ?? 0}`,
    `Total profiles: ${data.exportSummary?.totalProfiles ?? 0}`,
    `Total roadmaps: ${data.exportSummary?.totalRoadmaps ?? 0}`,
    `Total analyses: ${data.exportSummary?.totalAnalyses ?? 0}`,
  ]

  const pdf = buildPdf(lines)

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'attachment; filename="placement-report.pdf"')
  res.status(200).send(pdf)

  await recordAuditEvent({
    req,
    action: 'REPORT_EXPORTED',
    entityType: 'Report',
    entityId: req.user._id,
    changes: {
      format: 'pdf',
      scope: 'placement',
    },
  })
})
