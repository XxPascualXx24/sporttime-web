// Reads the PDFs the FFCV website exports for a league: the matches of a
// jornada ("partidos_…pdf") and the standings ("clasificacion_…pdf").
// Both are a header (competition, season, jornada) plus one table. Cells are
// placed by position and long names wrap onto a second line, so the table is
// rebuilt by column: every text item goes to the column whose header starts
// at or left of it, and to the row whose first cell is the closest one above.

const TABLAS = {
  partidos: {
    columnas: ['Fecha', 'Hora', 'Local', 'Visitante', 'Resultado', 'Campo'],
    inicioFila: /^\d{2}\/\d{2}\/\d{4}$/, // a date in the first column starts a match
  },
  clasificacion: {
    columnas: ['Pos', 'Equipo', 'Pts', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DIF'],
    inicioFila: /^\d+$/,
  },
}

async function cargarPdfjs() {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs
}

export async function itemsDePaginas(file, pdfjs) {
  pdfjs ??= await cargarPdfjs()
  // verbosity 0: only errors — font warnings don't matter when just reading text
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), verbosity: 0 }).promise
    .catch(() => { throw new Error('No se ha podido abrir el archivo. Comprueba que es el PDF descargado de la FFCV.') })
  const paginas = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const { height } = page.getViewport({ scale: 1 })
    const { items } = await page.getTextContent()
    paginas.push(
      items
        .map(it => ({ str: it.str.trim(), x: it.transform[4], top: height - it.transform[5] }))
        .filter(it => it.str)
        .sort((a, b) => a.top - b.top || a.x - b.x)
    )
  }
  return paginas
}

const mismaLinea = (a, b) => Math.abs(a - b) < 2

function leerCabecera(items) {
  const meta = items.find(it => it.str.startsWith('Temporada:'))
  if (!meta) return null
  const m = meta.str.match(/Temporada:\s*([\d-]+).*Jornada\s*(\d+)\s*\((\d{2})-(\d{2})-(\d{4})\)/)
  if (!m) return null
  // the competition is the line right above the season line
  const competicion = items.filter(it => it.top < meta.top - 2).at(-1)?.str ?? ''
  return { competicion, temporada: m[1], jornada: Number(m[2]), fecha: `${m[5]}-${m[4]}-${m[3]}` }
}

function leerTabla(items, { columnas, inicioFila }) {
  const primera = items.find(it => it.str === columnas[0] && items.some(o => o.str === columnas[1] && mismaLinea(o.top, it.top)))
  if (!primera) return []
  const xs = columnas.map(c => items.find(it => it.str === c && mismaLinea(it.top, primera.top))?.x)
  if (xs.some(x => x === undefined)) return []

  const columnaDe = x => {
    let col = 0
    xs.forEach((cx, i) => { if (x >= cx - 2) col = i })
    return col
  }

  const cuerpo = items.filter(it => it.top > primera.top + 2)
  const inicios = cuerpo.filter(it => columnaDe(it.x) === 0 && inicioFila.test(it.str))
  const filas = inicios.map(() => columnas.map(() => []))

  for (const it of cuerpo) {
    const col = columnaDe(it.x)
    if (col === 0) continue // first column is the row starter (or a day heading)
    const fila = inicios.findLastIndex(ini => ini.top <= it.top + 1)
    if (fila >= 0) filas[fila][col].push(it.str)
  }
  inicios.forEach((ini, i) => filas[i][0].push(ini.str))

  return filas.map(celdas => celdas.map(partes => partes.join(' ').replace(/\s+/g, ' ').trim()))
}

export async function leerPdfFFCV(file) {
  return interpretarPdfFFCV(await itemsDePaginas(file))
}

// pages: [[{ str, x, top }]] — split from leerPdfFFCV so it can be tested without a browser
export function interpretarPdfFFCV(paginas) {
  const cabecera = leerCabecera(paginas[0] ?? [])
  if (!cabecera) throw new Error('No parece un PDF de la FFCV: no encuentro la temporada y la jornada.')

  const texto = new Set(paginas.flat().map(it => it.str))
  const tipo = texto.has('Resultado') && texto.has('Visitante') ? 'partidos'
    : texto.has('Pts') && texto.has('Equipo') ? 'clasificacion'
    : null
  if (!tipo) throw new Error('El PDF no tiene una tabla de partidos ni de clasificación.')

  const filas = paginas.flatMap(items => leerTabla(items, TABLAS[tipo]))

  if (tipo === 'partidos') {
    const partidos = filas.map(([fecha, hora, local, visitante, resultado, campo]) => {
      const [d, m, a] = fecha.split('/')
      const goles = resultado.match(/^(\d+)\s*-\s*(\d+)$/)
      return {
        fecha: `${a}-${m}-${d}`, hora, local, visitante, campo,
        golesLocal: goles ? Number(goles[1]) : null,
        golesVisitante: goles ? Number(goles[2]) : null,
      }
    }).filter(p => p.local !== 'Descansa' && p.visitante !== 'Descansa')
    return { tipo, ...cabecera, partidos }
  }

  const equipos = filas.map(([, equipo, pts, pj, g, e, p, gf, gc]) => ({
    nombre: equipo,
    base: { pts: +pts, pj: +pj, g: +g, e: +e, p: +p, gf: +gf, gc: +gc },
  }))
  return { tipo, ...cabecera, equipos }
}
