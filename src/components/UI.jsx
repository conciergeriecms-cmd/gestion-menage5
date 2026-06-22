export function Bouton({ children, variant = "primaire", className = "", as: As = "button", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-md font-body font-semibold text-[15px] px-5 py-3 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed";

  const variants = {
    primaire: "bg-sage text-cream hover:bg-sage-dark shadow-soft",
    secondaire: "bg-transparent text-sage border-2 border-sage hover:bg-sage-light",
    discret: "bg-transparent text-ink/70 hover:bg-sand",
    danger: "bg-terracotta text-cream hover:bg-terracotta-dark shadow-soft",
  };

  // Si className surcharge bg- et/ou text-, on retire les classes équivalentes du variant
  // pour éviter que l'ordre d'apparition dans le CSS généré ne les fasse gagner.
  let classesVariant = variants[variant];
  if (/\bbg-/.test(className)) classesVariant = classesVariant.replace(/bg-\S+/g, "");
  if (/\btext-/.test(className)) classesVariant = classesVariant.replace(/text-\S+/g, "");

  return (
    <As className={`${base} ${classesVariant} ${className}`} {...props}>
      {children}
    </As>
  );
}

export function Carte({ children, className = "" }) {
  const aFondCustom = /bg-(?!white)/.test(className);
  return (
    <div
      className={`${aFondCustom ? "" : "bg-white"} rounded-lg shadow-card border border-line p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({ children, ton = "neutre" }) {
  const tons = {
    neutre: "bg-sand text-ink/70",
    succes: "bg-sage-light text-sage-dark",
    alerte: "bg-terracotta-light text-terracotta-dark",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-sm text-xs font-semibold uppercase tracking-wide ${tons[ton]}`}>
      {children}
    </span>
  );
}

/* Le "tampon" : signature visuelle de l'app — un cercle tamponné façon
   encre, légèrement irrégulier, qui apparaît quand une tâche est validée.
   Référence au geste réel du carnet de ménage papier qu'on tamponne. */
export function TamponValide({ visible }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={`w-9 h-9 shrink-0 transition-all duration-300 ${
        visible ? "opacity-100 scale-100 rotate-[-8deg]" : "opacity-0 scale-50"
      }`}
      aria-hidden="true"
    >
      <circle cx="30" cy="30" r="26" fill="none" stroke="#5B7B6E" strokeWidth="3" strokeDasharray="2.5 3" />
      <path
        d="M18 31 L26 39 L42 21"
        fill="none"
        stroke="#5B7B6E"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Chargement({ texte = "Chargement..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink/50">
      <div className="w-6 h-6 border-2 border-sage border-t-transparent rounded-full animate-spin" />
      <p className="font-body text-sm">{texte}</p>
    </div>
  );
}
