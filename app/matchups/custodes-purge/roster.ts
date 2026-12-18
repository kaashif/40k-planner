import base from "../custodes/profiles.json";
export const wiki = "https://wahapedia.ru/wh40k11ed/";
export const golden = wiki + "factions/adeptus-custodes/";
export const warp = wiki + "factions/chaos-daemons/";
export const mission = wiki + "the-rules/warhammer-event-companion/";
export const core = wiki + "the-rules/core-rules/";
export const gdm =
  "https://gdmissions.app/11th/layouts/take-and-hold/purge-the-foe";
export const gw =
  "https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf#page=12";
type Unit = (typeof base)[number];
const by = (id: string) => base.find((p) => p.id === id)!;
const extra = (
  name: string,
  slug: string,
  mm: number,
  stats: string,
  weapons: string[],
  side = "custodes",
): Unit => ({
  name,
  id: slug,
  source: (side === "custodes" ? golden : warp) + slug,
  base: mm + "mm",
  stats: stats.split(" "),
  selection: "",
  side,
  weapons: weapons.map((w) => [...w.split("|"), true]),
});
const iliastus = {
  ...by("caladius-annihilator-grav-tank"),
  name: "Caladius Grav-Tank",
  source: golden + "Caladius-Grav-Tank",
  weapons: [
    [
      "Iliastus Accelerator Cannon",
      "Rapid Fire 4 · Sustained 1 vs non-Monster / non-Vehicle",
      '48"',
      "4",
      "2+",
      "10",
      "-1",
      "3",
      true,
    ],
    ...by("caladius-annihilator-grav-tank").weapons.slice(1),
  ],
};
const spear = extra(
  "Contemptor-Achillus",
  "Contemptor-Achillus-Dreadnought",
  60,
  '9" 10 2+ 12 5+ 3 5+',
  [
    'Dreadspear||18"|2|2+|10|-3|D3+2',
    "Dreadspear|Lance|Melee|5|2+|12|-3|D3+3",
    'Lastrum storm bolter ×2|Rapid Fire 3|24"|3|2+|5|-1|1',
    'Adrathic combi-destructor ×2||12"|2|2+|5|-2|3',
    'Twin Infernus incinerator ×2|Blast 2 · Torrent · Twin-linked|12"|3|–|6|-1|1',
  ],
);
const piper = extra(
  "Sloppity Bilepiper",
  "Sloppity-Bilepiper",
  32,
  '5" 5 7+ 5 7+ 1 5+',
  ["Marotter|Lethal Hits|Melee|4|3+|5|0|1"],
  "daemons",
);
const mites = extra(
  "Nurglings",
  "Nurglings",
  40,
  '5" 3 7+ 4 8+ 0 5+',
  ["Diseased claws and teeth|Lethal Hits|Melee|4|5+|2|0|1"],
  "daemons",
);
export function roster(ann: boolean) {
  const rows: [Unit, string, number, string, string][] = [
    [
      by("trajann-valoris"),
      "T",
      280,
      "Warlord · attachment unconfirmed",
      "Deep Strike. 5+++ against all damage. Generates 1 CP per round while alive. Within 6″, Custodes excluding Monsters and Vehicles reroll hit and wound rolls of 1. At the start of any phase, once per game, choose +3 axe attacks or a 3++ for Trajann for that phase.",
    ],
    [
      by("allarus-custodians"),
      "A",
      750,
      "2 + 3 + 3 · 180 / 270 / 300",
      "Deep Strike. Choose axes or spears per squad. A vexilla adds 1 OC and lets the unit ignore Leadership modifiers. In melee, add 1 to wound against tougher targets, including your big monsters. Third squad includes the repeat surcharge.",
    ],
    [
      spear,
      "X",
      230,
      "Dreadspear + one matching pair",
      "Lance gives +1 to wound on the charge. Attacks with Strength above its Toughness take −1 to wound. Choose bolters, destructors or incinerators. OC 5 at full wounds with Moritoi. Damaged at 4W. Deadly Demise D3.",
    ],
    [
      by("telemon-heavy-dreadnought"),
      "Y",
      330,
      "290 + 40 Augury Uplink",
      "5+++ against all damage. Incoming ranged damage −1. OC 6 at full wounds with Moritoi. Always has the Spiculus. Dual fists take two projectors. A single fist takes one projector and one arm gun. Damaged at 5W. Deadly Demise D3.",
    ],
    [
      ann ? by("caladius-annihilator-grav-tank") : iliastus,
      "C",
      ann ? 250 : 230,
      "Deep Strike · Fly · Frame",
      (ann
        ? "Against Monsters and Vehicles, reroll one hit, wound and damage roll when shooting."
        : "Improve AP by 1 against units other than Monsters and Vehicles. The Iliastus gets Sustained Hits 1 against those same targets.") +
        " Choose Lastrum or projectors. Measure from the hull if closer. Damaged at 5W. Deadly Demise D3.",
    ],
    [
      by("witchseeker-squad"),
      "W",
      60,
      "5 models · Scouts 7″",
      "After shooting in their Shooting phase, one unit they hit tests Battle-shock, at −1 if a Psyker. Sisters have 3+++ against Psychic attacks and grant Custodes within 6″ a 5+++ against Psychic attacks.",
    ],
    [
      by("prosecutor-squad"),
      "Q",
      100,
      "2 × 5 models · 50 each",
      "10 OC per intact squad on a footprint. In their Shooting phase mark one visible enemy within 18″ as detected (+3″ detection range). Same Psychic protection as the Witchseekers.",
    ],
    [
      by("be-lakor"),
      "B",
      390,
      "Warlord · Stealth · Fly",
      "Start of each round, gain 1 CP while alive and select ONE mode. Within 6″, Wreathed limits shooting to 18″, or Shadow Lord rerolls hit rolls of 1. Alternatively Pall forces depleted enemies within 9″ to test in their Command phase and heals D3 per nearby enemy failure. Always projects Shadow 6″.",
    ],
    [
      by("great-unclean-one"),
      "G",
      285,
      "Deep Strike reserve · Endless Gift",
      "5+++ replaces native 6+++. Nurgle units within 6″ gain Shadow and +1 T, including this model (T13). End of your Movement phase, pick an enemy within 12″ for −1 T until your next Movement phase begins.",
    ],
    [
      by("lord-of-change"),
      "L",
      335,
      "Everstave · Rod of sorcery · Fly",
      "Tzeentch Daemons within 6″ have Shadow and +1 ranged Strength. Including Everstave and its own auras the rod is S11 and Bolt S12, both 24″. In your Shooting phase choose Sustained Hits D3, Lethal Hits or Ignores Cover on Bolt alone. Psychic weapons can ignore hit and skill modifiers.",
    ],
    [
      by("skarbrand"),
      "K",
      330,
      "Deep Strike reserve · No Fly",
      "Can Advance and charge. Khorne Daemons within 6″ gain Shadow and +1 melee attack. Including himself, strike 9 or sweep 17. At 1–7 wounds add two more attacks for 11 or 19.",
    ],
    [
      by("skullmaster"),
      "J",
      85,
      "Leads Bloodcrushers · reserve",
      "When the unit finishes a charge, every engaged enemy tests Battle-shock. While leading, all horns gain Devastating Wounds on a charge through turn end. He keeps his leading benefit after losing his bodyguard.",
    ],
    [
      by("bloodcrushers"),
      "J",
      210,
      "6 models · icon and instrument · reserve",
      "After charging, pick one engaged enemy. Roll per model including Skullmaster. Each 4+ causes D3 mortal wounds. Use horns alongside blades. Lance gives +1 to wound on the charge. Ld 6+ and +1 charge with the respective bearers.",
    ],
    [
      piper,
      "P",
      55,
      "Leads Plaguebearers",
      "While leading, Move 6″ for the unit and optional Advance rerolls. Keeps those benefits if his bodyguard dies. Start of either Fight phase, every enemy within 6″ of him except Monsters and Vehicles tests Battle-shock.",
    ],
    [
      by("plaguebearers"),
      "P",
      105,
      "10 models · icon and instrument",
      "At the end of your Command phase keep a controlled objective in range until enemy OC beats yours at phase end. Icon gives Ld 6+ and instrument +1 charge to the led unit while each bearer lives.",
    ],
    [
      mites,
      "N",
      40,
      "3 bases · Infiltrators",
      "OC 0. When a non-Titanic enemy engaged with these bases is picked to fight it suffers −1 to all melee hit rolls until that Fight phase ends, even against other targets.",
    ],
    [
      by("flesh-hounds"),
      "H",
      80,
      "5 models · home screen",
      "One roar, five sets of fangs. Collar grants 3+++ against Psychic attacks only. At the end of their turn you can return the unengaged pack to reserves for free.",
    ],
    [
      by("screamers"),
      "S",
      80,
      "3 models · Fly",
      "After a Normal move in your Movement phase, pick one enemy you crossed. Roll one D6 per model. Each 4+ deals one mortal. Taking to the skies reduces the move by 2″. Anti-Vehicle and Anti-Monster score critical wounds on 4+, with normal damage.",
    ],
  ];
  return rows.map(([u, key, points, selection, note]) => ({
    ...u,
    key,
    points,
    selection,
    note,
    weapons: u.weapons.filter((w) => u.side === "custodes" || w[8]),
  }));
}
