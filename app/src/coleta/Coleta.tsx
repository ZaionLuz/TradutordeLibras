import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Quadro } from '../maos/quadro.ts'
import { contagemRegressiva } from './contagem.ts'
import {
  adicionarQuadro,
  AMOSTRAS_POR_GRAVACAO,
  apagarUltimaGravacao,
  CLASSES,
  codigoDaPessoa,
  contarPorClasse,
  montarArquivo,
  nomeDoArquivo,
  novaGravacao,
  SEM_SINAL,
  type Amostra,
  type Classe,
  type Gravacao,
} from './gravacao.ts'

const SEGUNDOS_DE_PREPARO = 3

const rotulo = (classe: Classe) => (classe === SEM_SINAL ? 'Nenhum sinal' : classe)

interface Props {
  visivel: boolean
  cameraPronta: boolean
  /** A coleta deixa aqui a função que recebe cada quadro da câmera. */
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>
}

export default function Coleta({ visivel, cameraPronta, aoQuadroRef }: Props) {
  const [numero, setNumero] = useState(1)
  const [consentiu, setConsentiu] = useState(false)
  const [letra, setLetra] = useState<Classe>('A')
  const [amostras, setAmostras] = useState<Amostra[]>([])
  const [exportado, setExportado] = useState(true)
  const [contagem, setContagem] = useState<number | null>(null)
  const [gravadas, setGravadas] = useState<number | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [aviso, setAviso] = useState('')
  const gravacaoRef = useRef<Gravacao | null>(null)
  const cancelarContagemRef = useRef<(() => void) | null>(null)

  const pessoa = codigoDaPessoa(numero)
  const ocupado = contagem !== null || gravadas !== null
  const podeGravar = cameraPronta && consentiu && pessoa !== null && !ocupado
  const porClasse = contarPorClasse(amostras)

  function encerrarGravacao() {
    cancelarContagemRef.current?.()
    const gravacao = gravacaoRef.current
    gravacaoRef.current = null
    setContagem(null)
    setGravadas(null)
    if (gravacao?.amostras.length) {
      setAmostras((atuais) => [...atuais, ...gravacao.amostras])
      setExportado(false)
      setAviso(`${rotulo(gravacao.letra)}: ${gravacao.amostras.length} amostras guardadas.`)
    }
  }

  useEffect(() => {
    aoQuadroRef.current = (quadro) => {
      const atual = gravacaoRef.current
      if (!atual) return
      const nova = adicionarQuadro(atual, quadro, performance.now())
      if (nova === atual) return
      gravacaoRef.current = nova
      setGravadas(nova.amostras.length)
      if (nova.amostras.length >= AMOSTRAS_POR_GRAVACAO) encerrarGravacao()
    }
    return () => {
      aoQuadroRef.current = null
    }
  })

  // desligar a câmera ou trocar de tela interrompe a gravação (a limpeza do efeito roda nesse momento)
  const podeContinuar = cameraPronta && visivel
  useEffect(() => {
    if (!podeContinuar) return
    return () => encerrarGravacao()
  }, [podeContinuar])

  // avisa antes de fechar a página com amostras que ainda não viraram arquivo
  useEffect(() => {
    if (exportado) return
    const avisar = (evento: BeforeUnloadEvent) => evento.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [exportado])

  function comecar() {
    if (!podeGravar) return
    setAviso('')
    // contagem regressiva, para dar tempo de posicionar a mão
    cancelarContagemRef.current = contagemRegressiva(SEGUNDOS_DE_PREPARO, setContagem, () => {
      gravacaoRef.current = novaGravacao(crypto.randomUUID().slice(0, 8), letra)
      setContagem(null)
      setGravadas(0)
    })
  }

  function apagarUltima() {
    if (!amostras.length || ocupado) return
    const restantes = apagarUltimaGravacao(amostras)
    setAmostras(restantes)
    setExportado(restantes.length === 0)
    setAviso('Última gravação apagada.')
  }

  function exportar() {
    if (!pessoa) return
    const arquivo = montarArquivo(pessoa, amostras, new Date())
    const endereco = URL.createObjectURL(
      new Blob([JSON.stringify(arquivo)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = endereco
    link.download = nomeDoArquivo(arquivo)
    link.click()
    setTimeout(() => URL.revokeObjectURL(endereco), 10_000)
    setExportado(true)
    setAviso(`Arquivo ${link.download} baixado. Mova-o para a pasta dados/amostras do projeto.`)
  }

  function novaPessoa() {
    setAmostras([])
    setExportado(true)
    setConsentiu(false)
    setConfirmando(false)
    setNumero((atual) => Math.min(99, atual + 1))
    setAviso('Tela limpa. A próxima pessoa precisa dar o consentimento.')
  }

  let situacao = aviso || 'Pronto para gravar.'
  if (contagem !== null) situacao = `Prepare a mão: ${rotulo(letra)} em ${contagem}…`
  else if (gravadas !== null) situacao = `Gravando ${rotulo(letra)}…`
  else if (!aviso && !consentiu) situacao = 'Marque o consentimento para gravar.'
  else if (!aviso && !cameraPronta) situacao = 'Ligue a câmera para gravar.'

  return (
    <section className="coleta" aria-labelledby="titulo-coleta" hidden={!visivel}>
      <h2 id="titulo-coleta">Coletar amostras</h2>

      <label>
        Número da pessoa
        <input
          type="number"
          min={1}
          max={99}
          value={Number.isNaN(numero) ? '' : numero}
          disabled={amostras.length > 0 || ocupado}
          onChange={(evento) => {
            setNumero(evento.target.valueAsNumber)
            setConsentiu(false)
          }}
        />
      </label>
      <p className="dica">{pessoa ? `Código: ${pessoa}` : 'Digite um número de 1 a 99.'}</p>

      <fieldset>
        <legend>Consentimento</legend>
        <p>
          São guardados 21 pontos da sua mão, a letra feita, qual mão foi usada, o tamanho da imagem
          e um número no lugar do nome. <strong>Nenhuma foto ou vídeo é guardado.</strong> Os dados
          servem para treinar o reconhecedor deste projeto. Nada é enviado pela internet: eles ficam
          nesta tela até serem exportados para um arquivo. Você pode parar e pedir para apagar quando
          quiser. Menores de 18 anos precisam da autorização de um responsável.
        </p>
        <label className="caixa">
          <input
            type="checkbox"
            checked={consentiu}
            disabled={ocupado}
            onChange={(evento) => {
              setConsentiu(evento.target.checked)
              setAviso('')
            }}
          />
          A pessoa que vai gravar leu e concorda
        </label>
      </fieldset>

      <label>
        Letra
        <select value={letra} disabled={ocupado} onChange={(e) => setLetra(e.target.value as Classe)}>
          {CLASSES.map((classe) => (
            <option key={classe} value={classe}>
              {rotulo(classe)}
            </option>
          ))}
        </select>
      </label>
      <p className="dica">
        {letra === SEM_SINAL
          ? 'Mostre a mão sem fazer letra: relaxada, aberta ou passando de uma letra para outra. Não faça Ç nem J, que se parecem com C e I.'
          : 'Mantenha a letra e varie um pouco: mais perto, mais longe, gire de leve.'}
      </p>

      <div className="botoes">
        {/* aria-disabled: assim o foco do teclado fica aqui, para gravar de novo com Enter */}
        <button type="button" onClick={comecar} aria-disabled={!podeGravar}>
          Gravar {rotulo(letra)}
        </button>
        {ocupado && (
          <button type="button" onClick={encerrarGravacao}>
            Parar
          </button>
        )}
      </div>

      <p role="status" className="andamento">
        {situacao}
      </p>
      {gravadas !== null && (
        <p>
          <progress max={AMOSTRAS_POR_GRAVACAO} value={gravadas} aria-label="Amostras gravadas" />{' '}
          {gravadas} de {AMOSTRAS_POR_GRAVACAO}
        </p>
      )}

      <h3>
        Amostras {pessoa ? `de ${pessoa}` : ''}: {amostras.length}
      </h3>
      <ul className="contagem">
        {CLASSES.map((classe) => (
          <li key={classe} data-vazia={porClasse[classe] === 0}>
            {rotulo(classe)}: {porClasse[classe]}
          </li>
        ))}
      </ul>

      <div className="botoes">
        <button type="button" onClick={apagarUltima} aria-disabled={!amostras.length || ocupado}>
          Apagar última gravação
        </button>
        <button
          type="button"
          onClick={exportar}
          disabled={!amostras.length || !consentiu || !pessoa || ocupado}
        >
          Exportar JSON
        </button>
        <button
          type="button"
          onClick={() => (amostras.length && !exportado ? setConfirmando(true) : novaPessoa())}
          disabled={ocupado}
        >
          Nova pessoa
        </button>
      </div>

      {confirmando && (
        <div className="confirmacao" role="alert">
          <p>Há {amostras.length} amostras ainda não exportadas. Apagar mesmo assim?</p>
          <div className="botoes">
            <button type="button" onClick={novaPessoa}>
              Apagar amostras
            </button>
            <button type="button" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
