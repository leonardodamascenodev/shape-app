import { screen, within } from '@testing-library/react'
import { beforeEach } from 'vitest'
import { TOQUE_DUPLO } from '../../components/Painel'
import { concluirOnboarding } from '../../db/acoes'
import { banco } from '../../db/banco'
import { salvarRespostas } from '../../db/dieta'
import { pessoa } from '../../db/teste'
import type { RespostasDieta } from '../../db/tipos'
import { prepararApp } from '../../testes'

const respostas: RespostasDieta = { quantas: 5, horarios: {}, restricoes: [], naoComo: [], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 60, modo: 'equilibrado' }
export const HOJE = '2026-01-08'
export const comDieta = (r: Partial<RespostasDieta> = {}) => salvarRespostas({ ...respostas, ...r })
export const doDia = async (slot: string) => (await banco.cardapio.get(HOJE))!.refeicoes.find((r) => r.slot === slot)!
export const cartao = async () => within(await screen.findByRole('region', { name: 'Próxima refeição' }))
export const painel = async () => within(await screen.findByRole('dialog'))
export const texto = () => document.querySelector('main')!.textContent!

export function prepararDieta() {
  prepararApp()
  TOQUE_DUPLO.ms = 0
  beforeEach(() => concluirOnboarding(pessoa))
}
