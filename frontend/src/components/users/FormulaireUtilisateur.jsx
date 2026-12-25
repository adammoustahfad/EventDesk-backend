import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import BoutonChargement from '@/components/common/BoutonChargement'
import ChampMotDePasse from '@/components/common/ChampMotDePasse'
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
import { Switch } from '@/components/ui/switch'
import { useLangue } from '@/hooks/useLangue'
import { ROLES, obtenirLibelleRole } from '@/utils/constantes'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function valeursInitiales(utilisateur) {
  if (!utilisateur) {
    return {
      nom: '',
      email: '',
      role: ROLES.CLIENT,
      telephone: '',
      departement: '',
      motDePasse: '',
      actif: true,
    }
  }
  return {
    nom: utilisateur.nom ?? '',
    email: utilisateur.email ?? '',
    role: utilisateur.role ?? ROLES.CLIENT,
    telephone: utilisateur.telephone ?? '',
    departement: utilisateur.departement ?? '',
    motDePasse: '',
    actif: utilisateur.actif ?? true,
  }
}

/**
 * Modale shadcn/ui de création administrative ou de modification d'un utilisateur.
 * Règle métier (§3.1) : la création d'un compte est réservée à l'Administrateur.
 */
function FormulaireUtilisateur({
  ouverte,
  utilisateurInitial = null,
  enCours = false,
  onFermer,
  onValider,
}) {
  const { langue, t } = useLangue()
  const estEdition = Boolean(utilisateurInitial)
  const [valeurs, setValeurs] = useState(() => valeursInitiales(utilisateurInitial))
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

    if (!valeurs.nom.trim()) {
      nouvellesErreurs.nom = t('utilisateurs.errNomObligatoire')
    } else if (valeurs.nom.trim().length < 2) {
      nouvellesErreurs.nom = t('utilisateurs.errNomCourt')
    }

    if (!valeurs.email.trim()) {
      nouvellesErreurs.email = t('utilisateurs.errEmailObligatoire')
    } else if (!REGEX_EMAIL.test(valeurs.email.trim())) {
      nouvellesErreurs.email = t('utilisateurs.errEmailFormat')
    }

    // Mot de passe temporaire obligatoire uniquement lors de la création administrative.
    if (!estEdition) {
      if (!valeurs.motDePasse) {
        nouvellesErreurs.motDePasse = t('utilisateurs.errMdpTempObligatoire')
      } else if (valeurs.motDePasse.length < 8) {
        nouvellesErreurs.motDePasse = t('utilisateurs.errMdpCourt')
      }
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
      <BoutonChargement type="submit" form="formulaire-utilisateur" chargement={enCours}>
        {enCours
          ? t('commun.enregistrement')
          : estEdition
            ? t('commun.enregistrerModifications')
            : t('utilisateurs.boutonCreer')}
      </BoutonChargement>
    </>
  )

  return (
    <Modale
      ouverte={ouverte}
      grande
      titre={
        estEdition
          ? t('utilisateurs.formModifierTitre', { nom: utilisateurInitial.nom })
          : t('utilisateurs.formCreerTitre')
      }
      description={t('utilisateurs.formDesc')}
      onFermer={onFermer}
      pied={boutonsPied}
    >
      <form id="formulaire-utilisateur" onSubmit={gererSoumission} noValidate className="space-y-4">
        {Object.keys(erreurs).length > 0 && (
          <div
            key={cleErreur}
            role="alert"
            className="anim-secousse flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('utilisateurs.formCorriger')}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="user-nom">{t('utilisateurs.champNom')}</Label>
            <Input
              id="user-nom"
              type="text"
              placeholder={t('utilisateurs.champNomPlaceholder')}
              value={valeurs.nom}
              disabled={enCours}
              aria-invalid={Boolean(erreurs.nom)}
              onChange={(e) => modifierChamp('nom', e.target.value)}
            />
            {erreurs.nom && <p className="m-0 text-xs font-medium text-destructive">{erreurs.nom}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-email">{t('utilisateurs.champEmail')}</Label>
            <Input
              id="user-email"
              type="email"
              placeholder={t('auth.emailPlaceholder')}
              value={valeurs.email}
              disabled={enCours}
              aria-invalid={Boolean(erreurs.email)}
              onChange={(e) => modifierChamp('email', e.target.value)}
            />
            {erreurs.email && (
              <p className="m-0 text-xs font-medium text-destructive">{erreurs.email}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="user-role">{t('utilisateurs.champRole')}</Label>
            <Select
              value={valeurs.role}
              disabled={enCours}
              onValueChange={(val) => modifierChamp('role', val)}
            >
              <SelectTrigger id="user-role" className="w-full">
                <SelectValue placeholder={t('commun.choisirRole')} />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ROLES).map((codeRole) => (
                  <SelectItem key={codeRole} value={codeRole}>
                    {obtenirLibelleRole(codeRole, langue)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-departement">{t('utilisateurs.champDepartement')}</Label>
            <Input
              id="user-departement"
              type="text"
              placeholder={t('utilisateurs.champDepartementPlaceholder')}
              value={valeurs.departement}
              disabled={enCours}
              onChange={(e) => modifierChamp('departement', e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="user-telephone">{t('utilisateurs.champTelephone')}</Label>
          <Input
            id="user-telephone"
            type="tel"
            placeholder="+212 6 00 00 00 00"
            value={valeurs.telephone}
            disabled={enCours}
            onChange={(e) => modifierChamp('telephone', e.target.value)}
          />
        </div>

        {!estEdition ? (
          <ChampMotDePasse
            id="user-mdp"
            libelle={t('utilisateurs.champMdpTemp')}
            autoComplete="new-password"
            placeholder={t('utilisateurs.champMdpTempPlaceholder')}
            valeur={valeurs.motDePasse}
            erreur={erreurs.motDePasse}
            desactive={enCours}
            onChange={(e) => modifierChamp('motDePasse', e.target.value)}
          />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 p-3.5">
            <Label
              htmlFor="user-actif"
              className="cursor-pointer text-xs font-normal text-foreground leading-relaxed"
            >
              {t('utilisateurs.champActifLabel')}
            </Label>
            <Switch
              id="user-actif"
              checked={valeurs.actif}
              disabled={enCours}
              onCheckedChange={(etat) => modifierChamp('actif', etat)}
            />
          </div>
        )}
      </form>
    </Modale>
  )
}

export default FormulaireUtilisateur
