import EnTeteImpression from '@/components/common/EnTeteImpression'
import { useLangue } from '@/hooks/useLangue'
import { obtenirLibellePriorite, obtenirLibelleStatut } from '@/utils/constantes'
import { evaluerEtatSla } from '@/utils/sla'

/**
 * En-tête éditorial et tableau synthétique dédiés exclusivement à l'impression /
 * export PDF (`@media print`). Le tableau n'est monté que pendant l'impression pour
 * ne pas alourdir le DOM ni interférer avec les sélecteurs du tableau interactif.
 */
function RapportImpressionTickets({
  tickets = [],
  compteurs,
  dateImpression = '',
  filtresResume = '',
  modeImpression = false,
  chargement = false,
}) {
  const { langue, t } = useLangue()

  return (
    <>
      <EnTeteImpression
        titre={t('tickets.rapportTitre')}
        dateGeneration={dateImpression}
        resume={t('tickets.rapportResume', {
          total: tickets.length,
          enRetard: compteurs.enRetard,
          enCours: compteurs.enCours,
        })}
        filtres={filtresResume || t('commun.aucunFiltreActif')}
      />

      {modeImpression && !chargement && tickets.length > 0 && (
        <table className="print-only w-full text-start text-xs">
          <thead>
            <tr>
              <th>{t('tickets.colReference')}</th>
              <th>{t('evenements.colIncident')}</th>
              <th>{t('tickets.evenement')}</th>
              <th>{t('tickets.colTechnicien')}</th>
              <th>{t('tickets.colPriorite')}</th>
              <th>{t('tickets.colStatut')}</th>
              <th>{t('dashboard.colSla')}</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td className="font-mono font-semibold whitespace-nowrap">{ticket.reference}</td>
                <td className="font-medium">{ticket.titre}</td>
                <td>{ticket.evenementTitre}</td>
                <td>{ticket.technicienNom || t('commun.nonAffecte')}</td>
                <td className="whitespace-nowrap">
                  {obtenirLibellePriorite(ticket.priorite, langue)}
                </td>
                <td className="whitespace-nowrap">
                  {obtenirLibelleStatut(ticket.statut, langue)}
                </td>
                <td className="whitespace-nowrap">{evaluerEtatSla(ticket, 75, langue).libelle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export default RapportImpressionTickets
