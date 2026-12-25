import {
  AlarmClock,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Hourglass,
  ShieldCheck,
  Ticket,
  Timer,
} from 'lucide-react'
import { useLangue } from '@/hooks/useLangue'
import { ROLES, STATUTS_TICKET } from '@/utils/constantes'
import { construireBadgeVariation, formaterMttr } from '@/utils/statistiques'
import CarteStatistique from './CarteStatistique'

// Construit un lien filtré vers `/tickets` en conservant le filtre événement actif si présent.
function construireLienTickets(parametres = {}, evenementId = 'TOUS') {
  const recherche = new URLSearchParams()
  Object.entries(parametres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== '') {
      recherche.set(cle, String(valeur))
    }
  })
  if (evenementId && evenementId !== 'TOUS') {
    recherche.set('evenement', String(evenementId))
  }
  const chaine = recherche.toString()
  return chaine ? `/tickets?${chaine}` : '/tickets'
}

// Ajoute l'infobulle explicite "vs période préc." au badge de variation.
function enrichirTendance(badge, titreComparaison) {
  return { ...badge, titre: titreComparaison }
}

/**
 * Construit les 4 cartes KPI analytiques adaptées au rôle connecté :
 *  - badges comparatifs vs période précédente à polarité sémantique ;
 *  - mise en avant du temps moyen de résolution (MTTR) et du respect SLA ;
 *  - navigation directe au clic vers la liste `/tickets` pré-filtrée.
 */
