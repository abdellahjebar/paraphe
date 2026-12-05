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
