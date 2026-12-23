import { Component, type ReactNode } from 'react'

/** Se uma tela quebrar, mostra o que fazer em vez de uma página vazia. O React só oferece isto em classe. */
export default class LimiteDeErro extends Component<{ children: ReactNode }, { quebrou: boolean }> {
  state = { quebrou: false }

  static getDerivedStateFromError() {
    return { quebrou: true }
  }

  render() {
    if (!this.state.quebrou) return this.props.children
    return (
      <main className="quebrou" role="alert">
        <h1>O app parou.</h1>
        <p>A câmera foi desligada. Recarregue a página para continuar.</p>
        <div className="botoes">
          <button type="button" className="principal" onClick={() => location.reload()}>
            Recarregar
          </button>
        </div>
        <p className="dica">
          Se acontecer de novo,{' '}
          <a href="https://github.com/ZaionLuz/TradutordeLibras/issues">conte o que você fazia no GitHub</a>.
        </p>
      </main>
    )
  }
}
