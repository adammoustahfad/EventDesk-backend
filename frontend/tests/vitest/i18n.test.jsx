import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import BoutonLangue from '@/components/layout/BoutonLangue'
import { Breadcrumb, BreadcrumbEllipsis } from '@/components/ui/breadcrumb'
import {
  Pagination as PaginationPrimitive,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { TooltipProvider } from '@/components/ui/tooltip'
import LangueProvider from '@/contexts/LangueProvider'
import { useLangue } from '@/hooks/useLangue'
import ar from '@/i18n/ar'
import en from '@/i18n/en'
import fr from '@/i18n/fr'
import {
  CLE_STOCKAGE_LANGUE,
  obtenirDirectionPourLangue,
  obtenirLocalePourLangue,
  traduire,
} from '@/i18n/traduction'
import {
  PRIORITES,
  ROLES,
  STATUTS_TICKET,
  obtenirLibellePriorite,
  obtenirLibelleRole,
  obtenirLibelleStatut,
} from '@/utils/constantes'
import { formaterDate, formaterDateRelative } from '@/utils/formatDate'
import {
  recupererMenuPourRole,
  recupererNavigationMobilePourRole,
} from '@/utils/navigation'
import { evaluerEtatSla } from '@/utils/sla'
import { TRANSITIONS_WORKFLOW, traduireTransitionWorkflow } from '@/utils/workflow'

// Collecte récursivement toutes les clés feuilles d'un dictionnaire imbriqué.
function collecterCles(objet, prefixe = '') {
  return Object.entries(objet).flatMap(([cle, valeur]) => {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle
    if (valeur && typeof valeur === 'object' && !Array.isArray(valeur)) {
      return collecterCles(valeur, chemin)
    }
    return [chemin]
  })
}

// Extrait la liste triée des variables `{{nom}}` présentes dans une chaîne de traduction.
function extraireVariables(chaine) {
  if (typeof chaine !== 'string') return []
  return Array.from(chaine.matchAll(/\{\{(\w+)\}\}/g), (m) => m[1]).sort()
}

function ComposantTestLangue() {
  const { langue, direction, estRtl, changerLangue, t } = useLangue()
  return (
    <div>
      <span data-testid="langue-active">{langue}</span>
      <span data-testid="direction-active">{direction}</span>
      <span data-testid="est-rtl">{String(estRtl)}</span>
      <span data-testid="titre-connexion">{t('auth.connexionTitre')}</span>
      <BoutonLangue />
      <button type="button" onClick={() => changerLangue('en')}>
        Forcer EN
      </button>
      <button type="button" onClick={() => changerLangue('ar')}>
        Forcer AR
      </button>
      <button type="button" onClick={() => changerLangue('fr')}>
        Forcer FR
      </button>
    </div>
  )
}

describe('Support multilingue FR / EN / AR et mode RTL (i18n)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'fr'
    document.documentElement.dir = 'ltr'
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    document.documentElement.lang = 'fr'
    document.documentElement.dir = 'ltr'
  })

  it('synchronise strictement 100 % des clés et variables entre fr.js, en.js et ar.js', () => {
    const clesFr = collecterCles(fr).sort()
    const clesEn = collecterCles(en).sort()
    const clesAr = collecterCles(ar).sort()

    expect(clesFr.filter((cle) => !clesEn.includes(cle))).toEqual([])
    expect(clesEn.filter((cle) => !clesFr.includes(cle))).toEqual([])
    expect(clesFr.filter((cle) => !clesAr.includes(cle))).toEqual([])
    expect(clesAr.filter((cle) => !clesFr.includes(cle))).toEqual([])
    expect(clesFr.length).toBeGreaterThan(250)

    // Vérifie que les types, longueurs de tableaux et placeholders {{var}} concordent sur les 3 langues.
    for (const cle of clesFr) {
      const valFr = traduire(cle, 'fr')
      const valEn = traduire(cle, 'en')
      const valAr = traduire(cle, 'ar')

      expect(Array.isArray(valFr)).toBe(Array.isArray(valEn))
      expect(Array.isArray(valFr)).toBe(Array.isArray(valAr))
      if (Array.isArray(valFr)) {
        expect(valEn.length).toBe(valFr.length)
        expect(valAr.length).toBe(valFr.length)
      } else {
        expect(typeof valFr).toBe('string')
        expect(typeof valEn).toBe('string')
        expect(typeof valAr).toBe('string')
        expect(valFr.trim().length).toBeGreaterThan(0)
        expect(valEn.trim().length).toBeGreaterThan(0)
        expect(valAr.trim().length).toBeGreaterThan(0)
        expect(extraireVariables(valEn)).toEqual(extraireVariables(valFr))
        expect(extraireVariables(valAr)).toEqual(extraireVariables(valFr))
      }
    }
  })

  it('traduit, interpole les paramètres et applique les replis attendus dans traduire()', () => {
    expect(traduire('auth.connexionTitre', 'fr')).toBe('Connexion')
    expect(traduire('auth.connexionTitre', 'en')).toBe('Sign in')
    expect(traduire('auth.connexionTitre', 'ar')).toBe('تسجيل الدخول')

    // Interpolation avec nombre 0 et entier positif sur les 3 langues.
    expect(traduire('notifications.toutMarquerLu', 'fr', { count: 0 })).toBe(
      'Tout marquer comme lu (0)',
    )
    expect(traduire('notifications.toutMarquerLu', 'en', { count: 3 })).toBe(
      'Mark all as read (3)',
    )
    expect(traduire('notifications.toutMarquerLu', 'ar', { count: 4 })).toBe(
      'تحديد الكل كمقروء (4)',
    )

    // Langue inconnue → repli vers le français par défaut.
    expect(traduire('auth.connexionTitre', 'de')).toBe('Connexion')

    // Clé inexistante → retourne la clé brute sans lever d'erreur.
    expect(traduire('domaine.cle.inexistante', 'ar')).toBe('domaine.cle.inexistante')
  })

  it('bascule FR / EN / AR en direct, applique dir="rtl" + lang="ar" et persiste après rechargement', async () => {
    const utilisateur = userEvent.setup()

    const { unmount } = render(
      <LangueProvider>
        <TooltipProvider>
          <ComposantTestLangue />
        </TooltipProvider>
      </LangueProvider>,
    )

    // Français par défaut + attributs <html lang="fr" dir="ltr">.
    expect(screen.getByTestId('langue-active')).toHaveTextContent('fr')
    expect(screen.getByTestId('direction-active')).toHaveTextContent('ltr')
    expect(screen.getByTestId('est-rtl')).toHaveTextContent('false')
    expect(screen.getByTestId('titre-connexion')).toHaveTextContent('Connexion')
    expect(document.documentElement.lang).toBe('fr')
    expect(document.documentElement.dir).toBe('ltr')

    // Bascule instantanée vers l'anglais via BoutonLangue.
    await utilisateur.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByTestId('langue-active')).toHaveTextContent('en')
    expect(screen.getByTestId('direction-active')).toHaveTextContent('ltr')
    expect(screen.getByTestId('titre-connexion')).toHaveTextContent('Sign in')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(localStorage.getItem(CLE_STOCKAGE_LANGUE)).toBe('en')

    // Bascule instantanée vers l'arabe (RTL) via BoutonLangue.
    await utilisateur.click(screen.getByRole('button', { name: 'العربية' }))
    expect(screen.getByTestId('langue-active')).toHaveTextContent('ar')
    expect(screen.getByTestId('direction-active')).toHaveTextContent('rtl')
    expect(screen.getByTestId('est-rtl')).toHaveTextContent('true')
    expect(screen.getByTestId('titre-connexion')).toHaveTextContent('تسجيل الدخول')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(localStorage.getItem(CLE_STOCKAGE_LANGUE)).toBe('ar')

    // Simule un rechargement de page (F5) : démontage puis remontage du provider.
    unmount()
    render(
      <LangueProvider>
        <TooltipProvider>
          <ComposantTestLangue />
        </TooltipProvider>
      </LangueProvider>,
    )

    expect(screen.getByTestId('langue-active')).toHaveTextContent('ar')
    expect(screen.getByTestId('direction-active')).toHaveTextContent('rtl')
    expect(screen.getByTestId('est-rtl')).toHaveTextContent('true')
    expect(screen.getByTestId('titre-connexion')).toHaveTextContent('تسجيل الدخول')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')

    // Retour au français → rétablit dir="ltr" et lang="fr".
    await utilisateur.click(screen.getByRole('button', { name: 'Français' }))
    expect(document.documentElement.lang).toBe('fr')
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('localise les libellés métier, SLA, dates (ar-MA en chiffres latins) et navigation sans modifier les codes backend', () => {
    // Codes techniques backend strictement inchangés
    expect(STATUTS_TICKET.EN_COURS).toBe('EN_COURS')
    expect(PRIORITES.CRITIQUE).toBe('CRITIQUE')
    expect(ROLES.ADMINISTRATEUR).toBe('ROLE_ADMIN')

    // Directions et locales
    expect(obtenirDirectionPourLangue('fr')).toBe('ltr')
    expect(obtenirDirectionPourLangue('en')).toBe('ltr')
    expect(obtenirDirectionPourLangue('ar')).toBe('rtl')
    expect(obtenirLocalePourLangue('fr')).toBe('fr-FR')
    expect(obtenirLocalePourLangue('en')).toBe('en-US')
    expect(obtenirLocalePourLangue('ar')).toBe('ar-MA')

    // Libellés localisés FR / EN / AR
    expect(obtenirLibelleStatut(STATUTS_TICKET.EN_COURS, 'fr')).toBe('En cours')
    expect(obtenirLibelleStatut(STATUTS_TICKET.EN_COURS, 'en')).toBe('In progress')
    expect(obtenirLibelleStatut(STATUTS_TICKET.EN_COURS, 'ar')).toBe('قيد المعالجة')
    expect(obtenirLibellePriorite(PRIORITES.CRITIQUE, 'en')).toBe('Critical')
    expect(obtenirLibellePriorite(PRIORITES.CRITIQUE, 'ar')).toBe('حرجة')
    expect(obtenirLibelleRole(ROLES.ADMINISTRATEUR, 'en')).toBe('Administrator')
    expect(obtenirLibelleRole(ROLES.ADMINISTRATEUR, 'ar')).toBe('مدير النظام')

    // Dates localisées EN et AR (ar-MA avec chiffres latins 0-9 uniquement)
    expect(formaterDate('2026-05-15T10:00:00Z', 'en')).toContain('May')
    const dateAr = formaterDate('2026-05-15T10:00:00Z', 'ar')
    expect(dateAr).toContain('2026')
    expect(dateAr).toContain('15')
    expect(dateAr).not.toMatch(/[٠-٩]/)

    const relativeAr = formaterDateRelative(new Date(Date.now() - 2 * 3600 * 1000).toISOString(), 'ar')
    expect(relativeAr).not.toBe('—')
    expect(relativeAr).not.toMatch(/[٠-٩]/)

    // SLA localisé en EN et AR
    const maintenant = Date.now()
    const ticketEnCours = {
      statut: STATUTS_TICKET.EN_COURS,
      dateCreation: new Date(maintenant - 2 * 3600 * 1000).toISOString(),
      echeance: new Date(maintenant + 2 * 3600 * 1000).toISOString(),
    }
    expect(evaluerEtatSla(ticketEnCours, 75, 'en').libelle).toContain('remaining')
    expect(evaluerEtatSla(ticketEnCours, 75, 'ar').libelle).toContain('متبقي')

    // Navigation desktop et barre mobile localisées en EN et AR (sans Notifications dans le menu principal)
    const menuAr = recupererMenuPourRole(ROLES.ADMINISTRATEUR, 'ar')
    const liensMenuAr = menuAr.flatMap((section) => section.elements)
    expect(liensMenuAr.some((item) => item.libelle === 'لوحة التحكم')).toBe(true)
    expect(liensMenuAr.some((item) => item.chemin === '/notifications')).toBe(false)

    const ongletsMobileAr = recupererNavigationMobilePourRole(ROLES.CLIENT, 'ar')
    expect(ongletsMobileAr.length).toBeGreaterThanOrEqual(3)
    expect(ongletsMobileAr.some((item) => item.libelle === 'التذاكر')).toBe(true)

    // Transitions workflow localisées
    expect(traduireTransitionWorkflow(TRANSITIONS_WORKFLOW[0], 'en').libelle).toBe('Triage and open')
    expect(traduireTransitionWorkflow(TRANSITIONS_WORKFLOW[0], 'ar').libelle).toBe('تصنيف وفتح التذكرة')
  })

  it('localise les attributs ARIA des primitives UI en FR, EN et AR', async () => {
    const utilisateur = userEvent.setup()

    render(
      <LangueProvider>
        <TooltipProvider>
          <BoutonLangue />
          <Breadcrumb>
            <BreadcrumbEllipsis />
          </Breadcrumb>
          <PaginationPrimitive>
            <PaginationPrevious />
            <PaginationNext />
          </PaginationPrimitive>
        </TooltipProvider>
      </LangueProvider>,
    )

    // FR par défaut (libellés exacts attendus par les tests E2E)
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page précédente' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page suivante' })).toBeInTheDocument()

    // EN
    await utilisateur.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument()

    // AR (RTL)
    await utilisateur.click(screen.getByRole('button', { name: 'العربية' }))
    expect(screen.getByRole('navigation', { name: 'مسار التنقل' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'ترقيم الصفحات' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'الصفحة السابقة' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'الصفحة التالية' })).toBeInTheDocument()
  })
})
