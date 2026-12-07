import logoUrl from '../assets/logo-rp.png'
import { formatDate, formatDateLong, formatKm, formatMoney, todayISO } from './format'

const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 14
const CONTENT_W = PAGE_W - MARGIN * 2
const CONTENT_BOTTOM = 270

const RED = [225, 6, 0]
const DARK = [10, 10, 11]
const GRAY = [112, 112, 122]
const LIGHT = [244, 244, 246]
const LINE = [222, 222, 226]
const WHITE = [255, 255, 255]

let logoPromise = null

function loadLogo() {
  if (!logoPromise) {
    logoPromise = fetch(logoUrl)
      .then((response) => (response.ok ? response.blob() : Promise.reject(new Error('Logo'))))
      .then(
        (blob) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsDataURL(blob)
          }),
      )
      .catch(() => null)
  }
  return logoPromise
}

function setColor(doc, color) {
  doc.setTextColor(color[0], color[1], color[2])
}

function drawHeader(doc, logo) {
  doc.setFillColor(DARK[0], DARK[1], DARK[2])
  doc.rect(0, 0, PAGE_W, 29, 'F')

  if (logo) {
    doc.addImage(logo, 'PNG', MARGIN, 7.5, 39, 13)
  } else {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(15)
    setColor(doc, WHITE)
    doc.text('RP WORKSHOP', MARGIN, 17)
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  setColor(doc, WHITE)
  doc.text('HOJA DE REPARACIÓN', PAGE_W - MARGIN, 14.5, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  setColor(doc, [170, 170, 182])
  doc.text('RP Workshop · Taller', PAGE_W - MARGIN, 20.5, { align: 'right' })

  doc.setFillColor(RED[0], RED[1], RED[2])
  doc.rect(0, 29, PAGE_W, 1.6, 'F')
}

function drawFooter(doc) {
  const pages = doc.getNumberOfPages()
  const generated = formatDate(todayISO())

  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(LINE[0], LINE[1], LINE[2])
    doc.setLineWidth(0.3)
    doc.line(MARGIN, 280, PAGE_W - MARGIN, 280)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    setColor(doc, GRAY)
    doc.text('RP Workshop · Taller', MARGIN, 285)
    doc.text(`Documento generado el ${generated}`, PAGE_W - MARGIN, 285, { align: 'right' })

    if (pages > 1) {
      doc.text(`Página ${page} de ${pages}`, PAGE_W / 2, 285, { align: 'center' })
    }
  }
}

function drawLabel(doc, text, x, y) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.8)
  doc.setCharSpace(0.5)
  setColor(doc, RED)
  doc.text(text, x, y)
  doc.setCharSpace(0)
}

function drawValue(doc, text, x, y, size = 9.5, bold = false) {
  doc.setFont('helvetica', bold ? 'bold' : 'normal')
  doc.setFontSize(size)
  setColor(doc, DARK)
  doc.text(text, x, y)
}

function drawSectionTitle(doc, text, y) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.2)
  doc.setCharSpace(0.7)
  setColor(doc, [60, 60, 68])
  doc.text(text, MARGIN, y)
  doc.setCharSpace(0)

  doc.setDrawColor(LINE[0], LINE[1], LINE[2])
  doc.setLineWidth(0.3)
  doc.line(MARGIN + 28, y - 1.2, PAGE_W - MARGIN, y - 1.2)
}

function drawTableHeader(doc, y) {
  doc.setFillColor(DARK[0], DARK[1], DARK[2])
  doc.rect(MARGIN, y, CONTENT_W, 7.5, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setCharSpace(0.5)
  setColor(doc, WHITE)
  doc.text('CONCEPTO', MARGIN + 4, y + 5)
  doc.text('IMPORTE', PAGE_W - MARGIN - 4, y + 5, { align: 'right' })
  doc.setCharSpace(0)

  return y + 7.5
}

function newPage(doc, logo) {
  doc.addPage()
  drawHeader(doc, logo)
  return 40
}

function drawMaterials(doc, logo, reparacion, startY) {
  let y = startY

  drawSectionTitle(doc, 'MATERIALES EMPLEADOS', y)
  y += 3.5
  y = drawTableHeader(doc, y)

  const materiales =
    reparacion.materiales && reparacion.materiales.length > 0
      ? reparacion.materiales
      : [{ descripcion: 'Sin materiales registrados', precio: null }]

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)

  materiales.forEach((material, index) => {
    const lines = doc.splitTextToSize(String(material.descripcion || ''), CONTENT_W - 58)
    const rowHeight = Math.max(8, lines.length * 4.4 + 3.6)

    if (y + rowHeight > CONTENT_BOTTOM) {
      y = newPage(doc, logo)
      drawSectionTitle(doc, 'MATERIALES EMPLEADOS (CONTINUACIÓN)', y)
      y += 3.5
      y = drawTableHeader(doc, y)
    }

    if (index % 2 === 1) {
      doc.setFillColor(LIGHT[0], LIGHT[1], LIGHT[2])
      doc.rect(MARGIN, y, CONTENT_W, rowHeight, 'F')
    }

    doc.setDrawColor(LINE[0], LINE[1], LINE[2])
    doc.setLineWidth(0.2)
    doc.line(MARGIN, y + rowHeight, PAGE_W - MARGIN, y + rowHeight)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    setColor(doc, DARK)
    doc.text(lines, MARGIN + 4, y + 5.2)

    if (material.precio !== null && material.precio !== undefined) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      setColor(doc, DARK)
      doc.text(formatMoney(material.precio), PAGE_W - MARGIN - 4, y + 5.2, { align: 'right' })
    }

    y += rowHeight
  })

  return y
}

