import { dataLocal, hora } from '../../lib/datas'
import type { Percurso } from './percurso'

/** GPX 1.1 com um segmento por trecho: outro app não emenda a falha. Só números e datas entram, sem nada a escapar. */
export function montarGpx(percurso: Percurso, inicio: number): string {
  const segmentos = percurso.trechos.map(({ pontos }) => {
    const linhas = pontos.map(
      (p) =>
        `<trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}">${p.altitude === null ? '' : `<ele>${p.altitude.toFixed(1)}</ele>`}<time>${new Date(p.t).toISOString()}</time></trkpt>`,
    )
    return `<trkseg>\n${linhas.join('\n')}\n</trkseg>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Shape" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><time>${new Date(inicio).toISOString()}</time></metadata>
<trk><name>Teste de GPS</name>
${segmentos.join('\n')}
</trk>
</gpx>
`
}

export function arquivoGpx(percurso: Percurso, inicio: number): File {
  const d = new Date(inicio)
  return new File([montarGpx(percurso, inicio)], `shape-gps-${dataLocal(d)}-${hora(d.toISOString())}.gpx`, { type: 'application/gpx+xml' })
}
