import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { calcularMetas } from '../../lib/metas'
import { ContaDasMetas } from './ContaDasMetas'

afterEach(cleanup)

const texto = (idade: number, alturaCm: number, pesoKg: number) => {
  const perfil = { sexo: 'feminino', objetivo: 'definir', dias: [1, 4] } as const
  const metas = calcularMetas({ ...perfil, idade, alturaCm, pesoKg, diasPorSemana: 2 })
  return render(<ContaDasMetas perfil={{ ...perfil, dias: [...perfil.dias] }} metas={metas} />).container.textContent
}

test('quando a meta sobe até o piso, a explicação diz isso em vez de "15% abaixo"', () => {
  expect(texto(88, 130, 49)).toMatch(/mínimo de 1\.200 kcal/)
  expect(texto(88, 130, 49)).not.toMatch(/15% abaixo/)
  cleanup()
  expect(texto(30, 170, 75)).toMatch(/15% abaixo/)
})
