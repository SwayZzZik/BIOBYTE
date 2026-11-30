export const nf = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 })
export const calendarDate = (value: string, long = false) => new Date(value.length === 10 ? value + 'T12:00:00' : value).toLocaleDateString('uk-UA', {
  day: 'numeric', month: long ? 'long' : 'short', ...(long ? { year: 'numeric' } : {}),
})
export const clockTime = (time: string) => new Date(time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
export const missionIndex = (number: number) => String(number).padStart(2, '0')

export function duration(value: number) {
  if (value <= 0) return '0 хв'
  const minutes = Math.floor(value / 60_000)
  if (minutes === 0) return nf.format(Math.max(1, Math.round(value / 1000))) + ' с'
  return minutes < 60 ? minutes + ' хв' : Math.floor(minutes / 60) + ' год ' + (minutes % 60) + ' хв'
}

export function downloadJson(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function readJsonFile(file: File) {
  if (file.size > 12_000_000) throw new Error('Файл завеликий. Максимальний розмір — 12 МБ.')
  return file.text()
}