function drawTotal(doc, logo, reparacion, startY) {
  let y = startY + 8

  if (y + 24 > 274) {
    y = newPage(doc, logo)
  }

  const boxW = 70
  const boxX = PAGE_W - MARGIN - boxW
  const boxH = 18

  doc.setFillColor(DARK[0], DARK[1], DARK[2])
  doc.roundedRect(boxX, y, boxW, boxH, 1.4, 1.4, 'F')
  doc.setFillColor(RED[0], RED[1], RED[2])
  doc.rect(boxX, y, 2.2, boxH, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setCharSpace(0.7)
  setColor(doc, [180, 180, 190])
  doc.text('TOTAL', boxX + 7, y + 7)
  doc.setCharSpace(0)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  setColor(doc, WHITE)
  doc.text(formatMoney(reparacion.total), boxX + boxW - 6, y + 14, { align: 'right' })

  return y + boxH
}

/**
 * Construye la hoja de reparación en PDF (A4) con los datos guardados
 * o con los datos del formulario antes de guardar.
 */
export async function buildRepairPDF({ reparacion, cliente }) {
  const [{ jsPDF }, logo] = await Promise.all([import('jspdf'), loadLogo()])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  doc.setProperties({
    title: `Hoja de reparación · ${reparacion.clienteNombre || 'Cliente'}`,
    subject: 'Hoja de reparación de RP Workshop',
    author: 'RP Workshop',
    creator: 'RP Workshop',
  })

  drawHeader(doc, logo)

  const name = reparacion.clienteNombre || 'Cliente'
  const plate = reparacion.matricula || '—'

  // Bloque del cliente
  drawLabel(doc, 'CLIENTE', MARGIN, 41)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  setColor(doc, DARK)
  const nameLines = doc.splitTextToSize(name, 108)
  doc.text(nameLines.slice(0, 2), MARGIN, 48.5)

  const plateY = nameLines.length > 1 ? 58 : 52.5
  doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
  doc.setDrawColor(205, 205, 210)
  doc.setLineWidth(0.3)
  doc.roundedRect(MARGIN, plateY, 45, 9.5, 1.2, 1.2, 'FD')
  doc.setFillColor(RED[0], RED[1], RED[2])
  doc.rect(MARGIN + 0.8, plateY + 0.8, 1.8, 7.9, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setCharSpace(0.8)
  setColor(doc, DARK)
  doc.text(plate, MARGIN + 24.5, plateY + 6.4, { align: 'center' })
  doc.setCharSpace(0)

  // Fecha y kilómetros
  const rightX = PAGE_W - MARGIN
  drawLabel(doc, 'FECHA', 122, 41)
  drawValue(doc, formatDateLong(reparacion.fecha), 122, 47.5, 10, true)

  drawLabel(doc, 'KILÓMETROS', 122, 55)
  drawValue(doc, formatKm(reparacion.kilometros), 122, 61.5, 10, true)

  // Datos del vehículo
  const detailY = Math.max(plateY + 18, 71)
  doc.setDrawColor(LINE[0], LINE[1], LINE[2])
  doc.setLineWidth(0.3)
  doc.line(MARGIN, detailY - 5, PAGE_W - MARGIN, detailY - 5)

  const columns = [
    { label: 'TELÉFONO', value: cliente?.telefono || '—' },
    { label: 'Nº DE BASTIDOR', value: cliente?.bastidor || '—' },
    {
      label: 'MOTOR',
      value: [cliente?.codigoMotor, cliente?.potencia].filter(Boolean).join(' · ') || '—',
    },
  ]

  columns.forEach((column, index) => {
    const x = MARGIN + index * (CONTENT_W / 3)
    drawLabel(doc, column.label, x, detailY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    setColor(doc, DARK)
    const lines = doc.splitTextToSize(String(column.value), CONTENT_W / 3 - 6)
    doc.text(lines.slice(0, 2), x, detailY + 5.5)
  })

  const tableY = detailY + 17
  const endY = drawMaterials(doc, logo, reparacion, tableY)
  drawTotal(doc, logo, reparacion, endY)

  drawFooter(doc)

  return doc
}

export async function downloadRepairPDF({ reparacion, cliente }) {
  const doc = await buildRepairPDF({ reparacion, cliente })
  const plate = String(reparacion.matricula || 'vehiculo')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  const date = reparacion.fecha || todayISO()
  doc.save(`hoja-reparacion-${plate}-${date}.pdf`)
}
