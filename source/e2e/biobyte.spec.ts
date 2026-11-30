import { readFile } from 'node:fs/promises'
import { chromium, expect, test, type Page } from '@playwright/test'
import { campaign, dailyMission, dayKey } from '../src/game/campaign'
import type { TestCase } from '../src/game/types'
import { parseBackup } from '../src/persistence/schema'
import { solve } from './solutions'

const activity = '/#/achievements'
const official = (id: string) => '/#/mission/' + id

async function begin(page: Page, name: string, full = false) {
  await page.goto('/')
  if (full) {
    await page.getByRole('button', { name: 'Розпочати операцію' }).click()
    await expect(page.getByRole('dialog')).toContainText('Основні системи · відключено')
    await page.getByRole('button', { name: 'Продовжити до профілю' }).click()
    await page.getByRole('button', { name: 'Лабораторний робот' }).click()
  } else await page.getByRole('button', { name: 'Пропустити вступ' }).click()
  await page.getByLabel('Ім’я оператора').fill(name)
  await page.getByRole('button', { name: 'Почати навчальну місію' }).click()
  await expect(page).toHaveURL(/mission\/g-1/)
}

async function completeFirstThree(page: Page) {
  for (const mission of campaign.slice(0, 3)) {
    await page.goto(official(mission.id))
    if (mission.challenge.kind === 'boss') throw new Error('Unexpected boss')
    await solve(page, mission.challenge)
    await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
  }
}

