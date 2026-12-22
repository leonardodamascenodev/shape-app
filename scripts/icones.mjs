// Gera os PNGs do app a partir de assets/icone.svg.
// O desenho cabe na área segura central, então o mesmo SVG serve ao maskable.
import sharp from 'sharp'

const saidas = {
  'apple-touch-icon.png': 180,
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-512.png': 512,
}

await Promise.all(
  Object.entries(saidas).map(([nome, lado]) =>
    sharp('assets/icone.svg', { density: 144 }).resize(lado, lado).png().toFile(`public/icons/${nome}`),
  ),
)