function construireCartesPourRole(role, ind, prec, evenementId, langue, t) {
  const titreComp = t('dashboard.vsPeriodePrec')
  const mttrFormate = formaterMttr(ind.mttrMinutes, langue)
  const mttrPrecFormate = prec?.mttrMinutes ? formaterMttr(prec.mttrMinutes, langue) : null

  if (role === ROLES.CLIENT) {
    const enTraitement = ind.nouveaux + ind.ouverts + ind.affectes + ind.enCours
    return [
      {
        cle: 'mes-tickets',
        titre: t('dashboard.kpi.mesTickets'),
        valeur: ind.totalTickets,
        icone: Ticket,
        variante: 'primaire',
        tendance: prec
          ? enrichirTendance(construireBadgeVariation(ind.totalTickets, prec.totalTickets), titreComp)
          : null,
        detail: t('dashboard.kpi.evenementsActifs', { count: ind.evenementsActifs }),
        lien: construireLienTickets({ rapide: 'mes' }, evenementId),
      },
      {
        cle: 'en-traitement',
        titre: t('dashboard.kpi.enCoursTraitement'),
        valeur: enTraitement,
        icone: Hourglass,
        variante: 'info',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(enTraitement, prec.enCoursTraitement, {
                inverserSens: true,
              }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.nouveauxEtEnCours', {
          nouveaux: ind.nouveaux,
          enCours: ind.enCours,
        }),
        lien: construireLienTickets({ statut: STATUTS_TICKET.EN_COURS }, evenementId),
      },
      {
        cle: 'resolus-client',
        titre: t('dashboard.kpi.resolusAValider'),
        valeur: ind.resolus,
        icone: CheckCircle2,
        variante: 'succes',
        tendance: prec
          ? enrichirTendance(construireBadgeVariation(ind.resolus, prec.resolus), titreComp)
          : null,
        detail: t('dashboard.kpi.enAttenteCloture'),
        lien: construireLienTickets({ statut: STATUTS_TICKET.RESOLU }, evenementId),
      },
      {
        cle: 'mttr-client',
        titre: t('dashboard.kpi.mttrTitre'),
        valeur: ind.mttrMinutes ?? 0,
        valeurTexte: mttrFormate,
        icone: Clock,
        variante: 'neutre',
        tendance:
          prec?.mttrMinutes && ind.mttrMinutes
            ? enrichirTendance(
                construireBadgeVariation(ind.mttrMinutes, prec.mttrMinutes, {
                  inverserSens: true,
                }),
                titreComp,
              )
            : null,
        detail: mttrPrecFormate
          ? t('dashboard.kpi.mttrPrecedent', { duree: mttrPrecFormate })
          : t('dashboard.kpi.mttrDetail'),
        lien: construireLienTickets({ statut: STATUTS_TICKET.CLOTURE }, evenementId),
      },
    ]
  }

  if (role === ROLES.TECHNICIEN) {
    const chargeActive = ind.affectes + ind.enCours
    return [
      {
        cle: 'affectes-tech',
        titre: t('dashboard.kpi.ticketsAffectes'),
        valeur: chargeActive,
        icone: ClipboardCheck,
        variante: 'primaire',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(chargeActive, prec.affectesActifs, { inverserSens: true }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.aDemarrerEnCours', {
          affectes: ind.affectes,
          enCours: ind.enCours,
        }),
        lien: construireLienTickets({ rapide: 'mes' }, 'TOUS'),
      },
      {
        cle: 'retard-tech',
        titre: t('dashboard.kpi.enRetardSla'),
        valeur: ind.enRetard,
        icone: AlertTriangle,
        variante: ind.enRetard > 0 ? 'danger' : 'succes',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(ind.enRetard, prec.enRetard, { inverserSens: true }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.echeancesDepassees'),
        lien: construireLienTickets({ retard: '1' }, 'TOUS'),
      },
      {
        cle: 'mttr-tech',
        titre: t('dashboard.kpi.mttrTitre'),
        valeur: ind.mttrMinutes ?? 0,
        valeurTexte: mttrFormate,
        icone: Clock,
        variante: 'info',
        tendance:
          prec?.mttrMinutes && ind.mttrMinutes
            ? enrichirTendance(
                construireBadgeVariation(ind.mttrMinutes, prec.mttrMinutes, {
                  inverserSens: true,
                }),
                titreComp,
              )
            : null,
        detail: mttrPrecFormate
          ? t('dashboard.kpi.mttrPrecedent', { duree: mttrPrecFormate })
          : t('dashboard.kpi.resolusEtClotures', {
              resolus: ind.resolus,
              clotures: ind.clotures,
            }),
        lien: construireLienTickets({ statut: STATUTS_TICKET.RESOLU }, 'TOUS'),
      },
      {
        cle: 'sla-tech',
        titre: t('dashboard.kpi.respectSla'),
        valeur: ind.tauxRespectSla,
        suffixe: ' %',
        icone: Timer,
        variante: ind.tauxRespectSla >= 90 ? 'succes' : 'attention',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(ind.tauxRespectSla, prec.tauxRespectSla, {
                modePoints: true,
              }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.objectif90'),
        lien: construireLienTickets({ rapide: 'sla' }, 'TOUS'),
      },
    ]
  }

  if (role === ROLES.ORGANISATEUR) {
    return [
      {
        cle: 'total-orga',
        titre: t('dashboard.kpi.totalTickets'),
        valeur: ind.totalTickets,
        icone: Ticket,
        variante: 'primaire',
        tendance: prec
          ? enrichirTendance(construireBadgeVariation(ind.totalTickets, prec.totalTickets), titreComp)
          : null,
        detail: t('dashboard.kpi.nouveauxOuverts', {
          nouveaux: ind.nouveaux,
          ouverts: ind.ouverts,
        }),
        lien: construireLienTickets({}, evenementId),
      },
      {
        cle: 'retard-orga',
        titre: t('dashboard.kpi.enRetardSla'),
        valeur: ind.enRetard,
        icone: AlarmClock,
        variante: ind.enRetard > 0 ? 'danger' : 'succes',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(ind.enRetard, prec.enRetard, { inverserSens: true }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.enCoursIntervention', { count: ind.enCours }),
        lien: construireLienTickets({ retard: '1' }, evenementId),
      },
      {
        cle: 'mttr-orga',
        titre: t('dashboard.kpi.mttrTitre'),
        valeur: ind.mttrMinutes ?? 0,
        valeurTexte: mttrFormate,
        icone: Clock,
        variante: 'info',
        tendance:
          prec?.mttrMinutes && ind.mttrMinutes
            ? enrichirTendance(
                construireBadgeVariation(ind.mttrMinutes, prec.mttrMinutes, {
                  inverserSens: true,
                }),
                titreComp,
              )
            : null,
        detail: mttrPrecFormate
          ? t('dashboard.kpi.mttrPrecedent', { duree: mttrPrecFormate })
          : t('dashboard.kpi.mttrDetail'),
        lien: construireLienTickets({ statut: STATUTS_TICKET.RESOLU }, evenementId),
      },
      {
        cle: 'sla-orga',
        titre: t('dashboard.kpi.respectSla'),
        valeur: ind.tauxRespectSla,
        suffixe: ' %',
        icone: ShieldCheck,
        variante: ind.tauxRespectSla >= 90 ? 'succes' : 'attention',
        tendance: prec
          ? enrichirTendance(
              construireBadgeVariation(ind.tauxRespectSla, prec.tauxRespectSla, {
                modePoints: true,
              }),
              titreComp,
            )
          : null,
        detail: t('dashboard.kpi.resolusEtClotures', {
          resolus: ind.resolus,
          clotures: ind.clotures,
        }),
        lien: construireLienTickets({ rapide: 'sla' }, evenementId),
      },
    ]
  }

  // Administrateur : vue globale de la plateforme (Volume, Retards SLA, MTTR, Respect global SLA).
  return [
    {
      cle: 'total-admin',
      titre: t('dashboard.kpi.totalTickets'),
      valeur: ind.totalTickets,
      icone: Ticket,
      variante: 'primaire',
      tendance: prec
        ? enrichirTendance(construireBadgeVariation(ind.totalTickets, prec.totalTickets), titreComp)
        : null,
      detail: t('dashboard.kpi.nouveauxOuverts', {
        nouveaux: ind.nouveaux,
        ouverts: ind.ouverts,
      }),
      lien: construireLienTickets({}, evenementId),
    },
    {
      cle: 'retard-admin',
      titre: t('dashboard.kpi.ticketsEnRetard'),
      valeur: ind.enRetard,
      icone: AlertOctagon,
      variante: ind.enRetard > 0 ? 'danger' : 'succes',
      tendance: prec
        ? enrichirTendance(
            construireBadgeVariation(ind.enRetard, prec.enRetard, { inverserSens: true }),
            titreComp,
          )
        : null,
      detail: t('dashboard.kpi.affectesEtEnCours', {
        affectes: ind.affectes,
        enCours: ind.enCours,
      }),
      lien: construireLienTickets({ retard: '1' }, evenementId),
    },
    {
      cle: 'mttr-admin',
      titre: t('dashboard.kpi.mttrTitre'),
      valeur: ind.mttrMinutes ?? 0,
      valeurTexte: mttrFormate,
      icone: Clock,
      variante: 'info',
      tendance:
        prec?.mttrMinutes && ind.mttrMinutes
          ? enrichirTendance(
              construireBadgeVariation(ind.mttrMinutes, prec.mttrMinutes, {
                inverserSens: true,
              }),
              titreComp,
            )
          : null,
      detail: mttrPrecFormate
        ? t('dashboard.kpi.mttrPrecedent', { duree: mttrPrecFormate })
        : t('dashboard.kpi.resolusEtClotures', {
            resolus: ind.resolus,
            clotures: ind.clotures,
          }),
      lien: construireLienTickets({ statut: STATUTS_TICKET.RESOLU }, evenementId),
    },
    {
      cle: 'sla-admin',
      titre: t('dashboard.kpi.respectGlobalSla'),
      valeur: ind.tauxRespectSla,
      suffixe: ' %',
      icone: Timer,
      variante: ind.tauxRespectSla >= 90 ? 'succes' : 'attention',
      tendance: prec
        ? enrichirTendance(
            construireBadgeVariation(ind.tauxRespectSla, prec.tauxRespectSla, {
              modePoints: true,
            }),
            titreComp,
          )
        : null,
      detail: t('dashboard.kpi.evenementsEtUtilisateurs', {
        evenements: ind.evenementsActifs,
        utilisateurs: ind.utilisateursActifs,
      }),
      lien: construireLienTickets({ rapide: 'sla' }, evenementId),
    },
  ]
}

/**
 * Grille responsive de cartes KPI comparatives et actionnables adaptée au rôle connecté.
 */
function GrilleKpisRole({ role, indicateurs, periodePrecedente = null, evenementId = 'TOUS' }) {
  const { langue, t } = useLangue()
  const cartes = construireCartesPourRole(role, indicateurs, periodePrecedente, evenementId, langue, t)

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
      {cartes.map((carte, index) => (
        <CarteStatistique
          key={carte.cle}
          titre={carte.titre}
          valeur={carte.valeur}
          valeurTexte={carte.valeurTexte ?? null}
          suffixe={carte.suffixe}
          icone={carte.icone}
          variante={carte.variante}
          tendance={carte.tendance}
          detail={carte.detail}
          lien={carte.lien}
          ariaLabelLien={t('dashboard.kpi.ouvrirFiltreAria', { titre: carte.titre })}
          delai={`${index * 55}ms`}
        />
      ))}
    </div>
  )
}

export default GrilleKpisRole
