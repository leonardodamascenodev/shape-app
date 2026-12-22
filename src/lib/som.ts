type SessaoAudio = { type: string }

let contexto: AudioContext | null = null

/** O modo "ambient" se mistura à música. Sem a garantia dele, o app fica mudo. */
function modoAmbiente(): boolean {
  const sessao = (navigator as Navigator & { audioSession?: SessaoAudio }).audioSession
  if (!sessao) return false
  try {
    sessao.type = 'ambient'
  } catch {
    return false
  }
  return sessao.type === 'ambient'
}

/** O iPhone só libera som criado durante um toque: chamar em "Iniciar" e a cada arraste. */
export function prepararSom(): void {
  if (!modoAmbiente()) return
  try {
    contexto ??= new AudioContext()
    if (contexto.state !== 'running') contexto.resume().catch(() => {})
  } catch {
    contexto = null
  }
}

function nota(c: AudioContext, frequencia: number, inicio: number) {
  const tom = c.createOscillator()
  const volume = c.createGain()
  tom.frequency.value = frequencia
  volume.gain.setValueAtTime(0, inicio)
  volume.gain.linearRampToValueAtTime(0.14, inicio + 0.02)
  volume.gain.exponentialRampToValueAtTime(0.001, inicio + 0.28)
  tom.connect(volume)
  volume.connect(c.destination)
  tom.start(inicio)
  tom.stop(inicio + 0.3)
}

/** Dois toques curtos e baixos, por cima da música. */
export function bipe(): void {
  const c = contexto
  if (!c || !modoAmbiente()) return
  const pedido = Date.now()
  const tocar = () => {
    // Se o som demorou a voltar, o aviso já não serve.
    if (Date.now() - pedido > 1000) return
    nota(c, 880, c.currentTime + 0.01)
    nota(c, 1175, c.currentTime + 0.22)
  }
  if (c.state === 'running') tocar()
  else c.resume().then(tocar, () => {})
}
