let audio: AudioContext | undefined

export function playSound(enabled: boolean, boss = false) {
  if (!enabled || !globalThis.AudioContext) return
  try {
    audio ??= new AudioContext()
    const context = audio
    void context.resume().then(() => {
      const start = context.currentTime
      const notes = boss ? [440, 554.37, 659.25, 880] : [523.25, 698.46]
      for (const [index, note] of notes.entries()) {
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        const at = start + index * 0.075
        oscillator.frequency.value = note
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.exponentialRampToValueAtTime(0.06, at + 0.018)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.19)
        oscillator.connect(gain)
        gain.connect(context.destination)
        oscillator.start(at)
        oscillator.stop(at + 0.2)
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
      }
    }).catch(() => { /* Audio can be disabled by browser policy. */ })
  } catch { /* Playback is optional. */ }
}
