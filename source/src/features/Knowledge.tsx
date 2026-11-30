import { useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { EmptyState, GameIcon, PageHeading } from '../components/ui'

const groups = ['Усі теми', 'JavaScript', 'Генетика', 'Клітина', 'Моделі', 'Дані'] as const
type Subject = typeof groups[number]
type Article = { title: string; group: Exclude<Subject, 'Усі теми'>; text: string; example?: string }
const articles: Article[] = [
  { title: 'Змінні та константи', group: 'JavaScript', text: 'const закріплює прив’язку імені до значення. let дозволяє присвоїти змінній інше значення. Називай змінні за тим, що вони означають.', example: 'const samples = 3\nlet checked = 0\nchecked += 1' },
  { title: 'Рядки та їхня довжина', group: 'JavaScript', text: 'Рядок зберігає текст. Квадратні дужки отримують символ за індексом, який починається з 0. Для латинських основ length дорівнює кількості символів.', example: 'const tag = "BIO"\ntag[0] // "B"\ntag.length // 3' },
  { title: 'Функції та return', group: 'JavaScript', text: 'Параметри — імена для вхідних значень. return завершує виклик і повертає результат. console.log показує повідомлення в консолі, а обчислений результат функція повертає через return.', example: 'function square(n) {\n  return n * n\n}\nsquare(3) // 9' },
  { title: 'Умови та логічні значення', group: 'JavaScript', text: 'if виконує блок за істинної умови. === порівнює значення й типи. && вимагає обох умов, || допускає одну, а ! заперечує.', example: 'const hasRecord = true\nconst reading = 8\nif (hasRecord && reading > 5) {\n  console.log("Значення вище порога")\n}' },
  { title: 'Цикли та накопичення', group: 'JavaScript', text: 'for…of перебирає значення рядка або масиву. Звичайний for з індексом дає доступ до позиції. Змінна-накопичувач зберігає проміжний результат між ітераціями.', example: 'let total = 0\nfor (const value of [2, 5, 1]) {\n  total += value\n}\n// total = 8' },
  { title: 'Масиви, map і filter', group: 'JavaScript', text: 'Масив зберігає впорядковану колекцію. map викликає функцію для кожного елемента та збирає результати. filter залишає елементи, які відповідають умові.', example: 'const values = [1, 2, 3]\nvalues.map(x => x * 2) // [2, 4, 6]\nvalues.filter(x => x > 1) // [2, 3]' },
  { title: 'Налагодження', group: 'JavaScript', text: 'Почни з малого прикладу, для якого знаєш відповідь. Додай console.log біля підозрілого обчислення й порівняй етапи. Окремо перевір граничні значення та порожні входи.', example: 'const signal = 0\nconsole.log("Вимірювання", signal)\nconsole.log(signal === null) // false' },
  { title: 'ДНК і комплементарність', group: 'Генетика', text: 'Основи A і T та C і G утворюють пари в подвійній спіралі. Ланцюги мають протилежні напрямки від 5′ до 3′. Читай позначення напрямків перед побудовою нового рядка.' },
  { title: 'Транскрипція та РНК', group: 'Генетика', text: 'РНК-полімераза рухається за матричною ДНК від 3′ до 5′. Вона будує РНК у напрямку 5′ → 3′, підбираючи U до A, A до T, G до C і C до G.' },
  { title: 'Частка GC', group: 'Генетика', text: 'Частка GC = 100 × (кількість G + кількість C) / довжина послідовності. Відсоток дозволяє порівнювати довжини, але не описує розташування основ. Для порожньої послідовності частку математично не визначено.' },
  { title: 'Органели еукаріотів', group: 'Клітина', text: 'Ядро містить більшість ДНК, мітохондрії виробляють АТФ шляхом окисного фосфорилювання, рибосоми синтезують поліпептиди. Апарат Ґольджі змінює й сортує частину білків і ліпідів.' },
  { title: 'Мембранний транспорт і АТФ', group: 'Клітина', text: 'Пасивне переміщення відбувається за відповідним градієнтом. Активне перенесення може використовувати гідроліз АТФ або енергію іншого градієнта. Навчальна модель обмежується нейтральною речовиною й помпою, що споживає АТФ.' },
  { title: 'Рівняння Міхаеліса — Ментен', group: 'Моделі', text: 'v = Vₘₐₓ × S / (Kₘ + S). S і Kₘ — концентрації, v та Vₘₐₓ мають одиниці швидкості. За S = Kₘ маємо v = Vₘₐₓ / 2. Ця модель описує початкову швидкість у відповідних умовах, з одним субстратом і без інгібування.' },
  { title: 'Логістичне зростання', group: 'Моделі', text: 'Неперервна модель dN/dt = rN(1 − N/K) має розв’язок N(t) = K / [1 + (K/N₀ − 1) e⁻ʳᵗ] за N₀ > 0. N₀ = 0 утримує N(t) = 0. Ми вважаємо r і K сталими та відображаємо значення через рівні часові проміжки.' },
  { title: 'Алелі та мінливість', group: 'Моделі', text: 'Алелі — варіанти генетичної послідовності в певному локусі. У моделі p′ = p(1 − u) + (1 − p)v, де u і v описують переходи між двома алелями. Модель детермінована й не враховує міграцію, добір або випадковий дрейф.' },
  { title: 'Середнє та пропущені значення', group: 'Дані', text: 'Середнє арифметичне = сума / кількість. Нуль — спостереження. Пропущені вимірювання можуть мати окрему позначку null. Для порожньої вибірки арифметичне середнє не визначене.' },
  { title: 'Квартилі й потенційні викиди', group: 'Дані', text: 'У цій грі Q₁ і Q₃ — медіани нижньої й верхньої половин впорядкованих даних. Правило 1,5 IQR позначає точки для перевірки. Зберігай джерело, одиниці та пояснення будь-якого вилучення.' },
  { title: 'Як читати графік', group: 'Дані', text: 'Спочатку знайди назви осей та одиниці. Перевір масштаб, легенду і позначку поточного вимірювання. Пунктир може представляти ліміт, базову траєкторію або збережену криву.' },
]

export function KnowledgePage() {
  const [subject, setSubject] = useState<Subject>('Усі теми')
  const [query, setQuery] = useState('')
  const clean = query.trim().toLocaleLowerCase('uk-UA')
  const visible = articles.filter((entry) => (subject === 'Усі теми' || entry.group === subject) &&
    (entry.title + ' ' + entry.text + ' ' + (entry.example ?? '')).toLocaleLowerCase('uk-UA').includes(clean))
  return <div className="page-enter">
    <PageHeading eyebrow="ДОВІДНИК ОПЕРАТОРА" title="База знань" description="Короткі пояснення, формули та приклади з лабораторних місій." />
    <div className="knowledge-controls">
      <div className="filter-tabs" aria-label="Теми довідника">{groups.map((group) => <button key={group} type="button" className={subject === group ? 'active' : ''}
        aria-pressed={subject === group} onClick={() => setSubject(group)}>{group}</button>)}</div>
      <label className="search-field"><Search size={18} /><input aria-label="Пошук у базі знань" placeholder="Пошук терміна" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    </div>
    {visible.length ? <div className="reference-list">{visible.map((entry) => <details className="panel reference-card" key={entry.title}>
      <summary><span className="mission-symbol"><GameIcon name={entry.group === 'JavaScript' ? 'code' : entry.group === 'Генетика' ? 'dna' : 'book'} size={19} /></span>
        <strong>{entry.title}</strong><span className="tag">{entry.group}</span><ChevronDown className="reference-caret" size={18} /></summary>
      <div><p>{entry.text}</p>{entry.example && <pre className="code-example"><code>{entry.example}</code></pre>}</div>
    </details>)}</div> : <div className="panel"><EmptyState icon="scan" title="Термін не знайдено">Зміни запит або вибери іншу тему.</EmptyState></div>}
  </div>
}
