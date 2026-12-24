import type { PontoGps } from '../../db/tipos'

type Ouvinte = { ok: PositionCallback; erro?: PositionErrorCallback | null }

/** O GPS do aparelho nas mãos do teste. */
export class GpsFalso {
  pedidos = 0
  ouvintes = new Map<number, Ouvinte>()
  watchPosition = (ok: PositionCallback, erro?: PositionErrorCallback | null): number => {
    this.ouvintes.set(++this.pedidos, { ok, erro })
    return this.pedidos
  }
  clearWatch = (id: number) => void this.ouvintes.delete(id)
  getCurrentPosition = () => {
    throw new Error('o teste de GPS só acompanha a posição')
  }
  emitir({ t, lat, lon, precisao, altitude, precisaoAltitude, velocidade, rumo }: PontoGps) {
    const coords = { latitude: lat, longitude: lon, accuracy: precisao, altitude, altitudeAccuracy: precisaoAltitude, speed: velocidade, heading: rumo }
    for (const { ok } of [...this.ouvintes.values()]) ok({ coords, timestamp: t } as GeolocationPosition)
  }
  negar() {
    for (const { erro } of [...this.ouvintes.values()]) erro?.({ code: 1, message: 'User denied Geolocation' } as GeolocationPositionError)
  }
}
