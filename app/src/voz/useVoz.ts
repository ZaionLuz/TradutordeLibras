import { useSyncExternalStore } from 'react'
import { textoParaFalar, vozLocalEmPortugues } from './voz.ts'

const sintese = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
const escolher = () => (sintese ? vozLocalEmPortugues(sintese.getVoices()) : null)

// o navegador carrega a lista de vozes depois de a página abrir
function assinar(avisar: () => void) {
  sintese?.addEventListener('voiceschanged', avisar)
  return () => sintese?.removeEventListener('voiceschanged', avisar)
}

/** Web Speech API só com voz local em pt-BR. `nome` é null quando não há nenhuma. */
export function useVoz() {
  const nome = useSyncExternalStore(assinar, () => escolher()?.name ?? null)

  function falar(texto: string) {
    const voz = escolher()
    const frase = textoParaFalar(texto)
    if (!sintese || !voz || !frase) return
    const fala = new SpeechSynthesisUtterance(frase)
    fala.voice = voz
    fala.lang = voz.lang
    sintese.cancel() // um clique novo recomeça, em vez de entrar na fila
    sintese.speak(fala)
  }

  return { nome, falar }
}
