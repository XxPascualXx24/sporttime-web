// Turns a parsed FFCV PDF (see pdfFFCV.js) into the changes to apply to a league.
// Nothing here writes: the admin previews the plan and confirms it.

const clave = (s = '') => s
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim()

export function ligaDelPdf(ligas, pdf) {
  return ligas.find(l => clave(l.competicion) === clave(pdf.competicion)) ?? null
}

// Matches of a jornada: create the new ones, update date/time/venue/result of the
// existing ones. Squad, scorers and goalkeeper entered by hand are never touched,
// and a result already entered is not cleared by a PDF that doesn't have it yet.
export function planPartidos(liga, existentes, pdf) {
  const canon = new Map((liga.equipos ?? []).map(e => [clave(e.nombre), e.nombre]))

  return pdf.partidos.map(fila => {
    const local = canon.get(clave(fila.local))
    const visitante = canon.get(clave(fila.visitante))
    if (!local || !visitante) {
      return { estado: 'desconocido', fila, desconocidos: [!local && fila.local, !visitante && fila.visitante].filter(Boolean) }
    }

    const datos = { fecha: fila.fecha, hora: fila.hora, campo: fila.campo }
    if (fila.golesLocal !== null) Object.assign(datos, { golesLocal: fila.golesLocal, golesVisitante: fila.golesVisitante })

    const actual = existentes.find(p =>
      p.ligaId === liga.id && p.jornada === pdf.jornada && p.local === local && p.visitante === visitante)

    if (!actual) {
      return {
        estado: 'nuevo', fila,
        partido: {
          ligaId: liga.id, jornada: pdf.jornada, local, visitante,
          golesLocal: null, golesVisitante: null, convocadas: [], goleadoras: [], porteraId: null,
          ...datos,
        },
      }
    }

    const cambios = Object.fromEntries(
      Object.entries(datos).filter(([k, v]) => (v !== '' || k.startsWith('goles')) && v !== actual[k])
    )
    return Object.keys(cambios).length
      ? { estado: 'actualizar', fila, id: actual.id, cambios }
      : { estado: 'igual', fila, id: actual.id }
  })
}

// Standings: replaces the starting table. Teams that disappear but still appear in
// registered matches are flagged, because those matches would stop counting.
export function planClasificacion(liga, existentes, pdf) {
  const nuevos = new Set(pdf.equipos.map(e => e.nombre))
  const enUso = new Set(existentes.filter(p => p.ligaId === liga.id).flatMap(p => [p.local, p.visitante]))
  return {
    cambios: { equipos: pdf.equipos, baseJornada: pdf.jornada },
    desaparecen: (liga.equipos ?? []).map(e => e.nombre).filter(n => !nuevos.has(n) && enUso.has(n)),
  }
}
