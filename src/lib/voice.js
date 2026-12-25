// Picks the most natural-sounding English voice the device offers for Listen.
// Browsers ship very different voices: Edge on Windows has "Natural" Microsoft voices,
// Chrome has Google voices, Apple devices have Samantha, Daniel and the "Enhanced" or
// "Premium" voices. The older robotic ones (Zira, David, eSpeak) go last.
const KEY = 'unp-voice'

const score = v => {
  const n = v.name
  let s = 0
  if (!/^en/i.test(v.lang)) return -100
  if (/natural|neural/i.test(n)) s += 60
  if (/premium|enhanced/i.test(n)) s += 50
  if (/online/i.test(n)) s += 20
  if (/^Google (UK English Female|US English|UK English Male)/.test(n)) s += 40
  if (/(Aria|Jenny|Sonia|Libby|Ava|Emma|Ryan|Guy|Andrew|Brian|Samantha|Daniel|Serena|Karen|Moira|Kate|Oliver)/.test(n)) s += 25
  if (/en-GB/i.test(v.lang)) s += 6
  if (/en-US/i.test(v.lang)) s += 4
  if (/(Zira|David|Mark|Hazel|George|Susan|eSpeak|espeak|Fred|Albert|Bad News|Bells|Boing|Bubbles|Cellos|Whisper|Zarvox|Trinoids|Junior|Ralph|Kathy|Princess|Hysterical|Organ|Wobble|Jester|Superstar|Good News|Deranged|Pipe)/.test(n)) s -= 40
  if (v.localService === false) s += 2
  return s
}

export const voiceList = () => {
  try { return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a)) } catch { return [] }
}

export const savedVoice = () => { try { return localStorage.getItem(KEY) || '' } catch { return '' } }
export const saveVoice = name => { try { name ? localStorage.setItem(KEY, name) : localStorage.removeItem(KEY) } catch { /* storage may be blocked */ } }

export function pickVoice() {
  const list = voiceList()
  const want = savedVoice()
  return list.find(v => v.name === want) || list[0] || null
}

// Calls back whenever the browser finishes loading its voices (Chrome loads them late)
export function onVoices(cb) {
  try {
    cb()
    speechSynthesis.addEventListener('voiceschanged', cb)
    return () => speechSynthesis.removeEventListener('voiceschanged', cb)
  } catch { return () => {} }
}
