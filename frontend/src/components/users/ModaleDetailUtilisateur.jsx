import { Pencil } from 'lucide-react'
import Modale from '@/components/common/Modale'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { obtenirLibelleRole } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { calculerInitiales } from '@/utils/formatTexte'

/**
 * Modale shadcn/ui de consultation détaillée d'un compte utilisateur (espace Administrateur).
 */
function ModaleDetailUtilisateur({ utilisateur, onFermer, onModifier }) {
  const { langue, t } = useLangue()
  if (!utilisateur) return null

  return (
    <Modale
      ouverte={Boolean(utilisateur)}
      titre={t('utilisateurs.profilDe', { nom: utilisateur.nom })}
      onFermer={onFermer}
      pied={
        <>
          <Button type="button" variant="outline" onClick={onFermer}>
            {t('commun.fermer')}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onFermer()
              onModifier(utilisateur)
            }}
          >
            <Pencil className="size-4" aria-hidden="true" />
            {t('commun.modifier')}
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="size-11">
            <AvatarFallback className="text-sm font-semibold">
              {calculerInitiales(utilisateur.nom)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold text-foreground">
              {utilisateur.nom}
            </div>
            <div className="truncate text-xs text-muted-foreground">{utilisateur.email}</div>
          </div>
        </div>

        <Badge variant={utilisateur.actif ? 'success' : 'warning'} className="shrink-0">
          {utilisateur.actif ? t('utilisateurs.badgeCompteActif') : t('utilisateurs.badgeSuspendu')}
        </Badge>
      </div>

      <Separator className="my-4" />

      <dl className="m-0 divide-y divide-border text-xs">
        <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
          <dt className="text-muted-foreground">{t('utilisateurs.roleAttribue')}</dt>
          <dd className="m-0">
            <Badge variant="default">{obtenirLibelleRole(utilisateur.role, langue)}</Badge>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-muted-foreground">{t('utilisateurs.serviceSpecialite')}</dt>
          <dd className="m-0 text-end text-foreground">{utilisateur.departement || '—'}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-muted-foreground">{t('utilisateurs.telephone')}</dt>
          <dd dir="ltr" className="m-0 text-end text-foreground">
            {utilisateur.telephone || '—'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-muted-foreground">{t('utilisateurs.creeLe')}</dt>
          <dd className="m-0 text-end text-foreground">
            {formaterDateHeure(utilisateur.dateCreation, langue)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-muted-foreground">{t('utilisateurs.ticketsCrees')}</dt>
          <dd className="m-0 font-semibold text-foreground tabular-nums">
            {utilisateur.ticketsCrees ?? 0}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
          <dt className="text-muted-foreground">{t('utilisateurs.ticketsTraites')}</dt>
          <dd className="m-0 font-semibold text-foreground tabular-nums">
            {utilisateur.ticketsTraites ?? 0}
          </dd>
        </div>
      </dl>
    </Modale>
  )
}

export default ModaleDetailUtilisateur
