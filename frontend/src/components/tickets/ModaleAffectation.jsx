import { useState } from 'react'
import BoutonChargement from '@/components/common/BoutonChargement'
import Modale from '@/components/common/Modale'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'

/**
 * Modale shadcn/ui d'affectation d'un ticket à un technicien.
 * Règle métier EventDesk (§3.3) : réservée à l'Organisateur et à l'Administrateur.
 */
function ModaleAffectation({
  ouverte,
  ticket,
  techniciens = [],
  enCours = false,
  onFermer,
  onConfirmer,
}) {
  const { t } = useLangue()
  const [technicienId, setTechnicienId] = useState(
    ticket?.technicienId ? String(ticket.technicienId) : '',
  )
  const [erreur, setErreur] = useState('')

  async function gererSoumission(evenement) {
    evenement.preventDefault()
    if (!technicienId) {
      setErreur(t('tickets.modaleAffecterErreur'))
      return
    }
    setErreur('')
    await onConfirmer(Number(technicienId))
  }

  const boutonsPied = (
    <>
      <Button type="button" variant="outline" disabled={enCours} onClick={onFermer}>
        {t('commun.annuler')}
      </Button>
      <BoutonChargement type="submit" form="formulaire-affectation" chargement={enCours}>
        {enCours ? t('tickets.modaleAffecterEnCours') : t('tickets.modaleAffecterBouton')}
      </BoutonChargement>
    </>
  )

  return (
    <Modale
      ouverte={ouverte}
      titre={
        ticket
          ? t('tickets.modaleAffecterTitre', { reference: ticket.reference })
          : t('tickets.modaleAffecterTitreDefaut')
      }
      description={t('tickets.modaleAffecterDesc')}
      onFermer={onFermer}
      pied={boutonsPied}
    >
      <form id="formulaire-affectation" onSubmit={gererSoumission} noValidate className="space-y-4">
        {ticket && (
          <div className="rounded-lg border border-border bg-muted/35 p-3 text-xs text-muted-foreground">
            {t('tickets.modaleAffecterTicketLabel')}{' '}
            <strong className="font-semibold text-foreground">{ticket.titre}</strong>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="selection-technicien">{t('tickets.modaleAffecterChamp')}</Label>
          <Select
            value={technicienId || undefined}
            disabled={enCours}
            onValueChange={(val) => {
              setTechnicienId(val)
              if (erreur) setErreur('')
            }}
          >
            <SelectTrigger
              id="selection-technicien"
              className="w-full"
              aria-invalid={Boolean(erreur)}
            >
              <SelectValue placeholder={t('tickets.modaleAffecterPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              {techniciens.map((tech) => (
                <SelectItem key={tech.id} value={String(tech.id)}>
                  {tech.nom}
                  {tech.specialite ? ` — ${tech.specialite}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {erreur && <p className="m-0 text-xs font-medium text-destructive">{erreur}</p>}
        </div>
      </form>
    </Modale>
  )
}

export default ModaleAffectation
