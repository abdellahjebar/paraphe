/*
 * The words of the interface, in French, formal register. Components and screens take their texts from here
 * (never written inside a component), so a text is changed in one place and the whole interface can be read
 * in one go. Error texts are in messages.fr.ts.
 *
 * A no-break space (U+00A0) goes before ":" ";" "!" "?" and inside numbers (decision 12).
 */
export const COMMON = {
  productName: 'Paraphe',
  showPassword: 'Afficher le mot de passe',
  /** Read by screen readers before an inline error, so the error is not announced as plain text. */
  errorPrefix: 'Erreur : ',
  loading: 'Chargement en cours',
  close: 'Fermer',
  more: 'Plus de pages',
  breadcrumb: 'Fil d’Ariane',
  toggleSidebar: 'Afficher ou masquer le menu',
  sidebarTitle: 'Menu',
  sidebarDescription: 'La navigation de l’application',
  commandTitle: 'Recherche rapide',
  commandDescription: 'Rechercher un document ou une action',
} as const

export const LOGIN = {
  pageTitle: 'Connexion',
  title: 'Connexion',
  description: 'Saisissez votre adresse e-mail et votre mot de passe.',
  emailLabel: 'Adresse e-mail',
  passwordLabel: 'Mot de passe',
  submit: 'Se connecter',
  submitting: 'Connexion en cours',
  emailRequired: 'Saisissez votre adresse e-mail.',
  passwordRequired: 'Saisissez votre mot de passe.',
  emailInvalid: 'Saisissez une adresse e-mail valide, par exemple nom@entreprise.fr',
  noAccount: 'Pas de compte, ou mot de passe oublié ? Demandez à l’administrateur de votre entreprise.',
} as const

/** The blue panel beside the sign-in and password forms. Decorative: hidden from screen readers. */
export const AUTH_PANEL = {
  tagline: 'Chaque plan, chaque visa, au même endroit.',
  steps: ['Diffusé', 'En revue', 'Visé'],
  /** The word on the approval stamp of the drawing, beside each page. */
  stamp: { signIn: 'Visé', password: 'Dernière étape' },
} as const

export const CHANGE_PASSWORD = {
  pageTitle: 'Choisissez votre mot de passe',
  title: 'Choisissez votre mot de passe',
  description:
    'Votre compte vient d’être créé. Pour continuer, remplacez le mot de passe provisoire par le vôtre.',
  currentLabel: 'Mot de passe provisoire',
  newLabel: 'Nouveau mot de passe',
  newHint: 'Une phrase facile à retenir convient très bien. Les mots de passe trop courants sont refusés.',
  currentRequired: 'Saisissez votre mot de passe provisoire.',
  newRequired: 'Saisissez votre nouveau mot de passe.',
  submit: 'Enregistrer et continuer',
  submitting: 'Enregistrement en cours',
  eyebrow: 'Dernière étape',
  /** The visible counter under the new password: "12 / 15" under the minimum, "17 caractères" from it on. */
  lengthCount: (length: number, min: number) => `${length}\u00a0/\u00a0${min}`,
  lengthDone: (length: number) => `${length}\u00a0caractères`,
  rulesTitle: 'Règles du mot de passe',
  rules: {
    length: 'Au moins 15 caractères',
    variety: 'Au moins 5 caractères différents',
    name: 'Sans « paraphe » ni le nom de votre adresse e‑mail',
  },
  /** Read after each rule by screen readers, since the tick is only drawn. */
  ruleMet: ' : respectée',
  ruleNotMet: ' : pas encore respectée',
  /** Announced when a rule is met or lost, not at each key. */
  rulesMet: (met: number, total: number) =>
    met <= 1 ? `${met}\u00a0règle sur ${total} respectée.` : `${met}\u00a0règles sur ${total} respectées.`,
} as const

export const SESSION = {
  checking: 'Vérification de votre connexion en cours',
  errorTitle: 'Impossible de vérifier votre connexion',
  retry: 'Réessayer',
  ended: 'Votre session est terminée. Connectez-vous à nouveau.',
  signedOut: 'Vous avez été déconnecté.',
  signOut: 'Se déconnecter',
  signingOut: 'Déconnexion en cours',
} as const

export const NOT_FOUND = {
  pageTitle: 'Page introuvable',
  title: 'Cette page n’existe pas',
  text: 'L’adresse est peut-être incomplète, ou la page a été déplacée.',
  back: 'Retourner à l’accueil',
} as const

/** Placeholders for the screens that arrive with the next steps. */
export const COMING = {
  projectsTitle: 'Mes chantiers',
  reviewTitle: 'Relecture',
  text: 'Cet écran arrive bientôt.',
} as const

/**
 * The reviewer's page, opened from a personal link, without an account. The tab title stays neutral: no document
 * or company name, so that a link preview in a messaging app shows nothing of the project (decision 28).
 */
