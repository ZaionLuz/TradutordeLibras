import { useEffect, useRef, useState } from 'react'
import { ALFABETO, type Letra } from '../reconhecimento/alfabeto.ts'
import Mao from '../sinais/Mao.tsx'
import { SINAIS } from '../sinais/sinais.ts'
import BotaoCopiar from '../texto/BotaoCopiar.tsx'
import { hoje } from '../texto/hoje.ts'
import Animacao from '../vocabulario/Animacao.tsx'
import { carregarExemplos } from '../vocabulario/carregar.ts'
import type { Exemplo } from '../vocabulario/exemplo.ts'
import { escreverSinal } from '../vocabulario/nome.ts'
import {
  escreverRevisao, lerGuardado, NOTAS, proximoSemResposta, type Item, type Nota, type Resposta,
} from './respostas.ts'

const CHAVE = 'revisao'
const LETRAS: Item[] = ALFABETO.map((letra) => ({ id: `letra ${letra}`, nome: letra }))

/** Sem armazenamento no navegador, a revisão funciona, mas não sobrevive a fechar a página. */
function guardado() {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

/** Aberta por ?revisar: quem sabe Libras confere cada desenho e cada exemplo. */
export default function Revisao() {
  const [{ respostas, quem }, setGuardado] = useState(() => lerGuardado(guardado()))
  const [exemplos, setExemplos] = useState<Record<string, Exemplo> | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [atual, setAtual] = useState(0)
  const tituloRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    // sem os exemplos, dá para revisar as letras
    carregarExemplos().then(setExemplos, () => setFalhou(true))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ respostas, quem }))
    } catch {
      // o texto ainda pode ser copiado
    }
  }, [respostas, quem])

  const nomesDosSinais = Object.keys(exemplos ?? {}).toSorted((a, b) => a.localeCompare(b, 'pt-BR'))
  const itens = [...LETRAS, ...nomesDosSinais.map((nome) => ({ id: `sinal ${nome}`, nome }))]
  const item = itens[atual]
  const letra = atual < LETRAS.length ? (item.nome as Letra) : null
  const resposta = respostas[item.id] ?? { nota: null, comentario: '' }
  const feitos = itens.filter(({ id }) => respostas[id]?.nota).length

  const responder = (mudanca: Partial<Resposta>) =>
    setGuardado({ quem, respostas: { ...respostas, [item.id]: { ...resposta, ...mudanca } } })

  function ir(para: number) {
    setAtual(para)
    tituloRef.current?.focus()
  }

  return (
    <main className="revisao">
      <h1>Revise os sinais deste app</h1>
      <p>
        Este app lê letras do alfabeto manual e alguns sinais de Libras. Nenhuma pessoa surda ou fluente
        conferiu ainda os desenhos e os exemplos. Diga o que está certo e o que precisa mudar. Não precisa
        responder tudo: cada resposta já ajuda.
      </p>
      <p className="dica">
        A câmera não é usada aqui. As respostas ficam só neste navegador até você copiar o texto do fim da
        página e mandar para quem pediu a revisão.
      </p>

      <section className="ficha-de-revisao" aria-labelledby="titulo-item">
        <p className="dica">
          {atual + 1} de {itens.length}, {feitos} com resposta
        </p>
        <h2 id="titulo-item" ref={tituloRef} tabIndex={-1}>
          {letra ? `Letra ${letra}` : escreverSinal(item.nome)}
        </h2>
        <div className="amostra">
          {letra ? (
            <>
              <Mao letra={letra} />
              <p>{SINAIS[letra].comoFazer}</p>
            </>
          ) : (
            <Animacao key={item.id} sinal={item.nome} exemplo={exemplos![item.nome]} />
          )}
        </div>
        <fieldset>
          <legend>{letra ? 'O desenho e o texto estão certos?' : 'O exemplo mostra este sinal?'}</legend>
          {(Object.keys(NOTAS) as Nota[]).map((nota) => (
            <label key={nota} className="opcao">
              <input
                type="radio"
                name={item.id}
                checked={resposta.nota === nota}
                onChange={() => responder({ nota })}
              />
              {NOTAS[nota]}
            </label>
          ))}
        </fieldset>
        <label>
          O que mudar (se quiser)
          <textarea
            rows={2}
            value={resposta.comentario}
            onChange={(evento) => responder({ comentario: evento.target.value })}
          />
        </label>
        <div className="botoes">
          <button type="button" onClick={() => ir(atual - 1)} disabled={atual === 0}>
            Anterior
          </button>
          <button
            type="button"
            className="principal"
            onClick={() => ir(atual + 1)}
            disabled={atual === itens.length - 1}
          >
            Próximo
          </button>
          {feitos > 0 && feitos < itens.length && (
            <button type="button" onClick={() => ir(proximoSemResposta(itens, respostas))}>
              Ir para o próximo sem resposta
            </button>
          )}
        </div>
        {falhou && (
          <p role="alert" className="ressalva">
            Não foi possível baixar os exemplos dos sinais. As letras podem ser revisadas; para os sinais,
            recarregue a página.
          </p>
        )}
      </section>

      <section className="envio" aria-labelledby="titulo-envio">
        <h2 id="titulo-envio">Mandar a revisão</h2>
        <label>
          Qual é a sua relação com a Libras? (se quiser contar, sem o nome)
          <input
            type="text"
            placeholder="Exemplo: sou surdo e professor de Libras"
            value={quem}
            onChange={(evento) => setGuardado({ respostas, quem: evento.target.value })}
          />
        </label>
        <div className="botoes">
          <BotaoCopiar
            nome="Copiar a revisão"
            texto={
              feitos
                ? escreverRevisao(itens, respostas, quem, {
                    data: hoje(),
                    versao: __VERSAO__,
                  })
                : ''
            }
          />
        </div>
        <p className="dica">Cole o texto na conversa com quem pediu a revisão.</p>
      </section>

      <p className="dica">
        Os exemplos dos sinais foram adaptados do{' '}
        <a href="https://doi.org/10.5281/zenodo.21398895">LIBRAS-EQT-UECE</a>, da Universidade Estadual do
        Ceará (CC BY-NC 4.0, uso não comercial).
      </p>
    </main>
  )
}
