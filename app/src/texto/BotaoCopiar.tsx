import { useEffect, useState } from 'react'

const NOMES = { copiou: 'Copiado', falhou: 'Não copiou' }

/** Copia o texto. O próprio botão diz se deu certo, e o leitor de tela anuncia. */
export default function BotaoCopiar({ texto, nome = 'Copiar' }: { texto: string; nome?: string }) {
  const [estado, setEstado] = useState<keyof typeof NOMES | 'parado'>('parado')

  useEffect(() => {
    if (estado === 'parado') return
    const espera = setTimeout(() => setEstado('parado'), 2000)
    return () => clearTimeout(espera)
  }, [estado])

  function copiar() {
    if (!texto) return
    navigator.clipboard.writeText(texto).then(
      () => setEstado('copiou'),
      () => setEstado('falhou'),
    )
  }

  return (
    <>
      <button type="button" className="copiar" onClick={copiar} aria-disabled={!texto}>
        {estado === 'parado' ? nome : NOMES[estado]}
      </button>
      <span role="status" className="so-para-leitor">
        {estado === 'parado' ? '' : NOMES[estado]}
      </span>
    </>
  )
}
