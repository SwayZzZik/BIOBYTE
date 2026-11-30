import { genome } from './chapters/genome'
import { cell } from './chapters/cell'
import { enzyme } from './chapters/enzyme'
import { population } from './chapters/population'
import { data } from './chapters/data'
import type { Chapter, ChapterId, MissionBody } from './types'
import { matching, sequence } from './content-builders'

export const chapters: Chapter[] = [genome, cell, enzyme, population, data]
export const campaign = chapters.flatMap((chapter) => chapter.missions)
export const chapterById = Object.fromEntries(chapters.map((chapter) => [chapter.id, chapter])) as Record<ChapterId, Chapter>
export const missionById = new Map(campaign.map((mission) => [mission.id, mission]))
export const firstMission = campaign[0].id

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-')
}

export function shiftDay(day: string, delta: number) {
  const date = new Date(day + 'T12:00:00')
  date.setDate(date.getDate() + delta)
  return dayKey(date)
}

const dailyPool: MissionBody[] = [
  { title: 'Дзеркало ДНК', difficulty: 1, context: 'Геномний сканер надіслав окремий контрольний рядок.',
    objective: 'Зібрати антипаралельну нитку ДНК.', theory: 'Пари ДНК — A ↔ T і C ↔ G. Опорну нитку подано в напрямку 3′ → 5′.',
    instruction: 'Заповни комплементарний рядок від 5′ до 3′.', hints: ['Перший символ C має пару G.', 'До кожної A підбери T.'],
    debrief: 'Контрольна нитка GCTTGA вирівнюється з опорною CGAACT.', challenge: sequence('complement', 'CGAACT') },
  { title: 'Черговий реактор', difficulty: 1, context: 'Ранкова перевірка підтверджує калібрування помпи.',
    objective: 'Прочитати швидкість у точці напівнасичення.', theory: 'За S = Kₘ швидкість дорівнює половині Vₘₐₓ.',
    instruction: 'Налаштуй концентрацію так, щоб швидкість дорівнювала приблизно 6 мкмоль/хв.',
    hints: ['Vₘₐₓ = 12 мкмоль/хв.', 'Спробуй S = 4 мМ.'], debrief: 'У точці напівнасичення S і Kₘ однакові.',
    challenge: { kind: 'simulation', model: 'enzyme-substrate' } },
  { title: 'Сигнал із ядра', difficulty: 1, context: 'Датчики переплутали клітинні адреси короткого маршруту.',
    objective: 'Розпізнати три клітинні структури.',
    theory: 'Ядерна оболонка оточує ядро, мембрана відмежовує клітину, а в рибосомі утворюється поліпептид.',
    instruction: 'Зістав кожну структуру з функцією.', hints: ['Утворення поліпептиду відбувається на рибосомі.', 'Плазматична мембрана сполучена з міжклітинним середовищем.'],
    debrief: 'Зовнішня мембрана й ядерна оболонка відділяють різні середовища.',
    challenge: matching([['Ядерна оболонка', 'Відмежовує вміст ядра'], ['Плазматична мембрана', 'Відмежовує клітину'], ['Рибосома', 'Синтезує поліпептид']]) },
  { title: 'Коротка вибірка', difficulty: 1, context: 'Термінал відновив три повні спостереження.',
    objective: 'Перевірити середнє за рядком коду.', theory: 'До середнього входять усі валідні числові значення, зокрема нуль.',
    instruction: 'Спрогнозуй відповідь програми.', hints: ['Додай три значення.', 'У знаменнику має бути 3.'],
    debrief: 'Сума 12, довжина 3, отже середнє дорівнює 4.',
    challenge: { kind: 'prediction', body: 'const values = [0, 2, 10]\nreturn (values[0] + values[1] + values[2]) / values.length', expected: 4 } },
  { title: 'Ранкова транскрипція', difficulty: 1, context: 'Канал РНК запитує контрольну перевірку.',
    objective: 'Упізнати комплементарні пари РНК з матрицею ДНК.', theory: 'РНК містить U. Комплементарна до T основа в РНК — A.',
    instruction: 'Запиши РНК у напрямку 5′ → 3′.',
    hints: ['Опорна нитка починається з A, тому перша основа РНК — U.', 'РНК тут починається з UC.'],
    debrief: 'Матриця AGCTA дає транскрипт UCGAU.', challenge: sequence('rna', 'AGCTA') },
]

export function dailyMission(day: string) {
  const serial = Math.round(Date.parse(day + 'T00:00:00Z') / 86_400_000)
  const index = (serial % dailyPool.length + dailyPool.length) % dailyPool.length
  return { id: `daily:${day}`, ...dailyPool[index] }
}
