const MENSAGENS: Record<string, string> = {
  NotAllowedError:
    'Sem permissão para usar a câmera. Libere no ícone de câmera da barra de endereço e tente de novo.',
  NotFoundError: 'Nenhuma câmera encontrada neste computador.',
  NotReadableError: 'A câmera está em uso por outro programa. Feche-o e tente de novo.',
}

export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof Error)) return 'Não foi possível ligar a câmera ou o detector.'
  return MENSAGENS[erro.name] ?? `Não foi possível ligar a câmera ou o detector: ${erro.message}`
}
