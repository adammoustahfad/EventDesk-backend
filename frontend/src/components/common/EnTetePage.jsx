/**
 * En-tête de page SaaS aéré : titre fort, sous-titre lisible et barre d'actions alignée.
 */
function EnTetePage({ titre, description, children }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 flex-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem] leading-tight">
          {titre}
        </h1>
        {description && (
          <p className="m-0 mt-1.5 text-sm text-muted-foreground leading-relaxed">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5 lg:justify-end">
          {children}
        </div>
      )}
    </div>
  )
}

export default EnTetePage
