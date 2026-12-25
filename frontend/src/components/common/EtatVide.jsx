import { Inbox } from 'lucide-react'

/**
 * État vide shadcn/ui affiché lorsqu'une liste ou une vue n'a aucun contenu à présenter.
 *
 * Props :
 *  - icone   : composant icône Lucide React (ex. Inbox, Ticket)
 *  - titre   : titre court
 *  - message : explication complémentaire (optionnelle)
 *  - action  : bouton ou lien proposé à l'utilisateur (optionnel)
 */
function EtatVide({ icone: Icone = Inbox, titre, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icone className="size-6" aria-hidden="true" />
      </div>
      <h2 className="m-0 text-base font-semibold text-foreground">{titre}</h2>
      {message && (
        <p className="m-0 mt-1.5 max-w-md text-sm text-muted-foreground leading-relaxed">
          {message}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export default EtatVide
