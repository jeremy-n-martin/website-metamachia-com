// Tout ce que le code écrit à l'écran, en français et en anglais. Le texte de la page est
// dans index.html, et sa traduction dans scripts/english-text.mjs.
const fr = {
    locale: "fr-FR",
    percent: (v) => `${v}\u00a0%`,
    colon: "\u00a0:",
    // Figure 1
    generation: (now, end) => `Génération ${now} sur ${end}`,
    done: (end) => `Protocole terminé, ${end} générations`,
    small: "Carte graphique indisponible : 64 × 64 cellules, hors protocole",
    pause: "Pause",
    resume: "Reprendre",
    first: "Victoires contre la génération 0",
    founders: "Lignées fondatrices, nombre efficace",
    conquests: "Cellules conquises par génération",
    yours: "votre population",
    generations: "générations",
    // Figure 2
    payoff: "Score de A selon l’angle de B par rapport à A",
    angle: "angle de B moins angle de A",
    gain: "score de A",
    // Figure 3
    fights: "génération évaluée",
    faced: "génération adverse",
    cell: (a, b, v) => `La génération ${a} gagne ${v} de ses duels contre la génération ${b}`,
    waiting: "après la génération 5\u00a0520",
    none: "non mesurable",
    // Figures de l'étude
    names: {
        site: "Référence",
        empty: "Place vide",
        random: "Réseaux aléatoires",
        past: "Archives",
        far: "Vivants lointains",
    },
    wins: "Duels gagnés",
    age: "ancienneté de l’adversaire, en générations",
    even: "égalité, 50\u00a0%",
    older: (g) => `Adversaire plus ancien de ${g} générations`,
    interval: (level, a, b) => `IC ${level}\u00a0%\u00a0: ${a} à ${b}`,
    condition: "Condition",
    average: "Moyenne",
    largest: "Maximum",
    onAverage: (v) => `moyenne ${v}`,
    reach: "portée r",
    rate: "taux de mutation μ",
    law: (r, m, v) => `r = ${r}, μ = ${m}\u00a0: score de l’attaquant ${v}`,
    measures: {
        pire_epoque: "Oubli : victoires contre la pire époque",
        inconnues: "Victoires contre des populations inconnues",
        exploitabilite: "Score d’un attaquant optimisé",
    },
    point: (v) => `${v} pt`,
    against: {
        site: "Archives − Référence",
        far: "Archives − Vivants lointains",
    },
    verdicts: {
        oui: "effet établi",
        "réel mais petit": "établi, sous le seuil d’intérêt",
        non: "pas d’avantage au seuil fixé",
        contraire: "écart défavorable aux archives",
    },
    table: ["Comparaison", "Mesure", "Écart", "IC 99\u00a0%", "Décision"],
};
const en = {
    locale: "en-GB",
    percent: (v) => `${v}%`,
    colon: ":",
    generation: (now, end) => `Generation ${now} of ${end}`,
    done: (end) => `Protocol complete, ${end} generations`,
    small: "No graphics card available: 64 × 64 cells, outside the protocol",
    pause: "Pause",
    resume: "Resume",
    first: "Wins against generation 0",
    founders: "Founding lineages, effective number",
    conquests: "Cells conquered per generation",
    yours: "your population",
    generations: "generations",
    payoff: "Score of A by the angle of B relative to A",
    angle: "angle of B minus angle of A",
    gain: "score of A",
    fights: "generation tested",
    faced: "opposing generation",
    cell: (a, b, v) => `Generation ${a} wins ${v} of its duels against generation ${b}`,
    waiting: "after generation 5,520",
    none: "not measurable",
    names: {
        site: "Baseline",
        empty: "Empty slot",
        random: "Random networks",
        past: "Archive",
        far: "Distant living",
    },
    wins: "Duels won",
    age: "age of the opponent, in generations",
    even: "even, 50%",
    older: (g) => `Opponent ${g} generations older`,
    interval: (level, a, b) => `${level}% CI: ${a} to ${b}`,
    condition: "Condition",
    average: "Mean",
    largest: "Maximum",
    onAverage: (v) => `mean ${v}`,
    reach: "range r",
    rate: "mutation rate μ",
    law: (r, m, v) => `r = ${r}, μ = ${m}: attacker score ${v}`,
    measures: {
        pire_epoque: "Forgetting: wins against the worst era",
        inconnues: "Wins against unknown populations",
        exploitabilite: "Score of an optimised attacker",
    },
    point: (v) => `${v} pt`,
    against: { site: "Archive − Baseline", far: "Archive − Distant living" },
    verdicts: {
        oui: "effect established",
        "réel mais petit": "established, below the threshold of interest",
        non: "no advantage at the set threshold",
        contraire: "difference unfavourable to the archive",
    },
    table: ["Comparison", "Measure", "Difference", "99% CI", "Decision"],
};
export const t = typeof document !== "undefined" && document.documentElement.lang === "en"
    ? en
    : fr;
export const num = (n, digits = 0) => n.toLocaleString(t.locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
});
/** Un pourcentage déjà compté sur 100. */
export const points = (v, digits = 1) => t.percent(num(v, digits));
/** Un écart, avec son signe. */
export const signed = (v, digits) => (v < 0 ? "−" : "+") + num(Math.abs(v), digits);
const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** 0,00007 s'écrit 7,0 × 10⁻⁵. */
export function power(v) {
    const e = Math.floor(Math.log10(v) + 1e-9);
    return `${num(v / 10 ** e, 1)}\u00a0×\u00a010⁻${[...String(-e)].map((d) => SUPER[Number(d)]).join("")}`;
}
