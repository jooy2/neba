/**
 * French.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, fr } from 'neba/locales';
 *
 * registerMessages('fr', fr);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const fr: NebaLocale = {
  action: {
    close: 'Fermer',
    dismiss: 'Ignorer',
    clear: 'Effacer',
    remove: 'Supprimer',
    removeLabel: 'Supprimer {label}'
  },
  confirm: {
    confirm: 'Confirmer',
    cancel: 'Annuler'
  },
  link: { newTab: '(s’ouvre dans un nouvel onglet)' },
  spoiler: {
    reveal: 'Afficher',
    hide: 'Masquer',
    notice: 'Peut contenir des spoilers'
  },
  chat: {
    sending: 'Envoi en cours',
    sent: 'Envoyé',
    delivered: 'Distribué',
    read: 'Lu',
    failed: 'Non envoyé',
    typing: 'En train d’écrire…'
  },
  empty: { title: 'Rien ici' },
  table: {
    search: 'Rechercher',
    selectAll: 'Sélectionner toutes les lignes',
    selectRow: 'Sélectionner la ligne',
    rowsPerPage: 'Lignes par page',
    range: '{start}–{end} sur {total}',
    selected: '{count} sélectionnées',
    empty: 'Aucune donnée',
    exportCsv: 'Exporter en CSV',
    noGroup: 'Sans groupe',
    resizeColumn: 'Redimensionner {column}',
    sortAscending: 'tri {order}, croissant',
    sortDescending: 'tri {order}, décroissant'
  },
  color: {
    area: 'Saturation et luminosité',
    areaValue: 'Saturation {saturation}, luminosité {brightness}',
    hue: 'Teinte',
    alpha: 'Opacité',
    value: 'Valeur de la couleur',
    swatches: 'Couleurs prédéfinies',
    clear: 'Effacer',
    empty: 'Choisir une couleur'
  },
  rating: {
    label: 'Note',
    value: '{value} sur {max}',
    empty: 'Aucune note'
  },
  slider: {
    rangeStart: '{value} début de la plage',
    rangeEnd: '{value} fin de la plage'
  },
  number: {
    increase: 'Augmenter',
    decrease: 'Diminuer'
  },
  pagination: {
    label: 'Pagination',
    page: 'Page {page}',
    status: 'Page {page} sur {total}',
    previous: 'Page précédente',
    next: 'Page suivante',
    first: 'Première page',
    last: 'Dernière page'
  },
  carousel: {
    label: 'Carrousel',
    slide: 'Diapositive {index} sur {total}',
    previous: 'Diapositive précédente',
    next: 'Diapositive suivante',
    pause: 'Mettre le diaporama en pause',
    play: 'Lancer le diaporama'
  },
  picker: {
    previousMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
    previousYear: 'Année précédente',
    nextYear: 'Année suivante',
    previousYears: 'Années précédentes',
    nextYears: 'Années suivantes',
    chooseMonth: 'Choisir un mois',
    chooseYear: 'Choisir une année',
    today: 'Aujourd’hui',
    thisMonth: 'Ce mois-ci',
    thisYear: 'Cette année',
    now: 'Maintenant',
    clear: 'Effacer',
    done: 'Terminé',
    hour: 'Heure',
    minute: 'Minute',
    second: 'Seconde',
    meridiem: 'AM/PM',
    start: 'Début',
    end: 'Fin'
  },
  gallery: {
    label: 'Galerie',
    item: 'Image {index} sur {total}',
    previous: 'Image précédente',
    next: 'Image suivante'
  },
  image: { unavailable: 'Image indisponible', preview: 'Agrandir l’image' },
  chart: {
    label: 'Graphique',
    size: 'Taille',
    title: 'Libellé',
    start: 'Début',
    end: 'Fin',
    summary: 'Points de données : {count}. Plage : de {min} à {max}.',
    summarySecondary:
      'Sur l’axe secondaire, points de données : {count}. Plage : de {min} à {max}.',
    exportCsv: 'Exporter en CSV',
    exportNamed: 'Exporter {name} en CSV'
  },
  panes: { handle: 'Redimensionner les panneaux' },
  scroll: {
    label: 'Contenu défilant',
    previous: 'Faire défiler vers l’arrière',
    next: 'Faire défiler vers l’avant'
  },
  breadcrumb: {
    label: 'Fil d’Ariane',
    expand: 'Afficher les étapes masquées'
  },
  anchor: { label: 'Sur cette page' },
  transfer: {
    source: 'Disponibles',
    target: 'Sélectionnés',
    toTarget: 'Déplacer vers les sélectionnés',
    toSource: 'Renvoyer vers les disponibles',
    search: 'Rechercher',
    selectAll: 'Tout sélectionner',
    empty: 'Rien ici',
    moved: 'Déplacés vers {list} : {count}'
  },
  command: {
    label: 'Palette de commandes',
    search: 'Tapez une commande ou recherchez…',
    empty: 'Aucune commande trouvée'
  },
  combobox: {
    empty: 'Aucun résultat',
    remove: 'Supprimer {label}',
    add: 'Ajouter « {label} »',
    open: 'Ouvrir',
    search: 'Rechercher'
  },
  toast: {
    label: 'Notifications'
  },
  overlay: {
    label: 'Chargement'
  },
  window: {
    minimize: 'Réduire',
    maximize: 'Agrandir',
    restore: 'Restaurer',
    resize: 'Redimensionner la fenêtre',
    resizeHint: 'Utilisez les touches fléchées pour redimensionner la fenêtre'
  },
  layout: {
    skipToContent: 'Aller au contenu',
    sidebar: 'Barre latérale',
    openSidebar: 'Ouvrir la barre latérale',
    closeSidebar: 'Fermer la barre latérale',
    resizeSidebar: 'Redimensionner la barre latérale'
  },
  code: {
    code: 'Code',
    copy: 'Copier',
    copied: 'Copié',
    copyFailed: 'Copie impossible',
    raw: 'Brut',
    prompt: 'Invite'
  },
  steps: {
    previous: 'Précédent',
    next: 'Suivant',
    done: 'Terminer',
    skip: 'Passer',
    restart: 'Recommencer',
    completed: 'Toutes les étapes sont terminées',
    steps: 'Étapes',
    position: '{index} sur {total}',
    step: 'Étape {index} : {title}'
  },
  otp: {
    slot: 'Caractère {index} sur {total}'
  },
  file: {
    title: 'Déposez des fichiers ici ou cliquez pour parcourir',
    remove: 'Supprimer {name}'
  },
  timeline: {
    complete: 'Terminé',
    upcoming: 'À venir'
  },
  run: {
    pending: 'En attente',
    running: 'En cours',
    success: 'Terminé',
    error: 'Échec'
  },
  tool: {
    arguments: 'Arguments',
    result: 'Résultat'
  },
  approval: {
    request: 'Autorisation requise',
    answered: 'Répondu',
    low: 'Risque faible',
    medium: 'Risque moyen',
    high: 'Risque élevé'
  },
  reasoning: {
    thinking: 'Réflexion…',
    thought: 'A réfléchi pendant {duration}',
    done: 'Réflexion terminée'
  },
  context: {
    label: 'Contexte',
    input: 'Entrée',
    output: 'Sortie',
    reasoning: 'Raisonnement',
    cached: 'En cache',
    cost: 'Coût estimé',
    usage: '{used} sur {max}'
  },
  sources: {
    title: 'Sources',
    citation: 'Source {index}'
  },
  prompt: {
    send: 'Envoyer',
    stop: 'Arrêter',
    drop: 'Déposez des fichiers ici pour les joindre'
  }
};
