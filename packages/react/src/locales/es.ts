/**
 * Spanish.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, es } from 'neba/locales';
 *
 * registerMessages('es', es);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const es: NebaLocale = {
  action: {
    close: 'Cerrar',
    dismiss: 'Descartar',
    clear: 'Borrar',
    remove: 'Quitar',
    removeLabel: 'Quitar {label}'
  },
  confirm: {
    confirm: 'Confirmar',
    cancel: 'Cancelar'
  },
  link: { newTab: '(se abre en una pestaña nueva)' },
  spoiler: {
    reveal: 'Mostrar',
    hide: 'Ocultar',
    notice: 'Puede contener spoilers'
  },
  chat: {
    sending: 'Enviando',
    sent: 'Enviado',
    delivered: 'Entregado',
    read: 'Leído',
    failed: 'No enviado',
    typing: 'Escribiendo…'
  },
  empty: { title: 'No hay nada aquí' },
  table: {
    search: 'Buscar',
    selectAll: 'Seleccionar todas las filas',
    selectRow: 'Seleccionar fila',
    rowsPerPage: 'Filas por página',
    range: '{start}–{end} de {total}',
    selected: '{count} seleccionadas',
    empty: 'Sin datos',
    exportCsv: 'Exportar CSV',
    noGroup: 'Sin grupo',
    resizeColumn: 'Cambiar el ancho de {column}',
    sortAscending: 'orden {order}, ascendente',
    sortDescending: 'orden {order}, descendente'
  },
  color: {
    area: 'Saturación y brillo',
    areaValue: 'Saturación {saturation}, brillo {brightness}',
    hue: 'Tono',
    alpha: 'Opacidad',
    value: 'Valor del color',
    swatches: 'Colores predefinidos',
    clear: 'Borrar',
    empty: 'Elegir un color'
  },
  rating: {
    label: 'Valoración',
    value: '{value} de {max}',
    empty: 'Sin valoración'
  },
  slider: {
    rangeStart: '{value} inicio del rango',
    rangeEnd: '{value} fin del rango'
  },
  number: {
    increase: 'Aumentar',
    decrease: 'Disminuir'
  },
  pagination: {
    label: 'Paginación',
    page: 'Página {page}',
    status: 'Página {page} de {total}',
    previous: 'Página anterior',
    next: 'Página siguiente',
    first: 'Primera página',
    last: 'Última página'
  },
  carousel: {
    label: 'Carrusel',
    slide: 'Diapositiva {index} de {total}',
    previous: 'Diapositiva anterior',
    next: 'Diapositiva siguiente',
    pause: 'Pausar la presentación',
    play: 'Reproducir la presentación'
  },
  picker: {
    previousMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    previousYear: 'Año anterior',
    nextYear: 'Año siguiente',
    previousYears: 'Años anteriores',
    nextYears: 'Años siguientes',
    chooseMonth: 'Elegir un mes',
    chooseYear: 'Elegir un año',
    today: 'Hoy',
    thisMonth: 'Este mes',
    thisYear: 'Este año',
    now: 'Ahora',
    clear: 'Borrar',
    done: 'Listo',
    hour: 'Hora',
    minute: 'Minuto',
    second: 'Segundo',
    meridiem: 'a. m./p. m.',
    start: 'Inicio',
    end: 'Fin'
  },
  gallery: {
    label: 'Galería',
    item: 'Imagen {index} de {total}',
    previous: 'Imagen anterior',
    next: 'Imagen siguiente'
  },
  image: { unavailable: 'Imagen no disponible', preview: 'Ampliar imagen' },
  chart: {
    label: 'Gráfico',
    size: 'Tamaño',
    title: 'Etiqueta',
    start: 'Inicio',
    end: 'Fin',
    summary: 'Puntos de datos: {count}. Rango: de {min} a {max}.',
    summarySecondary: 'En el eje secundario, puntos de datos: {count}. Rango: de {min} a {max}.',
    exportCsv: 'Exportar CSV',
    exportNamed: 'Exportar {name} como CSV'
  },
  panes: { handle: 'Cambiar el tamaño de los paneles' },
  scroll: {
    label: 'Contenido desplazable',
    previous: 'Desplazar hacia atrás',
    next: 'Desplazar hacia adelante'
  },
  breadcrumb: {
    label: 'Ruta de navegación',
    expand: 'Mostrar los pasos ocultos'
  },
  anchor: { label: 'En esta página' },
  transfer: {
    source: 'Disponibles',
    target: 'Seleccionados',
    toTarget: 'Mover a seleccionados',
    toSource: 'Devolver a disponibles',
    search: 'Buscar',
    selectAll: 'Seleccionar todo',
    empty: 'No hay nada',
    moved: 'Movidos a {list}: {count}'
  },
  command: {
    label: 'Paleta de comandos',
    search: 'Escribe un comando o busca…',
    empty: 'No se encontraron comandos'
  },
  combobox: {
    empty: 'Sin coincidencias',
    remove: 'Quitar {label}',
    add: 'Añadir «{label}»',
    open: 'Abrir',
    search: 'Buscar'
  },
  toast: {
    label: 'Notificaciones'
  },
  overlay: {
    label: 'Cargando'
  },
  window: {
    minimize: 'Minimizar',
    maximize: 'Maximizar',
    restore: 'Restaurar',
    resize: 'Cambiar el tamaño de la ventana',
    resizeHint: 'Usa las teclas de flecha para cambiar el tamaño de la ventana'
  },
  layout: {
    skipToContent: 'Saltar al contenido',
    sidebar: 'Barra lateral',
    openSidebar: 'Abrir barra lateral',
    closeSidebar: 'Cerrar barra lateral',
    resizeSidebar: 'Redimensionar barra lateral'
  },
  code: {
    code: 'Código',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar',
    raw: 'Sin formato',
    prompt: 'Símbolo del sistema'
  },
  steps: {
    previous: 'Anterior',
    next: 'Siguiente',
    done: 'Hecho',
    skip: 'Omitir',
    restart: 'Empezar de nuevo',
    completed: 'Todos los pasos completados',
    steps: 'Pasos',
    position: '{index} de {total}',
    step: 'Paso {index}: {title}'
  },
  otp: {
    slot: 'Carácter {index} de {total}'
  },
  file: {
    title: 'Suelta los archivos aquí o haz clic para buscarlos',
    remove: 'Quitar {name}'
  },
  timeline: {
    complete: 'Completado',
    upcoming: 'Pendiente'
  },
  run: {
    pending: 'En espera',
    running: 'En curso',
    success: 'Terminado',
    error: 'Con error'
  },
  tool: {
    arguments: 'Argumentos',
    result: 'Resultado'
  },
  approval: {
    request: 'Se necesita permiso',
    answered: 'Respondido',
    low: 'Riesgo bajo',
    medium: 'Riesgo medio',
    high: 'Riesgo alto'
  },
  reasoning: {
    thinking: 'Pensando…',
    thought: 'Ha pensado durante {duration}',
    done: 'Ha terminado de pensar'
  },
  context: {
    label: 'Contexto',
    input: 'Entrada',
    output: 'Salida',
    reasoning: 'Razonamiento',
    cached: 'En caché',
    cost: 'Coste estimado',
    usage: '{used} de {max}'
  },
  sources: {
    title: 'Fuentes',
    citation: 'Fuente {index}'
  },
  prompt: {
    send: 'Enviar',
    stop: 'Detener',
    drop: 'Suelta archivos aquí para adjuntarlos'
  }
};
