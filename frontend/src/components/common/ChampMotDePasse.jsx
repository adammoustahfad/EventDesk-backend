import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLangue } from '../../hooks/useLangue'

/**
 * Champ de saisie de mot de passe shadcn/ui avec bouton pour afficher ou masquer les caractères.
 * Réutilisé sur la page de connexion et sur la page de réinitialisation.
 */
function ChampMotDePasse({
  id,
  libelle,
  valeur,
  onChange,
  erreur,
  placeholder = '••••••••',
  autoComplete = 'current-password',
  desactive = false,
}) {
  const { t } = useLangue()
  const [motDePasseVisible, setMotDePasseVisible] = useState(false)

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <div className="relative">
        <Input
          id={id}
          type={motDePasseVisible ? 'text' : 'password'}
          className="h-10.5 pe-11 sm:h-9 sm:pe-10"
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={valeur}
          disabled={desactive}
          onChange={onChange}
          aria-invalid={Boolean(erreur)}
          aria-describedby={erreur ? `${id}-erreur` : undefined}
        />
        <button
          type="button"
          className="absolute top-1/2 end-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer disabled:opacity-50 sm:end-2 sm:size-7"
          aria-label={
            motDePasseVisible ? t('commun.masquerMotDePasse') : t('commun.afficherMotDePasse')
          }
          title={motDePasseVisible ? t('commun.masquer') : t('commun.afficher')}
          disabled={desactive}
          onClick={() => setMotDePasseVisible((etat) => !etat)}
        >
          {motDePasseVisible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {erreur && (
        <p
          id={`${id}-erreur`}
          role="alert"
          className="anim-apparition-rapide m-0 text-xs font-medium text-destructive"
        >
          {erreur}
        </p>
      )}
    </div>
  )
}

export default ChampMotDePasse
