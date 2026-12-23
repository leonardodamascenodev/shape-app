import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoTexto, Opcao } from '../../../components/controles'
import { criarAlimento } from '../../../db/dieta'
import type { AlimentoProprio } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { lerNumero } from '../../../lib/numeros'
import { MARCAS, type Marca } from '../marcas'
import { Campo, Ficha, Nota } from './partes'

const NOMES: Record<Marca, string> = {
  gluten: 'Glúten', leite: 'Leite', ovo: 'Ovo', peixe: 'Peixe', crustaceo: 'Camarão e frutos do mar', amendoim: 'Amendoim', castanha: 'Castanhas e nozes', soja: 'Soja', bovina: 'Carne bovina', porco: 'Porco', ave: 'Frango e outras aves', mel: 'Mel',
}
const VAZIO = { nome: '', porcao: '', kcal: '', prot: '', carbo: '', gord: '' }

/** Os valores do rótulo valem para a porção dele; o app guarda por 100 g. */
function ler(t: typeof VAZIO): { por100: AlimentoProprio['por100'] } | string {
  const n = (s: string) => lerNumero(s)
  const [porcao, kcal, prot, carbo, gord] = [n(t.porcao), n(t.kcal), n(t.prot), n(t.carbo), n(t.gord)]
  if (!t.nome.trim()) return 'Dê um nome ao alimento.'
  if (!porcao || kcal === null || prot === null || carbo === null || gord === null) return 'Preencha todos os números do rótulo. Se for zero, digite 0.'
  if (prot + carbo + gord > porcao * 1.02) return 'Proteína, carboidrato e gordura somam mais que a porção. Confira os números.'
  const conta = prot * 4 + carbo * 4 + gord * 9
  if (kcal > porcao * 9.1 || (conta > 40 && kcal < conta * 0.5)) return 'As calorias não combinam com os outros números. Use kcal, não kJ, e confira.'
  const em100 = (v: number) => Math.round((v / porcao) * 1000) / 10
  return { por100: { kcal: em100(kcal), prot: em100(prot), carbo: em100(carbo), gord: em100(gord) } }
}

export function NovoAlimento({ nome, aoCriar, aoVoltar }: { nome: string; aoCriar: (a: AlimentoProprio) => void; aoVoltar: () => void }) {
  const [t, setT] = useState({ ...VAZIO, nome })
  const [contem, setContem] = useState<Marca[]>([])
  const [conferi, setConferi] = useState(false)
  const [falta, setFalta] = useState('')
  const { executar, ocupado, erro } = useAcao()
  const campo = (c: keyof typeof VAZIO, rotulo: string, unidade: string) => <Campo rotulo={rotulo} unidade={unidade} valor={t[c]} aoMudar={(v) => setT((a) => ({ ...a, [c]: v }))} />
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        const lido = ler(t)
        if (typeof lido === 'string') return setFalta(lido)
        // Marcou que contém e não conferiu tudo: ainda não dá para dizer o que ele não contém.
        if (contem.length && !conferi) return setFalta('Confirme que leu a lista de ingredientes, ou desmarque o que ele contém.')
        setFalta('')
        let criado: AlimentoProprio
        void executar(async () => {
          criado = await criarAlimento({ nome: t.nome.trim(), ...lido, ...(conferi && { marcas: contem }) })
        }).then((ok) => ok && aoCriar(criado))
      }}
    >
      <Campo tipo="texto" rotulo="Nome" valor={t.nome} aoMudar={(v) => setT((a) => ({ ...a, nome: v }))} />
      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        {campo('porcao', 'Porção do rótulo', 'g')}
        {campo('kcal', 'Calorias', 'kcal')}
        {campo('prot', 'Proteína', 'g')}
        {campo('carbo', 'Carboidrato', 'g')}
        {campo('gord', 'Gordura total', 'g')}
      </div>
      <fieldset>
        <legend className="mb-2 text-[17px] font-semibold">O que ele contém?</legend>
        <div className="flex flex-wrap gap-2">
          {MARCAS.map((m) => (
            <Ficha key={m} ativa={contem.includes(m)} aoTocar={() => setContem(contem.includes(m) ? contem.filter((x) => x !== m) : [...contem, m])}>
              {NOMES[m]}
            </Ficha>
          ))}
        </div>
      </fieldset>
      <Opcao ativa={conferi} aoTocar={() => setConferi(!conferi)}>
        <span className="text-[17px] leading-snug font-semibold">Li a lista de ingredientes e marquei tudo o que ele contém</span>
      </Opcao>
      <Nota>Sem essa confirmação, o alimento não aparece para quem tem alergia ou restrição.</Nota>
      {(falta || erro) && <Aviso>{falta || erro}</Aviso>}
      <BotaoPrincipal type="submit" disabled={ocupado}>
        Salvar alimento
      </BotaoPrincipal>
      <BotaoTexto className="w-full" onClick={aoVoltar}>
        Voltar
      </BotaoTexto>
    </form>
  )
}
