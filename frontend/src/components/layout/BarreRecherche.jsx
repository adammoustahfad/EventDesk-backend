import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Barre de recherche compacte de l'en-tête.
 * Valider la recherche ouvre la liste des tickets filtrée (/tickets?recherche=...).
 */
function BarreRecherche({ className, autoFocus = false, onRechercheValidee }) {
  const { t } = useLangue()
  const [parametresUrl] = useSearchParams()
  const rechercheUrl = parametresUrl.get('recherche') ?? ''

  const [texteRecherche, setTexteRecherche] = useState(rechercheUrl)
  const [derniereRechercheUrl, setDerniereRechercheUrl] = useState(rechercheUrl)
  const naviguer = useNavigate()

  if (rechercheUrl !== derniereRechercheUrl) {
    setDerniereRechercheUrl(rechercheUrl)
    setTexteRecherche(rechercheUrl)
  }

  function lancerRecherche(evenement) {
    evenement.preventDefault()
    const texte = texteRecherche.trim()
    if (texte === '') {
      naviguer('/tickets')
    } else {
      naviguer(`/tickets?recherche=${encodeURIComponent(texte)}`)
    }
    onRechercheValidee?.()
  }

  function effacerRecherche() {
    setTexteRecherche('')
    if (rechercheUrl !== '') {
      naviguer('/tickets')
    }
  }

  return (
    <form
      role="search"
      onSubmit={lancerRecherche}
      className={cn('relative min-w-0 flex-1 md:flex-initial md:w-52 lg:w-60', className)}
    >
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        autoFocus={autoFocus}
        placeholder={t('navigation.rechercherTicketPlaceholder')}
        aria-label={t('navigation.rechercherTicketLabel')}
        value={texteRecherche}
        onChange={(evenement) => setTexteRecherche(evenement.target.value)}
        className="h-9 rounded-lg border-border/80 bg-card/90 ps-8.5 pe-7 text-xs shadow-xs transition-colors focus-visible:bg-card sm:h-8.5 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {texteRecherche !== '' && (
        <button
          type="button"
          onClick={effacerRecherche}
          aria-label={t('navigation.effacerRecherche')}
          className="absolute top-1/2 end-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </form>
  )
}

export default BarreRecherche