test('новий профіль проходить вступ, працює в Monaco та зберігає відзнаки', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await begin(page, 'Марія-17', true)
  await expect(page.getByRole('heading', { name: 'Відновлення ланцюга' })).toBeVisible()
  await completeFirstThree(page)
  await page.getByRole('link', { name: 'Наступна місія' }).click()
  await expect(page).toHaveURL(/mission\/g-4/)
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Запустити код' }).click()
  await expect(page.getByText('Результат відрізняється від очікуваного.', { exact: false })).toBeVisible()
  await page.locator('.monaco-editor .view-lines').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('function countBase(dna, base) { console.log("готово"); return [...dna].filter(x => x === base).length }')
  await page.getByRole('button', { name: 'Запустити код' }).click()
  await expect(page.getByText('готово', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Редактор коду' })).toBeVisible()
  await page.getByRole('button', { name: 'Перевірити розв’язок' }).click()
  await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
  await page.goto(activity)
  await page.getByRole('button', { name: 'Відкриті', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Код працює' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Перший сигнал' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('2 / 17 відкрито')).toBeVisible()
  await page.goto('/#/stats')
  await expect(page.getByText('4 / 30', { exact: true })).toBeVisible()
  await expect(page.getByText('540 XP', { exact: true })).toBeVisible()
  await page.goto(official('g-5'))
  await expect(page.getByRole('heading', { name: 'Частка GC' })).toBeVisible()
  expect(errors).toEqual([])
})

test('на мобільному проходять усі 30 місій і фінал кампанії', async ({ page }) => {
  test.setTimeout(130_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await begin(page, 'Астра')
  await expect(page.getByRole('button', { name: 'Відкрити меню' })).toBeVisible()
  for (const [i, mission] of campaign.entries()) {
    await test.step(mission.title, async () => {
      if (i) await page.getByRole('link', { name: 'Наступна місія' }).click()
      await expect(page).toHaveURL(new RegExp('mission/' + mission.id + '$'))
      const challenge = mission.challenge
      if (challenge.kind === 'boss') {
        for (const [index, stage] of challenge.stages.entries()) {
          await expect(page.locator('[aria-current="step"]')).toContainText(stage.title)
          if (mission.id === 'g-6' && index === 1) {
            await page.reload()
            await expect(page.locator('[aria-current="step"]')).toContainText(stage.title)
          }
          await solve(page, stage.challenge)
        }
        await expect(page.getByText('СЕКТОР ВІДНОВЛЕНО')).toBeVisible()
      } else {
        await solve(page, challenge)
        await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
      }
    })
  }
  await page.getByRole('link', { name: 'Фінальний запис' }).click()
  await expect(page.getByRole('heading', { name: 'Код життя' })).toBeVisible()
  await expect(page.getByText('30 / 30 місій')).toBeVisible()
  await page.goto('/')
  await expect(page.getByText('КОМПЛЕКС ВІДНОВЛЕНО')).toBeVisible()
  await expect(page.locator('.sector-card.done')).toHaveCount(5)
  const horizontal = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(horizontal).toBe(0)
})

test('створює, перевіряє, дублює та імпортує власний протокол', async ({ page }) => {
  await begin(page, 'Авторка')
  await page.goto('/#/editor')
  await page.getByRole('button', { name: 'Нова місія' }).click()
  await page.getByLabel('Назва місії').fill('Сума проби')
  await page.getByLabel('Тип місії').selectOption('prediction')
  await page.getByLabel('Інструкція', { exact: true }).fill('Введи суму двох чисел.')
  await page.getByLabel('Навчальний матеріал').fill('Масив має індекси від нуля.')
  await page.getByLabel('Підказка 1').fill('Прочитай перший елемент.')
  await page.getByLabel('Підказка 2').fill('Додай обидва.')
  await page.getByRole('button', { name: 'Попередній перегляд' }).click()
  await page.getByLabel('Очікуваний вивід', { exact: true }).fill('4')
  await page.getByRole('button', { name: 'Перевірити прогноз' }).click()
  await expect(page.getByRole('heading', { name: 'Попередній перегляд завершено' })).toBeVisible()
  await page.getByRole('button', { name: 'Повернутися до форми' }).click()
  await page.getByRole('button', { name: 'Зберегти місію' }).click()
  await expect(page.getByRole('heading', { name: 'Сума проби' })).toBeVisible()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Експортувати: Сума проби' }).click()
  const download = await downloadEvent
  const path = await download.path()
  const raw = await readFile(path!)
  await page.getByLabel('Файл місії').setInputFiles({ name: 'mission.json', mimeType: 'application/json', buffer: raw })
  await expect(page.getByRole('heading', { name: 'Сума проби', exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: 'Дублювати: Сума проби', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Сума проби (копія)' })).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'Грати', exact: true }).first().click()
  await page.getByLabel('Очікуваний вивід', { exact: true }).fill('4')
  await page.getByRole('button', { name: 'Перевірити прогноз' }).click()
  await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
})

test('JSON прогресу переноситься в чистий профіль браузера', async ({ page, browser }) => {
  await begin(page, 'Імпорт-Тест')
  const first = campaign[0].challenge
  if (first.kind === 'boss') throw new Error('Unexpected boss')
  await solve(page, first)
  await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
  await page.goto('/#/settings')
  const futureDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Експортувати прогрес' }).click()
  const download = await futureDownload
  const bytes = await readFile((await download.path())!)
  expect(parseBackup(bytes.toString()).profiles[0].records['g-1'].stars).toBe(3)

  const clean = await browser.newContext()
  try {
    const target = await clean.newPage()
    await target.goto(new URL('/#/settings', page.url()).href)
    const upload = target.getByLabel('Файл прогресу')
    await upload.setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
    await expect(target.getByRole('alert')).toContainText('Не вдалося прочитати збереження')
    await upload.setInputFiles({ name: 'import.json', mimeType: 'application/json', buffer: bytes })
    await expect(target.getByText('Імпортовані профілі додано до локального сховища.')).toBeVisible()
    await target.goto(new URL('/#/stats', target.url()).href)
    await expect(target.getByText('1 / 30', { exact: true })).toBeVisible()
    await expect(target.getByText('135 XP', { exact: true })).toBeVisible()
  } finally { await clean.close() }
})

test('щоденна місія зберігає один бонус за дату', async ({ page }) => {
  await begin(page, 'Чергова')
  await page.goto('/#/daily')
  await page.getByRole('link', { name: 'Почати щоденну місію' }).click()
  const localDate = await page.evaluate(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const mission = dailyMission(localDate || dayKey())
  await solve(page, mission.challenge)
  await expect(page.getByText('+40 XP', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'До щоденних місій' }).click()
  await expect(page.getByText('Сьогодні завершено')).toBeVisible()
  await page.getByRole('link', { name: 'Зіграти повторно' }).click()
  await solve(page, mission.challenge)
  await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
  await expect(page.getByText('+40 XP', { exact: true })).toHaveCount(0)
})

test('ізольований виконавець повертає помилки та переживає нескінченний цикл', async ({ page }) => {
  await page.goto('/')
  const run = (source: string, cases: TestCase[] = [{ args: [2], expected: 4 }]) =>
    page.evaluate(async (encoded: string) => {
      const { source, cases } = JSON.parse(encoded) as { source: string; cases: TestCase[] }
      const url = '/src/workers/execute.ts'
      const { execute } = await import(url) as typeof import('../src/workers/execute')
      return execute(source, 'double', cases)
    }, JSON.stringify({ source, cases }))

  const first = await run('function double(x) { console.log("ввід", x); return x * 2 }', [{ args: [2], expected: 4 }, { args: [-3], expected: -6 }])
  expect(first.status).toBe('passed')
  expect(first.tests).toHaveLength(2)
  expect(first.logs[0].text).toBe('ввід 2')
  expect((await run('function double(x) { return x }')).status).toBe('failed')
  expect((await run('function double( {')).status).toBe('syntax')
  expect((await run('function double(x) { throw new Error("помилка") }')).status).toBe('runtime')
  expect((await run('function other() {}')).status).toBe('missing')
  expect((await run('function double(x) { return [typeof fetch, typeof indexedDB, typeof send] }',
    [{ args: [2], expected: ['undefined', 'undefined', 'undefined'] }])).status).toBe('passed')
  const hanging = run('function double() { while (true) {} }')
  await expect(page.getByRole('heading', { name: 'Командний центр' })).toBeVisible()
  expect((await hanging).status).toBe('timeout')
  expect((await run('function double(x) { return x * 2 }')).status).toBe('passed')
  await expect(page.locator('iframe[title="Ізольоване виконання JavaScript"]')).toHaveCount(0)
})

test('профіль, тема та прогрес переживають перезапуск Chromium', async ({ baseURL }, info) => {
  const launch = () => chromium.launchPersistentContext(info.outputPath('browser-profile'), {
    baseURL, executablePath: process.env.BIOBYTE_CHROMIUM || undefined, headless: true,
  })
  const first = await launch()
  try {
    const page = first.pages()[0]
    await begin(page, 'Незгасний сигнал')
    const challenge = campaign[0].challenge
    if (challenge.kind === 'boss') throw new Error('Unexpected boss')
    await solve(page, challenge)
    await expect(page.getByText('ОПЕРАЦІЮ ЗАВЕРШЕНО')).toBeVisible()
    await page.goto('/#/settings')
    await page.getByLabel('Тема', { exact: true }).selectOption('light')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  } finally { await first.close() }

  const second = await launch()
  try {
    const page = second.pages()[0]
    await page.goto('/#/stats')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByText('135 XP', { exact: true })).toBeVisible()
    await page.goto(official('g-2'))
    await expect(page.getByRole('heading', { name: 'Комплементарна нитка' })).toBeVisible()
  } finally { await second.close() }
})
