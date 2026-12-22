import { useId, useState, type ChangeEvent } from 'react'
import { Aviso, BotaoPrincipal, BotaoTexto } from '../../components/controles'
import { ErroBackup, lerBackup, restaurarBackup, type Backup } from '../../db/backup'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

type Props = {
  rotulo: string
  /** Há dados no aparelho que seriam trocados. */
  substitui: boolean
  aoTerminar?: () => void
}

export function ImportarBackup({ rotulo, substitui, aoTerminar }: Props) {
  const id = useId()
  const [backup, setBackup] = useState<Backup | null>(null)
  const { executar, erro, ocupado } = useAcao()

  function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    // Limpa o campo: escolher o mesmo arquivo de novo precisa funcionar.
    e.target.value = ''
    if (!arquivo) return
    setBackup(null)
    void executar(async () => {
      const texto = await arquivo.text().catch(() => {
        throw new ErroBackup('Não consegui ler esse arquivo. Se ele estiver no iCloud, baixe e tente de novo.')
      })
      setBackup(lerBackup(texto))
    })
  }

  if (backup) {
    const { perfil, treinosFeitos, pesos } = backup.dados
    const { nome } = perfil![0] as unknown as Perfil
    const data = new Date(backup.exportadoEm).toLocaleDateString('pt-BR', { dateStyle: 'long' })
    return (
      <div className="rounded-[20px] bg-superficie p-5">
        <p className="text-[19px] leading-snug font-semibold">
          Backup de {nome}, feito em {data}
        </p>
        <p className="mt-1 text-[17px] leading-snug text-texto-2">
          {quantos(treinosFeitos!.length, 'treino', 'treinos')} e {quantos(pesos!.length, 'pesagem', 'pesagens')}.
          {substitui && ' Ele substitui tudo o que está neste aparelho, e não dá para desfazer.'}
        </p>
        {erro && (
          <div className="mt-3">
            <Aviso>{erro}</Aviso>
          </div>
        )}
        <BotaoPrincipal
          className="mt-4"
          disabled={ocupado}
          onClick={async () => {
            if (await executar(() => restaurarBackup(backup))) {
              setBackup(null)
              aoTerminar?.()
            }
          }}
        >
          {substitui ? 'Substituir meus dados' : 'Restaurar backup'}
        </BotaoPrincipal>
        <BotaoTexto className="mt-1 w-full" disabled={ocupado} onClick={() => setBackup(null)}>
          Cancelar
        </BotaoTexto>
      </div>
    )
  }

  return (
    <div>
      <input id={id} type="file" accept=".json,application/json" onChange={escolher} className="peer sr-only" />
      <label
        htmlFor={id}
        className="flex min-h-13 w-full cursor-pointer items-center justify-center rounded-2xl bg-controle px-5 text-[17px] font-semibold transition-transform peer-focus-visible:outline-3 peer-focus-visible:outline-acento-texto active:scale-[0.98]"
      >
        {rotulo}
      </label>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
    </div>
  )
}
