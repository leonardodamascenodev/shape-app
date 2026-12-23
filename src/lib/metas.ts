export type Sexo = 'masculino' | 'feminino'
export type Objetivo = 'ganhar' | 'manter' | 'definir'

export type Metas = {
  /** Peso usado na conta: as metas não mudam a cada pesagem. */
  pesoBase: number
  tmb: number
  gasto: number
  kcal: number
  proteina: number
  gordura: number
  carbo: number
  aguaMl: number
}

type Corpo = { alturaCm: number; pesoKg: number }
type Entrada = Corpo & { sexo: Sexo; objetivo: Objetivo; idade: number; diasPorSemana: number }

const AJUSTE: Record<Objetivo, number> = { ganhar: 1.075, manter: 1, definir: 0.85 }

/** Menos que isso, só com acompanhamento profissional. */
export const PISO_KCAL: Record<Sexo, number> = { feminino: 1200, masculino: 1500 }

export const fatorAtividade = (dias: number): number => (dias <= 3 ? 1.375 : dias <= 5 ? 1.55 : 1.725)

const metros2 = (alturaCm: number) => (alturaCm / 100) ** 2

export function calcularMetas({ sexo, objetivo, idade, alturaCm, pesoKg, diasPorSemana }: Entrada): Metas {
  const tmb = 10 * pesoKg + 6.25 * alturaCm - 5 * idade + (sexo === 'masculino' ? 5 : -161)
  const gasto = tmb * fatorAtividade(diasPorSemana)
  const alvo = Math.min(Math.max(gasto * AJUSTE[objetivo], PISO_KCAL[sexo]), gasto + 500)
  let kcal = Math.round(alvo / 50) * 50
  if (kcal < tmb) kcal = Math.ceil(tmb / 50) * 50
  if (kcal > gasto + 500) kcal -= 50

  // Com IMC acima de 30, gramas por quilo do peso total dariam metas absurdas.
  const pesoAjustado = Math.min(pesoKg, 30 * metros2(alturaCm))
  // Com poucas calorias, proteína e gordura encolhem juntas para sobrar carboidrato.
  const fator = Math.min(1, (0.9 * kcal) / (pesoAjustado * (2 * 4 + 0.95 * 9)))
  const proteina = Math.round(2 * pesoAjustado * fator)
  const gordura = Math.round(0.95 * pesoAjustado * fator)

  return {
    pesoBase: pesoKg,
    tmb: Math.round(tmb),
    gasto: Math.round(gasto),
    kcal,
    proteina,
    gordura,
    carbo: Math.round((kcal - proteina * 4 - gordura * 9) / 4),
    aguaMl: Math.round((37.5 * pesoAjustado) / 100) * 100,
  }
}

/** A meta ficou acima do que o objetivo pedia, por causa do piso. */
export function subiuAoPiso({ sexo, objetivo }: { sexo: Sexo; objetivo: Objetivo }, { gasto, kcal }: Metas): boolean {
  const pedido = gasto * AJUSTE[objetivo]
  // 25 kcal é a folga do arredondamento.
  return pedido < PISO_KCAL[sexo] - 25 && kcal > pedido + 25
}

/** Corte de calorias só para adultos que não estão abaixo do peso. */
export function podeDefinir({ idade, alturaCm, pesoKg }: Corpo & { idade: number }): boolean {
  return idade >= 18 && pesoKg / metros2(alturaCm) >= 18.5
}

// ---- Pausa no treino ----

/** Como é o dia fora da academia. */
export const MOVIMENTOS = {
  sentado: { nome: 'Quase todo sentado', detalhe: 'Estudo ou trabalho sentado, e pouca caminhada.', fator: 1.2 },
  anda: { nome: 'Ando um pouco', detalhe: 'Caminho no dia a dia ou fico parte do tempo em pé.', fator: 1.375 },
  puxado: { nome: 'Trabalho que puxa', detalhe: 'De pé o dia todo, carregando ou andando muito.', fator: 1.55 },
} as const
export type Movimento = keyof typeof MOVIMENTOS

/** Sem os treinos, mira manutenção. A proteína fica, para segurar o músculo. */
export function metasSemTreinar(metas: Metas, sexo: Sexo, dias: number, movimento: Movimento): Metas {
  // Parar de treinar nunca aumenta o gasto.
  const gasto = metas.tmb * Math.min(MOVIMENTOS[movimento].fator, fatorAtividade(dias))
  const kcal = Math.round(Math.max(gasto, PISO_KCAL[sexo]) / 50) * 50
  const proteina = Math.min(metas.proteina, Math.round((0.35 * kcal) / 4))
  const gordura = Math.min(metas.gordura, Math.round((0.35 * kcal) / 9))
  return { ...metas, gasto: Math.round(gasto), kcal, proteina, gordura, carbo: Math.round((kcal - proteina * 4 - gordura * 9) / 4) }
}