export const REVIEWER = {
  pageTitle: 'Relecture',
  loading: 'Chargement du document en cours',
  revision: (label: string) => `Indice ${label}`,
  linkValidUntil: (date: string) => `Lien valable jusqu’au ${date}`,
  openPlan: 'Ouvrir le plan',
  downloadPlan: 'Télécharger le plan',
  planDetails: (pages: number, size: string) => `${pages} page${pages > 1 ? 's' : ''} · ${size}`,
  answerTitle: 'Votre réponse',
  answerRequired: 'Choisissez une réponse.',
  /** One line under each answer, by what the answer does, whatever the label the project gave it. */
  effectHint: {
    APPROVING: 'Le document est visé, sans rien à reprendre.',
    APPROVING_WITH_RESERVES: 'Le document est visé, avec des points à corriger : détaillez-les ci-dessous.',
    INFORMATIVE: 'Vous avez pris connaissance du document, sans le viser.',
    BLOCKING: 'Le document ne peut pas être visé en l’état : précisez ce qui doit être repris.',
  },
  commentLabel: 'Commentaire',
  commentHint: 'Facultatif. Vos observations, telles que vous les écririez sur le plan.',
  commentTooLong: (max: string) => `Le commentaire ne doit pas dépasser ${max} caractères.`,
  /** Under the comment, shown: "52 / 5 000". The numbers come formatted. */
  commentCount: (used: string, max: string) => `${used} / ${max}`,
  /** Read to screen readers a moment after typing stops, near the limit only. */
  commentRemaining: (left: string) => `${left} caractères restants`,
  commentOver: (over: string) => `${over} caractères de trop`,
  /** Read with the comment box, never shown. */
  shortcutHint: 'Contrôle et Entrée envoient aussi votre réponse.',
  submit: 'Envoyer ma réponse',
  submitting: 'Envoi de votre réponse en cours',
  sending: 'Envoi en cours',
  cancelChange: 'Annuler',
  newTab: 'nouvel onglet',
  supersededBadge: 'Indice remplacé',
  summaryAnswer: 'Réponse',
  summaryComment: 'Commentaire',
  summaryGiven: 'Donnée le',
  noComment: 'Aucun commentaire',
  /** Read before the previous and the new answer, after a change: "avant : …, maintenant : …". */
  changedFrom: 'avant :',
  changedTo: 'maintenant :',
  recordedAnnounce: (label: string) => `Réponse enregistrée : ${label}.`,
  recordedTitle: 'Réponse enregistrée',
  recordedAt: (date: string, time: string) => `Le ${date} à ${time}`,
  recordedHint:
    'Vous pouvez la modifier tant que le lien est valable. La réponse précédente reste dans l’historique.',
  change: 'Modifier ma réponse',
  enteredByOther: 'Cette réponse a été saisie pour vous par l’entreprise, à partir de vos indications.',
  supersededTitle: 'Un indice plus récent existe',
  supersededText: 'Ce plan a été remplacé. Votre réponse sur cet indice sera quand même enregistrée.',
  unusableTitle: 'Ce lien ne fonctionne plus',
  unusableText:
    'Il a peut-être expiré, été remplacé par un nouveau lien, ou il est incomplet. Demandez un nouveau lien à la personne qui vous l’a envoyé.',
  errorTitle: 'La page n’a pas pu être chargée',
  sendErrorTitle: 'Votre réponse n’est pas encore partie',
  keptHint: 'Ce que vous avez saisi est conservé.',
  retry: 'Réessayer',
  planUnavailable: 'Le plan ne peut pas s’afficher ici. Téléchargez-le pour l’ouvrir sur votre appareil.',
  answer: 'Répondre',
  closePlan: 'Fermer le plan',
  previousPage: 'Page précédente',
  nextPage: 'Page suivante',
  pageOf: (page: number, pages: number) => `Page ${page} sur ${pages}`,
  pageImage: (page: number, pages: number) => `Plan, page ${page} sur ${pages}, en image`,
  zoomIn: 'Agrandir',
  zoomOut: 'Réduire',
  planTitle: 'Plan du document',
  planKind: 'Format PDF',
  planLoading: 'Chargement du plan en cours',
  openInDeviceViewer: 'Ouvrir dans la visionneuse de l’appareil',
  zoomLevel: (percent: number) => `Zoom ${percent} %`,
} as const

export const SESSION_WARNING = {
  title: 'Votre session va se terminer',
  description:
    'Pour votre sécurité, la session se ferme après un moment sans activité. Elle se terminera dans',
  stay: 'Rester connecté',
  signOut: 'Se déconnecter',
} as const

export const SHELL = {
  skipToContent: 'Aller au contenu',
  mainNavigation: 'Navigation principale',
  home: 'Paraphe, retour à l’accueil',
  openMenu: 'Ouvrir le menu',
  menuTitle: 'Menu',
  projects: 'Chantiers',
  /** Read after the person's name on the account button: "Khawla Lafrid, menu du compte". */
  userMenu: 'menu du compte',
  signedInAs: 'Connecté en tant que',
  theme: 'Thème',
  themeLight: 'Clair',
  themeDark: 'Sombre',
  themeSystem: 'Système',
} as const
