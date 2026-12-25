import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarRange,
  Pencil,
  RotateCcw,
  Search,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wrench,
} from 'lucide-react'
import { Navigate } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EnTetePage from '@/components/common/EnTetePage'
import EtatVide from '@/components/common/EtatVide'
import ModaleConfirmation from '@/components/common/ModaleConfirmation'
import Pagination from '@/components/common/Pagination'
import SqueletteListe from '@/components/common/SqueletteListe'
import TableauAnime from '@/components/common/TableauAnime'
import CarteStatistique from '@/components/dashboard/CarteStatistique'
import FormulaireUtilisateur from '@/components/users/FormulaireUtilisateur'
import ModaleDetailUtilisateur from '@/components/users/ModaleDetailUtilisateur'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TableCell } from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { useLangue } from '@/hooks/useLangue'
import { usePaginationUrl } from '@/hooks/usePaginationUrl'
import { useToast } from '@/hooks/useToast'
import userService from '@/services/userService'
import { ROLES, obtenirLibelleRole } from '@/utils/constantes'
import { formaterDate } from '@/utils/formatDate'
import { calculerInitiales } from '@/utils/formatTexte'
import { peutGererUtilisateurs } from '@/utils/permissions'

const ELEMENTS_PAR_PAGE = 6

const VARIANTES_ROLE = {
  [ROLES.ADMINISTRATEUR]: 'destructive',
  [ROLES.ORGANISATEUR]: 'default',
  [ROLES.TECHNICIEN]: 'info',
  [ROLES.CLIENT]: 'secondary',
}

/**
 * Page d'administration des utilisateurs et des rôles (/utilisateurs).
 * Réservée exclusivement au rôle Administrateur (cahier des charges §2 et §3.1).
 */
