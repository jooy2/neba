/**
 * Portuguese.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, pt } from 'neba/locales';
 *
 * registerMessages('pt', pt);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const pt: NebaLocale = {
  action: {
    close: 'Fechar',
    dismiss: 'Dispensar',
    clear: 'Limpar',
    remove: 'Remover',
    removeLabel: 'Remover {label}'
  },
  confirm: {
    confirm: 'Confirmar',
    cancel: 'Cancelar'
  },
  link: { newTab: '(abre em uma nova aba)' },
  spoiler: {
    reveal: 'Mostrar',
    hide: 'Ocultar',
    notice: 'Pode conter spoilers'
  },
  chat: {
    sending: 'Enviando',
    sent: 'Enviado',
    delivered: 'Entregue',
    read: 'Lido',
    failed: 'Não enviado',
    typing: 'Digitando…'
  },
  empty: { title: 'Nada por aqui' },
  table: {
    search: 'Pesquisar',
    selectAll: 'Selecionar todas as linhas',
    selectRow: 'Selecionar linha',
    rowsPerPage: 'Linhas por página',
    range: '{start}–{end} de {total}',
    selected: '{count} selecionadas',
    empty: 'Sem dados',
    exportCsv: 'Exportar CSV',
    noGroup: 'Sem grupo',
    resizeColumn: 'Redimensionar {column}',
    sortAscending: 'ordenação {order}, crescente',
    sortDescending: 'ordenação {order}, decrescente'
  },
  color: {
    area: 'Saturação e brilho',
    areaValue: 'Saturação {saturation}, brilho {brightness}',
    hue: 'Matiz',
    alpha: 'Opacidade',
    value: 'Valor da cor',
    swatches: 'Cores predefinidas',
    clear: 'Limpar',
    empty: 'Escolher uma cor'
  },
  rating: {
    label: 'Avaliação',
    value: '{value} de {max}',
    empty: 'Sem avaliação'
  },
  slider: {
    rangeStart: '{value} início do intervalo',
    rangeEnd: '{value} fim do intervalo'
  },
  number: {
    increase: 'Aumentar',
    decrease: 'Diminuir'
  },
  pagination: {
    label: 'Paginação',
    page: 'Página {page}',
    status: 'Página {page} de {total}',
    previous: 'Página anterior',
    next: 'Próxima página',
    first: 'Primeira página',
    last: 'Última página'
  },
  carousel: {
    label: 'Carrossel',
    slide: 'Slide {index} de {total}',
    previous: 'Slide anterior',
    next: 'Próximo slide',
    pause: 'Pausar a apresentação',
    play: 'Reproduzir a apresentação'
  },
  picker: {
    previousMonth: 'Mês anterior',
    nextMonth: 'Mês seguinte',
    previousYear: 'Ano anterior',
    nextYear: 'Ano seguinte',
    previousYears: 'Anos anteriores',
    nextYears: 'Anos seguintes',
    chooseMonth: 'Escolher um mês',
    chooseYear: 'Escolher um ano',
    today: 'Hoje',
    thisMonth: 'Este mês',
    thisYear: 'Este ano',
    now: 'Agora',
    clear: 'Limpar',
    done: 'Concluído',
    hour: 'Hora',
    minute: 'Minuto',
    second: 'Segundo',
    meridiem: 'AM/PM',
    start: 'Início',
    end: 'Fim'
  },
  gallery: {
    label: 'Galeria',
    item: 'Imagem {index} de {total}',
    previous: 'Imagem anterior',
    next: 'Próxima imagem'
  },
  image: { unavailable: 'Imagem indisponível', preview: 'Ampliar imagem' },
  chart: {
    label: 'Gráfico',
    size: 'Tamanho',
    title: 'Rótulo',
    start: 'Início',
    end: 'Fim',
    summary: 'Pontos de dados: {count}. Intervalo: de {min} a {max}.',
    summarySecondary: 'No eixo secundário, pontos de dados: {count}. Intervalo: de {min} a {max}.',
    exportCsv: 'Exportar CSV',
    exportNamed: 'Exportar {name} como CSV'
  },
  panes: { handle: 'Redimensionar painéis' },
  scroll: { label: 'Conteúdo rolável', previous: 'Rolar para trás', next: 'Rolar para a frente' },
  breadcrumb: {
    label: 'Trilha de navegação',
    expand: 'Mostrar as etapas ocultas'
  },
  anchor: { label: 'Nesta página' },
  transfer: {
    source: 'Disponíveis',
    target: 'Selecionados',
    toTarget: 'Mover para selecionados',
    toSource: 'Devolver para disponíveis',
    search: 'Pesquisar',
    selectAll: 'Selecionar tudo',
    empty: 'Nada aqui',
    moved: 'Movidos para {list}: {count}'
  },
  command: {
    label: 'Paleta de comandos',
    search: 'Digite um comando ou pesquise…',
    empty: 'Nenhum comando encontrado'
  },
  combobox: {
    empty: 'Nenhuma correspondência',
    remove: 'Remover {label}',
    add: 'Adicionar “{label}”',
    open: 'Abrir',
    search: 'Pesquisar'
  },
  toast: {
    label: 'Notificações'
  },
  overlay: {
    label: 'Carregando'
  },
  window: {
    minimize: 'Minimizar',
    maximize: 'Maximizar',
    restore: 'Restaurar',
    resize: 'Redimensionar a janela',
    resizeHint: 'Use as teclas de seta para redimensionar a janela'
  },
  layout: {
    skipToContent: 'Ir para o conteúdo',
    sidebar: 'Barra lateral',
    openSidebar: 'Abrir barra lateral',
    closeSidebar: 'Fechar barra lateral',
    resizeSidebar: 'Redimensionar barra lateral'
  },
  code: {
    code: 'Código',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'Não foi possível copiar',
    raw: 'Sem formatação',
    prompt: 'Prompt'
  },
  steps: {
    previous: 'Anterior',
    next: 'Próximo',
    done: 'Concluir',
    skip: 'Ignorar',
    restart: 'Começar de novo',
    completed: 'Todas as etapas concluídas',
    steps: 'Etapas',
    position: '{index} de {total}',
    step: 'Etapa {index}: {title}'
  },
  otp: {
    slot: 'Caractere {index} de {total}'
  },
  file: {
    title: 'Solte os arquivos aqui ou clique para procurar',
    remove: 'Remover {name}'
  },
  timeline: {
    complete: 'Concluído',
    upcoming: 'Pendente'
  },
  run: {
    pending: 'Aguardando',
    running: 'Em execução',
    success: 'Concluído',
    error: 'Falhou'
  },
  tool: {
    arguments: 'Argumentos',
    result: 'Resultado'
  },
  approval: {
    request: 'Permissão necessária',
    answered: 'Respondido',
    low: 'Risco baixo',
    medium: 'Risco médio',
    high: 'Risco alto'
  },
  reasoning: {
    thinking: 'A pensar…',
    thought: 'Pensou durante {duration}',
    done: 'Terminou de pensar'
  },
  context: {
    label: 'Contexto',
    input: 'Entrada',
    output: 'Saída',
    reasoning: 'Raciocínio',
    cached: 'Em cache',
    cost: 'Custo estimado',
    usage: '{used} de {max}'
  },
  sources: {
    title: 'Fontes',
    citation: 'Fonte {index}'
  },
  prompt: {
    send: 'Enviar',
    stop: 'Parar',
    drop: 'Largue ficheiros aqui para anexar'
  }
};
