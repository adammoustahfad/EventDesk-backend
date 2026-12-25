import { useState } from 'react'
import { AlertCircle, Timer } from 'lucide-react'
import BoutonChargement from '@/components/common/BoutonChargement'
import Modale from '@/components/common/Modale'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useLangue } from '@/hooks/useLangue'
import { DELAIS_SLA_EN_HEURES, PRIORITES, obtenirLibellePriorite } from '@/utils/constantes'

function valeursInitiales(ticket, evenementPreselectionne) {
  if (ticket) {
    return {
      titre: ticket.titre ?? '',
      description: ticket.description ?? '',
      evenementId: String(ticket.evenementId ?? ''),
      priorite: ticket.priorite ?? PRIORITES.MOYENNE,
    }
  }
  return {
    titre: '',
    description: '',
    evenementId: evenementPreselectionne ? String(evenementPreselectionne) : '',
    priorite: PRIORITES.MOYENNE,
  }
}

/**
 * Modale shadcn/ui (Dialog) de création ou de modification d'un ticket.
 * Règle métier EventDesk : seuls les événements actifs (non archivés) peuvent
 * recevoir un nouveau ticket ; le délai cible SLA s'affiche selon la priorité choisie.
 */
function FormulaireTicket({
  ouverte,
  ticketInitial = null,
  evenementsActifs = [],
  evenementPreselectionne = '',
  enCours = false,
  onFermer,
  onValider,
}) {
  const { langue, t } = useLangue()
  const estEdition = Boolean(ticketInitial)
  const [valeurs, setValeurs] = useState(() =>
    valeursInitiales(ticketInitial, evenementPreselectionne),
  )
  const [erreurs, setErreurs] = useState({})
  const [cleErreur, setCleErreur] = useState(0)

  function modifierChamp(champ, nouvelleValeur) {
    setValeurs((actuelles) => ({ ...actuelles, [champ]: nouvelleValeur }))
    if (erreurs[champ]) {
      setErreurs((actuelles) => ({ ...actuelles, [champ]: '' }))
    }
  }

  function validerFormulaire() {
    const nouvellesErreurs = {}

    if (!valeurs.titre.trim()) {
      nouvellesErreurs.titre = t('tickets.errTitreObligatoire')
    } else if (valeurs.titre.trim().length < 5) {
      nouvellesErreurs.titre = t('tickets.errTitreCourt')
    }

    if (!valeurs.evenementId) {
      nouvellesErreurs.evenementId = t('tickets.errEvenementObligatoire')
    }

    if (!valeurs.description.trim()) {
      nouvellesErreurs.description = t('tickets.errDescriptionObligatoire')
    }

    setErreurs(nouvellesErreurs)
    return Object.keys(nouvellesErreurs).length === 0
  }

  async function gererSoumission(evenement) {
    evenement.preventDefault()
    if (!validerFormulaire()) {
      setCleErreur((n) => n + 1)
      return
    }
    await onValider(valeurs)
  }

  const delaiCible = DELAIS_SLA_EN_HEURES[valeurs.priorite] ?? 24

  const boutonsPied = (
    <>
      <Button type="button" variant="outline" disabled={enCours} onClick={onFermer}>
        {t('commun.annuler')}
      </Button>
      <BoutonChargement
        type="submit"
        form="formulaire-ticket"
        chargement={enCours}
        disabled={evenementsActifs.length === 0}
      >
        {enCours
          ? t('commun.enregistrement')
          : estEdition
            ? t('commun.enregistrerModifications')
            : t('tickets.boutonCreer')}
      </BoutonChargement>
    </>
  )

  return (
    <Modale
      ouverte={ouverte}
      grande
      titre={
        estEdition
          ? t('tickets.formModifierTitre', { reference: ticketInitial.reference })
          : t('tickets.formCreerTitre')
      }
      description={t('tickets.formDesc')}
      onFermer={onFermer}
      pied={boutonsPied}
    >
      <form id="formulaire-ticket" onSubmit={gererSoumission} noValidate className="space-y-4">
        {Object.keys(erreurs).length > 0 && (
          <div
            key={cleErreur}
            role="alert"
            className="anim-secousse flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('tickets.formErreurGlobale')}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="ticket-titre">{t('tickets.champTitre')}</Label>
          <Input
            id="ticket-titre"
            type="text"
            placeholder={t('tickets.champTitrePlaceholder')}
            value={valeurs.titre}
            disabled={enCours}
            aria-invalid={Boolean(erreurs.titre)}
            onChange={(e) => modifierChamp('titre', e.target.value)}
          />
          {erreurs.titre && <p className="m-0 text-xs font-medium text-destructive">{erreurs.titre}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="space-y-1.5 sm:col-span-7">
            <Label htmlFor="ticket-evenement">{t('tickets.champEvenement')}</Label>
            <Select
              value={valeurs.evenementId || undefined}
              disabled={enCours || evenementsActifs.length === 0}
              onValueChange={(val) => modifierChamp('evenementId', val)}
            >
              <SelectTrigger
                id="ticket-evenement"
                className="w-full"
                aria-invalid={Boolean(erreurs.evenementId)}
              >
                <SelectValue placeholder={t('tickets.champEvenementPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {evenementsActifs.map((evt) => (
                  <SelectItem key={evt.id} value={String(evt.id)}>
                    {evt.titre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {erreurs.evenementId && (
              <p className="m-0 text-xs font-medium text-destructive">{erreurs.evenementId}</p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-5">
            <Label htmlFor="ticket-priorite">{t('tickets.champPriorite')}</Label>
            <Select
              value={valeurs.priorite}
              disabled={enCours}
              onValueChange={(val) => modifierChamp('priorite', val)}
            >
              <SelectTrigger id="ticket-priorite" className="w-full">
                <SelectValue placeholder={t('tickets.champPrioritePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {Object.values(PRIORITES).map((priorite) => (
                  <SelectItem key={priorite} value={priorite}>
                    {obtenirLibellePriorite(priorite, langue)} (SLA : {DELAIS_SLA_EN_HEURES[priorite]}{' '}
                    {t('commun.heureUnite')})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/[0.06] px-3.5 py-2.5 text-xs text-foreground">
          <Timer className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{t('tickets.infoDelaiSla', { heures: delaiCible })}</span>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ticket-description">{t('tickets.champDescription')}</Label>
          <Textarea
            id="ticket-description"
            rows={4}
            placeholder={t('tickets.champDescriptionPlaceholder')}
            value={valeurs.description}
            disabled={enCours}
            aria-invalid={Boolean(erreurs.description)}
            onChange={(e) => modifierChamp('description', e.target.value)}
          />
          {erreurs.description && (
            <p className="m-0 text-xs font-medium text-destructive">{erreurs.description}</p>
          )}
        </div>
      </form>
    </Modale>
  )
}

export default FormulaireTicket
