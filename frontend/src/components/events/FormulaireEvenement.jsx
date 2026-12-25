import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import BoutonChargement from '@/components/common/BoutonChargement'
import Modale from '@/components/common/Modale'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useLangue } from '@/hooks/useLangue'
import { versInputDateTimeLocal } from '@/utils/formatDate'

/**
 * Construit les valeurs initiales du formulaire (vide en création, pré-rempli en modification).
 */
function valeursInitiales(evenement) {
  if (!evenement) {
    return {
      titre: '',
      description: '',
      dateDebut: '',
      dateFin: '',
      lieu: '',
    }
  }
  return {
    titre: evenement.titre ?? '',
    description: evenement.description ?? '',
    dateDebut: versInputDateTimeLocal(evenement.dateDebut),
    dateFin: versInputDateTimeLocal(evenement.dateFin),
    lieu: evenement.lieu ?? '',
  }
}

/**
 * Modale shadcn/ui (Dialog) de création ou de modification d'un événement.
 * Valide tous les champs obligatoires et vérifie que la date de fin est postérieure au début.
 */
function FormulaireEvenement({
  ouverte,
  evenementInitial = null,
  enCours = false,
  onFermer,
  onValider,
}) {
  const { t } = useLangue()
  const estEdition = Boolean(evenementInitial)
  const [valeurs, setValeurs] = useState(() => valeursInitiales(evenementInitial))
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
      nouvellesErreurs.titre = t('evenements.errTitreObligatoire')
    } else if (valeurs.titre.trim().length < 3) {
      nouvellesErreurs.titre = t('evenements.errTitreCourt')
    }

    if (!valeurs.lieu.trim()) {
      nouvellesErreurs.lieu = t('evenements.errLieuObligatoire')
    }

    if (!valeurs.dateDebut) {
      nouvellesErreurs.dateDebut = t('evenements.errDebutObligatoire')
    }

    if (!valeurs.dateFin) {
      nouvellesErreurs.dateFin = t('evenements.errFinObligatoire')
    } else if (valeurs.dateDebut && new Date(valeurs.dateFin) <= new Date(valeurs.dateDebut)) {
      nouvellesErreurs.dateFin = t('evenements.errFinAvantDebut')
    }

    if (!valeurs.description.trim()) {
      nouvellesErreurs.description = t('evenements.errDescriptionObligatoire')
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

  const boutonsPied = (
    <>
      <Button type="button" variant="outline" disabled={enCours} onClick={onFermer}>
        {t('commun.annuler')}
      </Button>
      <BoutonChargement type="submit" form="formulaire-evenement" chargement={enCours}>
        {enCours
          ? t('commun.enregistrement')
          : estEdition
            ? t('commun.enregistrerModifications')
            : t('evenements.boutonCreer')}
      </BoutonChargement>
    </>
  )

  return (
    <Modale
      ouverte={ouverte}
      grande
      titre={
        estEdition
          ? t('evenements.formModifierTitre', { titre: evenementInitial.titre })
          : t('evenements.formCreerTitre')
      }
      description={t('evenements.formDescription')}
      onFermer={onFermer}
      pied={boutonsPied}
    >
      <form id="formulaire-evenement" onSubmit={gererSoumission} noValidate className="space-y-4">
        {Object.keys(erreurs).length > 0 && (
          <div
            key={cleErreur}
            role="alert"
            className="anim-secousse flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('evenements.formCorrigerChamps')}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="evt-titre">{t('evenements.champTitre')}</Label>
          <Input
            id="evt-titre"
            type="text"
            placeholder={t('evenements.champTitrePlaceholder')}
            value={valeurs.titre}
            disabled={enCours}
            aria-invalid={Boolean(erreurs.titre)}
            onChange={(e) => modifierChamp('titre', e.target.value)}
          />
          {erreurs.titre && <p className="m-0 text-xs font-medium text-destructive">{erreurs.titre}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="evt-lieu">{t('evenements.champLieu')}</Label>
          <Input
            id="evt-lieu"
            type="text"
            placeholder={t('evenements.champLieuPlaceholder')}
            value={valeurs.lieu}
            disabled={enCours}
            aria-invalid={Boolean(erreurs.lieu)}
            onChange={(e) => modifierChamp('lieu', e.target.value)}
          />
          {erreurs.lieu && <p className="m-0 text-xs font-medium text-destructive">{erreurs.lieu}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="evt-debut">{t('evenements.champDebut')}</Label>
            <Input
              id="evt-debut"
              type="datetime-local"
              value={valeurs.dateDebut}
              disabled={enCours}
              aria-invalid={Boolean(erreurs.dateDebut)}
              onChange={(e) => modifierChamp('dateDebut', e.target.value)}
            />
            {erreurs.dateDebut && (
              <p className="m-0 text-xs font-medium text-destructive">{erreurs.dateDebut}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="evt-fin">{t('evenements.champFin')}</Label>
            <Input
              id="evt-fin"
              type="datetime-local"
              value={valeurs.dateFin}
              disabled={enCours}
              aria-invalid={Boolean(erreurs.dateFin)}
              onChange={(e) => modifierChamp('dateFin', e.target.value)}
            />
            {erreurs.dateFin && (
              <p className="m-0 text-xs font-medium text-destructive">{erreurs.dateFin}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="evt-description">{t('evenements.champDescription')}</Label>
          <Textarea
            id="evt-description"
            rows={4}
            placeholder={t('evenements.champDescriptionPlaceholder')}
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

export default FormulaireEvenement
