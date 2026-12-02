import { createPortal } from 'react-dom'
import { NavLink, useNavigate } from 'react-router-dom'

// --- Icônes (traits simples) ---
const Svg = ({ children, taille = 24, epaisseur = 2, ...p }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={epaisseur}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
)
export const IcoAccueil = (p) => <Svg {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Svg>
export const IcoHaltere = (p) => <Svg {...p}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></Svg>
export const IcoCourbe = (p) => <Svg {...p}><path d="M3 20h18M6 16l4-5 4 3 5-7" /></Svg>
export const IcoPomme = (p) => <Svg {...p}><path d="M12 7.5c-1.8-1.6-6-1.4-6 3.2C6 15 8.8 20 12 20s6-5 6-9.3c0-4.6-4.2-4.8-6-3.2z" /><path d="M12 7.5c0-2 .8-3.3 2.5-4" /></Svg>
export const IcoCalendrier = (p) => <Svg {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Svg>
export const IcoReglages = (p) => <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Svg>
export const IcoPlay = (p) => <Svg epaisseur={2.2} {...p}><path d="M7 4l13 8-13 8z" /></Svg>
export const IcoRafraichir = (p) => <Svg {...p}><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4.5V9h-4.5" /></Svg>
export const IcoMenu = (p) => <Svg {...p}><rect x="4" y="4" width="16" height="17" rx="2" /><path d="M8 2.5v3M16 2.5v3M8 11h8M8 15h5" /></Svg>
export const IcoPause = (p) => <Svg epaisseur={2.6} {...p}><path d="M9 5.5v13M15 5.5v13" /></Svg>
export const IcoCheck = (p) => <Svg epaisseur={2.5} {...p}><path d="M5 12l5 5L20 7" /></Svg>
export const IcoGauche = (p) => <Svg epaisseur={2.2} {...p}><path d="M15 6l-6 6 6 6" /></Svg>
export const IcoDroite = (p) => <Svg epaisseur={2.2} {...p}><path d="M9 6l6 6-6 6" /></Svg>
export const IcoPlus = (p) => <Svg epaisseur={2.4} {...p}><path d="M12 5v14M5 12h14" /></Svg>
export const IcoHaut = (p) => <Svg epaisseur={2.2} {...p}><path d="M6 15l6-6 6 6" /></Svg>
export const IcoBas = (p) => <Svg epaisseur={2.2} {...p}><path d="M6 9l6 6 6-6" /></Svg>
export const IcoCorbeille = (p) => <Svg {...p}><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" /></Svg>
export const IcoListe = (p) => <Svg {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></Svg>
export const IcoEtoile = ({ plein, ...p }) => <Svg {...p} fill={plein ? 'currentColor' : 'none'}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></Svg>
export const IcoPanier = (p) => <Svg {...p}><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6.2" /><circle cx="9.5" cy="19" r="1.3" /><circle cx="17" cy="19" r="1.3" /></Svg>
export const IcoPartage = (p) => <Svg {...p}><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></Svg>
export const IcoLoupe = (p) => <Svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></Svg>
export const IcoCroix = (p) => <Svg epaisseur={2.2} {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>
export const IcoHorloge = (p) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>
export const IcoVideo = (p) => <Svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="M10.5 9.5v5l4.2-2.5z" fill="currentColor" /></Svg>
export const IcoInfo = (p) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></Svg>
export const IcoCible = (p) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></Svg>
export const IcoCali = (p) => <Svg {...p}><path d="M3 4h18M8 4l2.2 5.5h3.6L16 4" /><circle cx="12" cy="12" r="1.7" /><path d="M12 14v3.5M12 17.5L9.5 21M12 17.5l2.5 3.5" /></Svg>
export const IcoNuage = (p) => <Svg {...p}><path d="M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z" /></Svg>

// --- Barre d'onglets du bas ---
const ONGLETS = [
  { to: '/', label: 'Accueil', Ico: IcoAccueil, fin: true },
  { to: '/programmes', label: 'Programmes', Ico: IcoHaltere },
  { to: '/progres', label: 'Progrès', Ico: IcoCourbe },
  { to: '/nutrition', label: 'Nutrition', Ico: IcoPomme },
  { to: '/calendrier', label: 'Calendrier', Ico: IcoCalendrier },
  { to: '/calisthenics', label: 'Cali', Ico: IcoCali },
]

export function BarreOnglets() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-20 flex border-t border-carte2 bg-[#141518]/95 backdrop-blur px-2 pt-1.5 pb-safe">
      {ONGLETS.map(({ to, label, Ico, fin }) => (
        <NavLink key={to} to={to} end={fin}
          className={({ isActive }) => `flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium ${isActive ? 'text-accent' : 'text-doux'}`}>
          {({ isActive }) => (
            <>
              <span className={`h-8 w-12 rounded-full flex items-center justify-center transition-colors duration-200 ${isActive ? 'bg-accent/15' : ''}`}><Ico /></span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

// Page avec onglets : contenu + marge pour la barre.
export function Page({ children, titre, droite, onglets = true }) {
  return (
    <div className={`min-h-dvh pt-safe px-5 ${onglets ? 'pb-32' : 'pb-10'}`}>
      {/* Entrée en fondu ; la barre d'onglets reste hors de l'animation pour ne pas bouger. */}
      <div className="anim-apparition">
        {(titre || droite) && (
          <header className="flex items-center justify-between gap-3 pt-3 pb-4">
            {titre && <h1 className="font-titre text-3xl font-bold">{titre}</h1>}
            {droite}
          </header>
        )}
        {children}
      </div>
      {onglets && <BarreOnglets />}
    </div>
  )
}

export function Retour({ vers, libelle = 'Retour' }) {
  const nav = useNavigate()
  return (
    <button type="button" onClick={() => (vers ? nav(vers) : nav(-1))} className="flex items-center gap-1 text-doux py-2 -ml-1 text-[15px]">
      <IcoGauche taille={20} />{libelle}
    </button>
  )
}

export function BoutonPrincipal({ children, className = '', ...p }) {
  return (
    <button type="button" className={`w-full h-16 rounded-2xl bg-accent text-[#141414] text-lg font-semibold flex items-center justify-center gap-2.5 disabled:opacity-40 ${className}`} {...p}>
      {children}
    </button>
  )
}

export function BoutonSecondaire({ children, className = '', ...p }) {
  return (
    <button type="button" className={`h-11 px-4 rounded-xl border border-bord text-clair text-sm font-semibold disabled:opacity-40 ${className}`} {...p}>
      {children}
    </button>
  )
}

export const Carte = ({ children, className = '', ...p }) => (
  <div className={`bg-carte rounded-2xl p-4 ${className}`} {...p}>{children}</div>
)

// Compteur avec gros boutons − / + et saisie directe au clavier.
export function Compteur({ libelle, valeur, onChange, pas = 1, min = 0, max = 100000, decimal = false }) {
  // Entier si la valeur n'est pas décimale (reps, secondes) : la base refuse "8,5 reps".
  const changer = (v) => onChange(Math.min(max, Math.max(min, decimal ? Math.round(v * 100) / 100 : Math.round(v))))
  return (
    <div className="bg-carte rounded-2xl p-3.5 flex flex-col items-center gap-2.5">
      <span className="text-[13px] text-doux">{libelle}</span>
      <input
        aria-label={libelle}
        className="w-full bg-transparent text-center font-titre text-4xl font-bold outline-none"
        type="number" inputMode={decimal ? 'decimal' : 'numeric'} step="any"
        value={Number.isFinite(valeur) ? valeur : ''}
        onFocus={(e) => e.target.select()}
        onChange={(e) => { const v = parseFloat(e.target.value.replace(',', '.')); changer(Number.isFinite(v) ? v : 0) }}
      />
      <div className="flex gap-2.5">
        <button type="button" aria-label={`Moins ${pas}`} onClick={() => changer(valeur - pas)} className="w-14 h-12 rounded-xl bg-carte2 text-2xl">−</button>
        <button type="button" aria-label={`Plus ${pas}`} onClick={() => changer(valeur + pas)} className="w-14 h-12 rounded-xl bg-carte2 text-2xl">+</button>
      </div>
    </div>
  )
}

// Feuille modale qui monte du bas.
// Rendue directement dans <body> : une page animée (ou tout parent avec un
// transform) ne peut plus enfermer la feuille ni la passer sous la barre d'onglets.
export function Feuille({ ouverte, onFermer, titre, children }) {
  if (!ouverte) return null
  return createPortal(
    <div className="anim-fondu fixed inset-0 z-40 flex items-end bg-black/60 backdrop-blur-[2px]" onClick={onFermer}>
      <div className="anim-feuille w-full max-h-[85dvh] overflow-y-auto bg-[#16181B] rounded-t-3xl p-5 pb-safe" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-bord" />
        {titre && <h2 className="font-titre text-xl font-bold mb-4">{titre}</h2>}
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Puce({ actif, children, ...p }) {
  return (
    <button type="button" className={`shrink-0 h-10 px-3.5 rounded-full text-sm font-semibold whitespace-nowrap ${actif ? 'bg-accent text-[#141414]' : 'border border-bord text-clair'}`} {...p}>
      {children}
    </button>
  )
}

// Onglets en pilule (segmented control).
export function Segments({ options, valeur, onChange, className = '' }) {
  return (
    <div role="tablist" className={`flex gap-1 p-1 rounded-2xl bg-carte ${className}`}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === valeur} onClick={() => onChange(o.id)}
          className={`flex-1 h-10 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${o.id === valeur ? 'bg-carte2 text-texte shadow' : 'text-doux'}`}>
          {o.label}
          {o.badge ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-accent text-[#141414] text-[11px] leading-5">{o.badge}</span> : null}
        </button>
      ))}
    </div>
  )
}

// Champ de recherche avec loupe et bouton pour effacer.
export function Recherche({ valeur, onChange, placeholder, onEntree, ...p }) {
  return (
    <div className="flex items-center gap-2 h-12 px-3.5 rounded-2xl bg-carte border border-transparent focus-within:border-bord">
      <IcoLoupe taille={18} className="text-doux shrink-0" />
      <input type="search" enterKeyHint={onEntree ? 'done' : 'search'} value={valeur} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && onEntree) { e.preventDefault(); onEntree() } }}
        className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:text-doux" {...p} />
      {valeur && (
        <button type="button" aria-label="Effacer" onClick={() => onChange('')} className="w-7 h-7 rounded-full bg-carte2 flex items-center justify-center text-doux">
          <IcoCroix taille={14} />
        </button>
      )}
    </div>
  )
}

// Petit message temporaire au-dessus de la barre d'onglets.
export function Toast({ message }) {
  if (!message) return null
  return createPortal(
    <div role="status" key={message} className="anim-apparition fixed left-4 right-4 bottom-28 z-30 rounded-2xl bg-[#2C3036] border border-bord px-4 py-3 text-sm shadow-xl">
      {message}
    </div>,
    document.body,
  )
}

// « Objectif : … » sous un titre de planning ou de séance.
export function Objectif({ texte, className = '' }) {
  if (!texte) return null
  return (
    <span className={`flex items-start gap-1.5 text-[13px] leading-snug ${className}`}>
      <IcoCible taille={15} className="text-accent shrink-0 mt-[1px]" />
      <span className="text-clair"><span className="font-semibold text-texte">Objectif : </span>{texte}</span>
    </span>
  )
}