function PageUtilisateurs() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const autoriseAdmin = peutGererUtilisateurs(utilisateur)

  const colonnes = useMemo(
    () => [
      { cle: 'utilisateur', libelle: t('utilisateurs.colUtilisateur') },
      { cle: 'role', libelle: t('utilisateurs.colRole') },
      { cle: 'service', libelle: t('utilisateurs.colService') },
      { cle: 'statut', libelle: t('utilisateurs.colStatut') },
      { cle: 'creation', libelle: t('utilisateurs.colCreation') },
      { cle: 'actions', libelle: t('utilisateurs.colActions'), className: 'text-end' },
    ],
    [t],
  )

  const [utilisateurs, setUtilisateurs] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [cleActualisation, setCleActualisation] = useState(0)

  const [recherche, setRecherche] = useState('')
  const rechercheDifferee = useDebounce(recherche, 200)
  const [filtreRole, setFiltreRole] = useState('TOUS')
  const [filtreStatut, setFiltreStatut] = useState('TOUS')
  const refListeUtilisateurs = useRef(null)

  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [utilisateurEnEdition, setUtilisateurEnEdition] = useState(null)
  const [utilisateurDetail, setUtilisateurDetail] = useState(null)
  const [utilisateurABasculer, setUtilisateurABasculer] = useState(null)
  const [basculeEnCours, setBasculeEnCours] = useState(false)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)

  useEffect(() => {
    if (!autoriseAdmin) return undefined
    let composantActif = true

    async function chargerUtilisateurs() {
      setChargement(true)
      setErreur('')
      try {
        const donnees = await userService.recupererUtilisateurs(utilisateur)
        if (composantActif) setUtilisateurs(donnees)
      } catch (err) {
        if (composantActif) setErreur(err.message || t('utilisateurs.erreurChargement'))
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerUtilisateurs()
    return () => {
      composantActif = false
    }
  }, [autoriseAdmin, utilisateur, cleActualisation, t])

  const compteurs = useMemo(() => {
    const parRole = {
      [ROLES.CLIENT]: 0,
      [ROLES.TECHNICIEN]: 0,
      [ROLES.ORGANISATEUR]: 0,
      [ROLES.ADMINISTRATEUR]: 0,
    }
    utilisateurs.forEach((u) => {
      if (parRole[u.role] !== undefined) parRole[u.role] += 1
    })
    return { total: utilisateurs.length, parRole }
  }, [utilisateurs])

  const utilisateursFiltres = useMemo(() => {
    const terme = rechercheDifferee.trim().toLowerCase()
    return utilisateurs.filter((u) => {
      if (filtreRole !== 'TOUS' && u.role !== filtreRole) return false
      if (filtreStatut === 'ACTIFS' && !u.actif) return false
      if (filtreStatut === 'SUSPENDUS' && u.actif) return false

      if (terme) {
        const texte = `${u.nom} ${u.email} ${u.departement ?? ''}`.toLowerCase()
        if (!texte.includes(terme)) return false
      }
      return true
    })
  }, [utilisateurs, rechercheDifferee, filtreRole, filtreStatut])

  const pagination = usePaginationUrl({
    totalElements: utilisateursFiltres.length,
    parPageDefaut: ELEMENTS_PAR_PAGE,
    refConteneur: refListeUtilisateurs,
  })
  const { reinitialiserPage } = pagination

  const utilisateursPage = utilisateursFiltres.slice(pagination.debutIndex, pagination.finIndex)

  const filtresActifs =
    recherche.trim() !== '' || filtreRole !== 'TOUS' || filtreStatut !== 'TOUS'

  const reinitialiserFiltres = useCallback(() => {
    setRecherche('')
    setFiltreRole('TOUS')
    setFiltreStatut('TOUS')
    reinitialiserPage()
  }, [reinitialiserPage])

  const ouvrirCreation = useCallback(() => {
    setUtilisateurEnEdition(null)
    setFormulaireOuvert(true)
  }, [])

  const ouvrirEdition = useCallback((utilisateur) => {
    setUtilisateurEnEdition(utilisateur)
    setFormulaireOuvert(true)
  }, [])

  async function enregistrerUtilisateur(valeurs) {
    if (!autoriseAdmin) return
    setEnregistrementEnCours(true)
    try {
      if (utilisateurEnEdition) {
        const modifie = await userService.modifierUtilisateur(
          utilisateurEnEdition.id,
          valeurs,
          utilisateur,
        )
        setUtilisateurs((actuels) =>
          actuels.map((item) => (item.id === modifie.id ? modifie : item)),
        )
        toast.succes(t('utilisateurs.toastMisAJour', { nom: modifie.nom }))
      } else {
        const cree = await userService.creerUtilisateur(valeurs, utilisateur)
        setUtilisateurs((actuels) => [cree, ...actuels])
        reinitialiserPage()
        toast.succes(t('utilisateurs.toastCree', { nom: cree.nom }))
      }
      setFormulaireOuvert(false)
      setUtilisateurEnEdition(null)
    } catch (err) {
      toast.erreur(err.message || t('utilisateurs.erreurEnregistrement'))
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  async function confirmerBasculeStatut() {
    if (!autoriseAdmin || !utilisateurABasculer) return
    setBasculeEnCours(true)
    try {
      const modifie = await userService.modifierUtilisateur(
        utilisateurABasculer.id,
        {
          ...utilisateurABasculer,
          actif: !utilisateurABasculer.actif,
        },
        utilisateur,
      )
      setUtilisateurs((actuels) =>
        actuels.map((item) => (item.id === modifie.id ? modifie : item)),
      )
      toast.succes(
        modifie.actif
          ? t('utilisateurs.toastReactive', { nom: modifie.nom })
          : t('utilisateurs.toastSuspendu', { nom: modifie.nom }),
      )
      setUtilisateurABasculer(null)
    } catch (err) {
      toast.erreur(err.message || t('utilisateurs.erreurBascule'))
    } finally {
      setBasculeEnCours(false)
    }
  }

  if (!autoriseAdmin) {
    return <Navigate to="/acces-refuse" replace state={{ cheminRefuse: '/utilisateurs' }} />
  }

  return (
    <div className="space-y-6">
      <EnTetePage titre={t('utilisateurs.titre')} description={t('utilisateurs.description')}>
        <Button type="button" onClick={ouvrirCreation}>
          <UserPlus className="size-4" aria-hidden="true" />
          {t('utilisateurs.nouvelUtilisateur')}
        </Button>
      </EnTetePage>

      {/* Compteurs synthétiques par rôle */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <CarteStatistique
          titre={t('utilisateurs.kpiTotal')}
          valeur={compteurs.total}
          icone={Users}
          variante="primaire"
          delai="0ms"
        />
        <CarteStatistique
          titre={t('utilisateurs.kpiTechniciens')}
          valeur={compteurs.parRole[ROLES.TECHNICIEN]}
          icone={Wrench}
          variante="info"
          delai="55ms"
        />
        <CarteStatistique
          titre={t('utilisateurs.kpiOrganisateurs')}
          valeur={compteurs.parRole[ROLES.ORGANISATEUR]}
          icone={CalendarRange}
          variante="succes"
          delai="110ms"
        />
        <CarteStatistique
          titre={t('utilisateurs.kpiClients')}
          valeur={compteurs.parRole[ROLES.CLIENT]}
          icone={User}
          variante="neutre"
          detail={t('utilisateurs.detailAdmins', {
            count: compteurs.parRole[ROLES.ADMINISTRATEUR],
          })}
          delai="165ms"
        />
      </div>

      {/* Barre de recherche et filtres : 2 colonnes sur mobile, 1 ligne sur desktop */}
      <div className="surface-carte flex flex-col gap-2 rounded-2xl p-3 md:flex-row md:flex-nowrap md:items-center">
        <div className="relative min-w-0 flex-1 md:min-w-[200px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="filtre-users-recherche"
            type="search"
            aria-label={t('utilisateurs.rechercheLabel')}
            placeholder={t('utilisateurs.recherchePlaceholder')}
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value)
              reinitialiserPage()
            }}
            className="h-10 bg-muted/35 ps-8.5 text-xs focus-visible:bg-card sm:h-9 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Select
            value={filtreRole}
            onValueChange={(val) => {
              setFiltreRole(val)
              reinitialiserPage()
            }}
          >
            <SelectTrigger
              id="filtre-users-role"
              aria-label={t('utilisateurs.filtreRoleLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[165px]"
            >
              <SelectValue placeholder={t('utilisateurs.tousRoles')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUS">{t('utilisateurs.tousRoles')}</SelectItem>
              {Object.values(ROLES).map((codeRole) => (
                <SelectItem key={codeRole} value={codeRole}>
                  {obtenirLibelleRole(codeRole, langue)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filtreStatut}
            onValueChange={(val) => {
              setFiltreStatut(val)
              reinitialiserPage()
            }}
          >
            <SelectTrigger
              id="filtre-users-statut"
              aria-label={t('utilisateurs.filtreStatutLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[135px]"
            >
              <SelectValue placeholder={t('utilisateurs.tousStatuts')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUS">{t('utilisateurs.tousStatuts')}</SelectItem>
              <SelectItem value="ACTIFS">{t('utilisateurs.actifs')}</SelectItem>
              <SelectItem value="SUSPENDUS">{t('utilisateurs.suspendus')}</SelectItem>
            </SelectContent>
          </Select>

          {filtresActifs && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="col-span-2 justify-self-end sm:col-span-1"
              title={t('commun.reinitialiserFiltres')}
              aria-label={t('commun.reinitialiserFiltres')}
              onClick={reinitialiserFiltres}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {erreur && (
        <Carte>
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {erreur}
            </span>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setCleActualisation((n) => n + 1)}
            >
              {t('commun.reessayer')}
            </Button>
          </div>
        </Carte>
      )}

      {/* Liste paginée */}
      <div ref={refListeUtilisateurs} className="scroll-mt-24">
        {chargement ? (
          <SqueletteListe variante="tableau" nombre={Math.min(pagination.parPage, 6)} />
        ) : (
          <Carte>
            {utilisateursFiltres.length === 0 ? (
              <EtatVide
                icone={Users}
                titre={t('utilisateurs.videTitre')}
                message={t('utilisateurs.videMsg')}
                action={
                  filtresActifs ? (
                    <Button type="button" variant="outline" onClick={reinitialiserFiltres}>
                      {t('commun.reinitialiserFiltres')}
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                {/* Cartes tactiles mobile (< md) */}
                <div className="space-y-2.5 md:hidden">
                  {utilisateursPage.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-xl border border-border/80 bg-muted/20 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar className="size-9 shrink-0">
                            <AvatarFallback className="text-xs font-semibold">
                              {calculerInitiales(u.nom)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-foreground">
                              {u.nom}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                          </div>
                        </div>
                        <Badge variant={u.actif ? 'success' : 'warning'} dot className="shrink-0">
                          {u.actif ? t('utilisateurs.badgeActif') : t('utilisateurs.badgeSuspendu')}
                        </Badge>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        {/* Pas de dot sur le badge de rôle (règle visuelle explicite) */}
                        <Badge variant={VARIANTES_ROLE[u.role] ?? 'secondary'}>
                          {obtenirLibelleRole(u.role, langue)}
                        </Badge>
                        <span className="text-muted-foreground">{u.departement || '—'}</span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {formaterDate(u.dateCreation, langue)}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 text-xs"
                            onClick={() => setUtilisateurDetail(u)}
                          >
                            {t('commun.details')}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="size-8"
                            title={t('commun.modifier')}
                            aria-label={`${t('commun.modifier')} ${u.nom}`}
                            onClick={() => ouvrirEdition(u)}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className={
                              u.actif
                                ? 'size-8 text-destructive hover:bg-destructive/10 hover:text-destructive'
                                : 'size-8 text-primary hover:bg-primary/10 hover:text-primary'
                            }
                            title={
                              u.actif
                                ? t('utilisateurs.suspendreCompte')
                                : t('utilisateurs.reactiverCompte')
                            }
                            aria-label={
                              u.actif
                                ? `${t('utilisateurs.boutonSuspendre')} ${u.nom}`
                                : `${t('utilisateurs.boutonReactiver')} ${u.nom}`
                            }
                            onClick={() => setUtilisateurABasculer(u)}
                          >
                            {u.actif ? (
                              <UserX className="size-3.5" aria-hidden="true" />
                            ) : (
                              <UserCheck className="size-3.5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tableau desktop / tablette (>= md) */}
                <div className="hidden md:block">
                  <TableauAnime
                    colonnes={colonnes}
                    lignes={utilisateursPage}
                    cleLigne={(u) => u.id}
                    clePage={pagination.pageValide}
                    direction={pagination.directionPage}
                    rendreLigne={(u) => (
                      <>
                        <TableCell className="min-w-[220px]">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-8 shrink-0">
                              <AvatarFallback className="text-xs font-semibold">
                                {calculerInitiales(u.nom)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="truncate font-medium text-foreground">{u.nom}</div>
                              <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={VARIANTES_ROLE[u.role] ?? 'secondary'}>
                            {obtenirLibelleRole(u.role, langue)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {u.departement || '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={u.actif ? 'success' : 'warning'} dot>
                            {u.actif
                              ? t('utilisateurs.badgeActif')
                              : t('utilisateurs.badgeSuspendu')}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                          {formaterDate(u.dateCreation, langue)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-end">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setUtilisateurDetail(u)}
                            >
                              {t('commun.details')}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              title={t('commun.modifier')}
                              aria-label={`${t('commun.modifier')} ${u.nom}`}
                              onClick={() => ouvrirEdition(u)}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              title={
                                u.actif
                                  ? t('utilisateurs.suspendreCompte')
                                  : t('utilisateurs.reactiverCompte')
                              }
                              aria-label={
                                u.actif
                                  ? `${t('utilisateurs.boutonSuspendre')} ${u.nom}`
                                  : `${t('utilisateurs.boutonReactiver')} ${u.nom}`
                              }
                              className={
                                u.actif
                                  ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                                  : 'text-primary hover:bg-primary/10 hover:text-primary'
                              }
                              onClick={() => setUtilisateurABasculer(u)}
                            >
                              {u.actif ? (
                                <UserX className="size-3.5" aria-hidden="true" />
                              ) : (
                                <UserCheck className="size-3.5" aria-hidden="true" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </>
                    )}
                  />
                </div>

                <Pagination
                  pageCourante={pagination.pageValide}
                  nombreTotalPages={pagination.nombreTotalPages}
                  totalElements={utilisateursFiltres.length}
                  parPage={pagination.parPage}
                  taillesPage={pagination.taillesDisponibles}
                  onChangerPage={pagination.changerPage}
                  onChangerParPage={pagination.changerParPage}
                />
              </>
            )}
          </Carte>
        )}
      </div>

      {formulaireOuvert && (
        <FormulaireUtilisateur
          key={utilisateurEnEdition?.id ?? 'nouveau'}
          ouverte={formulaireOuvert}
          utilisateurInitial={utilisateurEnEdition}
          enCours={enregistrementEnCours}
          onFermer={() => {
            if (!enregistrementEnCours) {
              setFormulaireOuvert(false)
              setUtilisateurEnEdition(null)
            }
          }}
          onValider={enregistrerUtilisateur}
        />
      )}

      <ModaleDetailUtilisateur
        utilisateur={utilisateurDetail}
        onFermer={() => setUtilisateurDetail(null)}
        onModifier={ouvrirEdition}
      />

      <ModaleConfirmation
        ouverte={Boolean(utilisateurABasculer)}
        titre={
          utilisateurABasculer?.actif
            ? t('utilisateurs.confirmSuspendreTitre')
            : t('utilisateurs.confirmReactiverTitre')
        }
        message={
          utilisateurABasculer?.actif
            ? t('utilisateurs.confirmSuspendreMsg', { nom: utilisateurABasculer.nom })
            : t('utilisateurs.confirmReactiverMsg', { nom: utilisateurABasculer?.nom ?? '' })
        }
        libelleConfirmer={
          utilisateurABasculer?.actif
            ? t('utilisateurs.boutonSuspendre')
            : t('utilisateurs.boutonReactiver')
        }
        variante={utilisateurABasculer?.actif ? 'danger' : 'primary'}
        chargement={basculeEnCours}
        onConfirmer={confirmerBasculeStatut}
        onAnnuler={() => {
          if (!basculeEnCours) setUtilisateurABasculer(null)
        }}
      />
    </div>
  )
}

export default PageUtilisateurs
