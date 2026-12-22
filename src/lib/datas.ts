import { useSyncExternalStore } from 'react'

/** 'AAAA-MM-DD' no fuso do aparelho. Nunca usar toISOString: em UTC, 22h já é amanhã. */
export type DataLocal = string

const doisDigitos = (n: number) => String(n).padStart(2, '0')

export function dataLocal(d: Date = new Date()): DataLocal {
  return `${String(d.getFullYear()).padStart(4, '0')}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

/** Meio-dia evita erro nos dias em que o relógio muda de horário. */
export function paraDate(data: DataLocal): Date {
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  const d = new Date(2000, mes - 1, dia, 12)
  d.setFullYear(ano, mes - 1, dia)
  return d
}

export function dataValida(valor: unknown): valor is DataLocal {
  return typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor) && dataLocal(paraDate(valor)) === valor
}

export function somarDias(data: DataLocal, n: number): DataLocal {
  const d = paraDate(data)
  d.setDate(d.getDate() + n)
  return dataLocal(d)
}

/** 0 = domingo. */
export const diaDaSemana = (data: DataLocal): number => paraDate(data).getDay()

export function idadeEm(nascimento: DataLocal, hoje: DataLocal): number {
  const anos = Number(hoje.slice(0, 4)) - Number(nascimento.slice(0, 4))
  return hoje.slice(5) < nascimento.slice(5) ? anos - 1 : anos
}

/** "18h42" */
export function hora(iso: string): string {
  const d = new Date(iso)
  return `${d.getHours()}h${doisDigitos(d.getMinutes())}`
}

/** "segunda, 21 de dezembro" */
export function dataPorExtenso(data: DataLocal): string {
  return paraDate(data)
    .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace('-feira', '')
}

/** "06/01" */
export const dataCurta = (data: DataLocal): string => `${data.slice(8)}/${data.slice(5, 7)}`

/** 150 → "2:30", 3903 → "1:05:03" */
export function cronometro(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos))
  const h = Math.floor(total / 3600)
  const min = Math.floor((total % 3600) / 60)
  const fim = `${h ? doisDigitos(min) : min}:${doisDigitos(total % 60)}`
  return h ? `${h}:${fim}` : fim
}

/** 150 → "2min30" */
export function duracao(segundos: number): string {
  const min = Math.floor(segundos / 60)
  const s = segundos % 60
  if (!min) return `${s} s`
  return s ? `${min}min${doisDigitos(s)}` : `${min} min`
}

function assinarDia(aoMudar: () => void) {
  let timer: ReturnType<typeof setTimeout>
  const agendar = () => {
    const agora = new Date()
    const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1)
    timer = setTimeout(conferir, amanha.getTime() - agora.getTime() + 50)
  }
  const conferir = () => {
    clearTimeout(timer)
    aoMudar()
    agendar()
  }
  agendar()
  // Com a tela apagada, o iOS congela o timer.
  document.addEventListener('visibilitychange', conferir)
  window.addEventListener('pageshow', conferir)
  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', conferir)
    window.removeEventListener('pageshow', conferir)
  }
}

/** A data de hoje, que muda sozinha à meia-noite e ao voltar para o app. */
export function useHoje(): DataLocal {
  return useSyncExternalStore(assinarDia, dataLocal)
}
