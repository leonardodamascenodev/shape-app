import { expect, test } from 'vitest'
import { estaInstalado } from './standalone'

function janela(opcoes: { standaloneIOS?: boolean; modoStandalone?: boolean }) {
  return {
    navigator: { standalone: opcoes.standaloneIOS },
    matchMedia: (consulta: string) => ({
      matches: consulta === '(display-mode: standalone)' && !!opcoes.modoStandalone,
    }),
  } as unknown as Window
}

test('reconhece o app aberto pelo ícone no iOS', () => {
  expect(estaInstalado(janela({ standaloneIOS: true }))).toBe(true)
})

test('reconhece o app pelo display-mode', () => {
  expect(estaInstalado(janela({ modoStandalone: true }))).toBe(true)
})

test('aba comum do navegador não conta como instalado', () => {
  expect(estaInstalado(janela({ standaloneIOS: false }))).toBe(false)
  expect(estaInstalado(janela({}))).toBe(false)
})
