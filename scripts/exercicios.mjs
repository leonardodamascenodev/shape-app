// Baixa as fotos do free-exercise-db (domínio público) e gera public/exercicios/<id>-<0|1>.webp.
// Para acrescentar um exercício: inclua aqui o id do app e a pasta no banco de fotos.
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const ORIGEM = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises'
const FOTOS = {
  'supino-reto': 'Barbell_Bench_Press_-_Medium_Grip',
  'supino-inclinado-halteres': 'Incline_Dumbbell_Press',
  'supino-inclinado-maquina': 'Leverage_Incline_Chest_Press',
  'supino-maquina': 'Machine_Bench_Press',
  'crucifixo-maquina': 'Butterfly',
  'desenvolvimento-halteres': 'Dumbbell_Shoulder_Press',
  'desenvolvimento-maquina': 'Machine_Shoulder_Military_Press',
  'elevacao-lateral-halteres': 'Side_Lateral_Raise',
  'elevacao-lateral-polia': 'Cable_Seated_Lateral_Raise',
  'remada-curvada': 'Bent_Over_Barbell_Row',
  'remada-unilateral': 'One-Arm_Dumbbell_Row',
  'remada-peito-apoiado': 'Lying_T-Bar_Row',
  'remada-baixa': 'Seated_Cable_Rows',
  'puxada-frontal': 'Wide-Grip_Lat_Pulldown',
  'barra-fixa': 'Pullups',
  'puxada-neutra': 'V-Bar_Pulldown',
  'face-pull': 'Face_Pull',
  'rosca-direta': 'Barbell_Curl',
  'rosca-martelo': 'Hammer_Curls',
  'rosca-inclinada': 'Incline_Dumbbell_Curl',
  'triceps-testa': 'Lying_Triceps_Press',
  'triceps-corda': 'Triceps_Pushdown_-_Rope_Attachment',
  'agachamento-livre': 'Barbell_Squat',
  'agachamento-hack': 'Hack_Squat',
  'agachamento-bulgaro': 'Split_Squat_with_Dumbbells',
  'leg-press': 'Leg_Press',
  stiff: 'Romanian_Deadlift',
  'elevacao-pelvica': 'Barbell_Hip_Thrust',
  'cadeira-abdutora': 'Thigh_Abductor',
  'gluteo-polia': 'One-Legged_Cable_Kickback',
  'cadeira-extensora': 'Leg_Extensions',
  'mesa-flexora': 'Lying_Leg_Curls',
  'panturrilha-em-pe': 'Standing_Calf_Raises',
  'panturrilha-sentado': 'Seated_Calf_Raise',
  'elevacao-pernas': 'Hanging_Leg_Raise',
  'abdominal-polia': 'Cable_Crunch',
  prancha: 'Plank',
  'supino-halteres': 'Dumbbell_Bench_Press',
  'crucifixo-inverso': 'Reverse_Machine_Flyes',
  'cadeira-flexora': 'Seated_Leg_Curl',
  'remada-maquina': 'Leverage_Iso_Row',
  'rosca-polia': 'Standing_Biceps_Cable_Curl',
  'stiff-smith': 'Smith_Machine_Stiff-Legged_Deadlift',
  'abdominal-maquina': 'Ab_Crunch_Machine',
  'rosca-martelo-polia': 'Cable_Hammer_Curls_-_Rope_Attachment',
  'rosca-scott-maquina': 'Machine_Preacher_Curls',
  'supino-smith': 'Smith_Machine_Bench_Press',
}

/** Tiradas quase no escuro: sem clarear, não dá para ver o aparelho. */
const ESCURAS = ['remada-maquina', 'supino-inclinado-maquina', 'elevacao-lateral-polia', 'agachamento-hack']

await mkdir('public/exercicios', { recursive: true })
for (const [id, pasta] of Object.entries(FOTOS)) {
  await Promise.all(
    [0, 1].map(async (i) => {
      const resposta = await fetch(`${ORIGEM}/${pasta}/${i}.jpg`)
      if (!resposta.ok) throw new Error(`${pasta}/${i}.jpg: ${resposta.status}`)
      const original = sharp(Buffer.from(await resposta.arrayBuffer()))
      if (ESCURAS.includes(id)) original.gamma(1, 1.7)
      await original
        .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 70 })
        .toFile(`public/exercicios/${id}-${i}.webp`)
    }),
  )
}
