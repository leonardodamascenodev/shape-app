import { dentro, LIMITES, type DadosPerfil, type Perfil, type Respostas } from '../../db/tipos'
import { dataLocal, dataValida, idadeEm } from '../../lib/datas'
import { podeDefinir } from '../../lib/metas'
import type { Preferencia } from '../treino/plano'
import { formatar, lerNumero } from '../../lib/numeros'

/** Respostas em andamento, como foram digitadas. */
export type Rascunho = {
  [C in 'nome' | 'nascimento' | 'altura' | 'peso' | 'cintura']: string
} & {
  [C in 'sexo' | 'objetivo' | 'minutos' | 'experiencia']: DadosPerfil[C] | null
} & {
  preferencia: Preferencia | null
} & Pick<DadosPerfil, 'dias' | 'prontidao' | 'limitacoes'>

export const rascunhoVazio: Rascunho = {
  nome: '',
  nascimento: '',
  sexo: null,
  altura: '',
  peso: '',
  cintura: '',
  objetivo: null,
  dias: [],
  minutos: null,
  experiencia: null,
  preferencia: null,
  prontidao: [],
  limitacoes: [],
}

export const rascunhoDe = (perfil: Perfil, pesoKg: number): Rascunho => ({
  ...perfil,
  altura: formatar(perfil.alturaCm),
  peso: formatar(pesoKg),
  cintura: '',
  preferencia: perfil.preferencia ?? null,
})

export const definirLiberado = (r: Rascunho): boolean =>
  dataValida(r.nascimento) &&
  podeDefinir({
    idade: idadeEm(r.nascimento, dataLocal()),
    alturaCm: lerNumero(r.altura) ?? 0,
    pesoKg: lerNumero(r.peso) ?? 0,
  })

/** Mudar idade, altura ou peso pode tornar inseguro um "definir" já escolhido. */
export const revisar = (r: Rascunho): Rascunho =>
  r.objetivo === 'definir' && !definirLiberado(r) ? { ...r, objetivo: null } : r

const faixa = (nome: string, texto: string, [min, max]: readonly [number, number], unidade: string) => {
  const n = lerNumero(texto)
  return n !== null && dentro(n, [min, max]) ? null : `Digite ${nome} entre ${min} e ${max} ${unidade}.`
}

/** A mensagem do que falta em cada campo, ou null quando está certo. */
export const validacao = {
  nome: (r) => (r.nome.trim() ? null : 'Digite seu nome ou apelido.'),
  nascimento: (r) => {
    if (!dataValida(r.nascimento)) return 'Escolha sua data de nascimento.'
    const idade = idadeEm(r.nascimento, dataLocal())
    if (idade < LIMITES.idade[0]) return 'O Shape é para quem já tem 16 anos. Antes disso, treine com um profissional por perto.'
    return idade > LIMITES.idade[1] ? 'Confira o ano de nascimento.' : null
  },
  sexo: (r) => (r.sexo ? null : 'Escolha uma opção.'),
  altura: (r) => faixa('a altura', r.altura, LIMITES.alturaCm, 'cm'),
  peso: (r) => faixa('o peso', r.peso, LIMITES.pesoKg, 'kg'),
  cintura: (r) => (r.cintura.trim() ? faixa('a cintura', r.cintura, LIMITES.cinturaCm, 'cm') : null),
  objetivo: (r) => (r.objetivo ? null : 'Escolha um objetivo.'),
  dias: (r) => (dentro(r.dias.length, LIMITES.dias) ? null : 'Escolha de 2 a 6 dias. O corpo precisa de pelo menos um de descanso.'),
  minutos: (r) => (r.minutos ? null : 'Escolha uma opção.'),
  experiencia: (r) => (r.experiencia ? null : 'Escolha uma opção.'),
  preferencia: (r) => (r.preferencia ? null : 'Escolha uma opção.'),
  prontidao: () => null,
  limitacoes: () => null,
} satisfies Record<keyof Rascunho, (r: Rascunho) => string | null>

export type Campo = keyof typeof validacao

/** Só chamar com o rascunho já validado. */
export function paraPerfil(r: Rascunho): DadosPerfil {
  return {
    nome: r.nome.trim(),
    nascimento: r.nascimento,
    sexo: r.sexo!,
    alturaCm: lerNumero(r.altura)!,
    objetivo: r.objetivo!,
    dias: [...r.dias].sort(),
    minutos: r.minutos!,
    experiencia: r.experiencia!,
    preferencia: r.preferencia!,
    prontidao: r.prontidao,
    limitacoes: r.limitacoes,
  }
}

export const paraRespostas = (r: Rascunho): Respostas => ({
  ...paraPerfil(r),
  pesoKg: lerNumero(r.peso)!,
  cinturaCm: lerNumero(r.cintura),
})
