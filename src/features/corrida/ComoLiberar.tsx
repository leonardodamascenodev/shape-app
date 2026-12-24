/** O que fazer quando o iPhone nega a localização. */
export function ComoLiberar() {
  return (
    <div className="space-y-3 text-[17px] leading-snug">
      <p>O iPhone negou a localização. Para liberar:</p>
      <ol className="list-decimal space-y-2 pl-6">
        <li>Abra os Ajustes do iPhone.</li>
        <li>Toque em Privacidade e Segurança → Serviços de Localização, e deixe ligado.</li>
        <li>Toque em Sites do Safari, escolha Durante o Uso e ligue Localização Precisa.</li>
        <li>Feche o Shape, abra pelo ícone e tente de novo.</li>
      </ol>
      <p className="font-semibold">Não apague o ícone do Shape para resolver isso: seus dados iriam junto. Salve um backup antes.</p>
    </div>
  )
}
