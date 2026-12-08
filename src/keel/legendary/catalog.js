import { hsl } from "./color.js";

/**
 * LEGENDARY ATELIER CATALOGUE
 *
 * Legendary vessels are fishing boats and fishing ships first: dories, lobster boats, crabbers, trawlers, seiners and
 * factory ships, built on the same naval architecture as the design studio and then finished like crown jewels.
 * Sails exist only in the dory tier. Nothing here is a fixed design: the palette, the livery pattern, the ornaments and
 * the cargo are all grown from the seed, so no two commissions are ever alike.
 */

export const LEGENDARY_TIERS = [
  { name: "Gilded dory & skiff", range: "$100 to $10K", grade: "ARTISAN", min: 100, max: 1e4, length: [3.4, 7.4], beam: [0.27, 0.35], draft: [0.055, 0.08], freeboard: [0.092, 0.122], material: "Book-matched cedar & leaf" },
  { name: "Atelier coastal fisher", range: "$10K to $500K", grade: "BESPOKE", min: 1e4, max: 5e5, length: [8.5, 20], beam: [0.25, 0.31], draft: [0.05, 0.08], freeboard: [0.082, 0.11], material: "Lacquered composite & bronze" },
  { name: "Royal deep-sea fisher", range: "$500K to $15M", grade: "REGAL", min: 5e5, max: 1.5e7, length: [21, 50], beam: [0.232, 0.285], draft: [0.075, 0.106], freeboard: [0.08, 0.1], material: "Enamelled steel & gilt bronze" },
  { name: "Imperial factory flagship", range: "$15M to $250M", grade: "IMPERIAL", min: 1.5e7, max: 2.5e8, length: [52, 140], beam: [0.178, 0.23], draft: [0.055, 0.08], freeboard: [0.054, 0.075], material: "Mirror-enamelled high-tensile steel" },
  { name: "Mythic apex harvester", range: "$250M and beyond", grade: "MYTHIC", min: 2.5e8, max: 1e9, length: [142, 400], beam: [0.225, 0.285], draft: [0.045, 0.065], freeboard: [0.043, 0.061], material: "Woven carbon-gold composite" },
];

// Livery pattern families. Each one is a generative grammar, not a picture: its geometry is re-grown from the seed.
export const LEGENDARY_PATTERNS = [
  { id: "scale", name: "Tide-Scale", short: "Scale", desc: "Overlapping leaf-rimmed scales" },
  { id: "wave", name: "Great Swell", short: "Swell", desc: "Layered trochoid swells and crests" },
  { id: "net", name: "Golden Net", short: "Net", desc: "Knotted seine lattice in leaf" },
  { id: "current", name: "Kintsugi Current", short: "Current", desc: "Flowing molten veins" },
  { id: "knot", name: "Sailor's Knotwork", short: "Knot", desc: "Woven interlace tiles" },
  { id: "star", name: "Compass Rosette", short: "Rosette", desc: "Star-polygon lattice" },
  { id: "shoal", name: "Leaf Shoal", short: "Shoal", desc: "A schooling shoal in metal leaf" },
  { id: "ray", name: "Sunray Deco", short: "Sunray", desc: "Radiant stepped fans" },
  { id: "kelp", name: "Kelp Scroll", short: "Kelp", desc: "Grown scrollwork and fronds" },
  { id: "facet", name: "Prism Facet", short: "Facet", desc: "Faceted gloss-and-satin shards" },
  { id: "pearl", name: "Pearl Constellation", short: "Pearl", desc: "Strung pearls and star charts" },
  { id: "strake", name: "Inlaid Strake", short: "Strake", desc: "Marquetry strakes and stringing" },
];
export const LEGENDARY_FRIEZES = [
  { id: "meander", name: "Meander" },
  { id: "cable", name: "Cable" },
  { id: "braid", name: "Braid" },
  { id: "bead", name: "Pearl-and-Reel" },
  { id: "scroll", name: "Running Wave" },
  { id: "tooth", name: "Dogtooth" },
  { id: "scallop", name: "Scallop" },
  { id: "chain", name: "Anchor Chain" },
  { id: "fishrun", name: "Fish Run" },
  { id: "lozenge", name: "Lozenge" },
  { id: "laurel", name: "Laurel" },
];
export const LEGENDARY_FIGURES = ["marlin", "serpent", "trident", "sun", "hook", "tentacle", "seahorse", "crown", "gull", "shell"];

// Preset liveries for the swatch row. "Auto" never uses these: it invents a harmony from the seed instead.
const H = (id, name, house, hull, hull2, body, accent, metal, bottom, deck, trim, glow, rough, metallic, deckStyle, finish) => ({
  id, name, house, hull, hull2, body, accent, metal, bottom, deck, trim, glow, sailA: "#f6f0e0", sailB: hull2, rough, metallic, deckStyle, finish,
});
export const LEGENDARY_HOUSES = [
  H("obsidian24k", "Obsidian & 24K", "IMPERIAL ATELIER", "#10141a", "#1e2733", "#f5f1e6", "#b82936", "#ecc862", "#4a131a", "#b99364", "#171c24", "#ffd479", 0.14, 0.28, "herringbone", "imperial"),
  H("sapphire", "Imperial Sapphire", "CROWN MARITIME", "#0d264d", "#1a4685", "#f7f3e6", "#c4353e", "#f0cc6e", "#3c1219", "#c49f70", "#0a1c38", "#ffe4a3", 0.15, 0.3, "holly", "alabaster"),
  H("vermilion", "Kyoto Vermilion", "URUSHI GUILD", "#9b191d", "#540c10", "#f4ecd9", "#1d5c57", "#f2cf66", "#171416", "#9c7048", "#141114", "#ffb859", 0.13, 0.2, "ebony", "imperial"),
  H("emerald", "Emerald Empress", "VERDANT SOVEREIGN", "#0b4237", "#166b59", "#f4efe2", "#c5863a", "#e9cd7a", "#241d17", "#bf9969", "#092b24", "#7ef5ca", 0.15, 0.28, "herringbone", "emerald"),
  H("alabasterRose", "Alabaster & Rose Gold", "MAISON NACRE", "#f2ede3", "#ddd0be", "#fbf9f4", "#a34f48", "#e5a085", "#33221e", "#ceb089", "#2f2422", "#ffd3bd", 0.16, 0.18, "porcelain", "alabaster"),
  H("aurora", "Abyssal Aurora", "ASTRAL ARCHIVE", "#131736", "#2c2463", "#e8eef5", "#4cc9e0", "#d8e7f7", "#0b0e21", "#586070", "#0d1129", "#82ecff", 0.14, 0.42, "ebony", "graphite"),
  H("venetian", "Venetian Tyrian", "SERENISSIMA", "#2d123a", "#542169", "#f3ebd9", "#b5284c", "#f2ca5c", "#4a101e", "#b68c5c", "#1d0c26", "#ffd982", 0.15, 0.26, "herringbone", "imperial"),
  H("aegean", "Aegean Porcelain", "MINOAN WORKS", "#f3f5f1", "#dde5ec", "#fafbf8", "#144b9c", "#e8c872", "#0d254a", "#ccb189", "#11305c", "#8cd8ff", 0.14, 0.14, "porcelain", "alabaster"),
  H("bronze", "Imperial Bronze", "SOLARIS FOUNDRY", "#57371b", "#8f5b29", "#f6eedb", "#1f6f6a", "#f4d26a", "#1c1511", "#b88f5e", "#26180d", "#ffcf69", 0.18, 0.56, "holly", "imperial"),
  H("platinum", "Arctic Platinum", "HYPERBOREA", "#637685", "#a8bac7", "#f4f8fb", "#1e6e9e", "#eef5fa", "#1b2833", "#b6bec2", "#1b2833", "#9beeff", 0.17, 0.62, "porcelain", "graphite"),
  H("celadon", "Celadon Dynasty", "JADE KILN", "#558577", "#88b5a6", "#f6f3eb", "#1d3d61", "#ebd07a", "#1b2928", "#c7ab82", "#19302c", "#aef7dd", 0.15, 0.18, "porcelain", "alabaster"),
  H("peacock", "Peacock Kingfisher", "INDIGO COURT", "#093a4a", "#146e80", "#f3f0e4", "#c9642c", "#ecc65a", "#0b1a26", "#bd9868", "#09212b", "#73f0dc", 0.14, 0.36, "herringbone", "emerald"),
];

const L = (id, type, o = {}) => ({ id, type, ...o });
// Every class is a real fishery. Hull keys, house positions and gear lists are the design studio's own vocabulary, so a
// legendary vessel is arranged by the same layout engine and can never be assembled wrongly.
export const LEGENDARY_ARCHETYPES = [
  // The dory tier: open boats under oars or a single working sail. The only tier that may carry canvas.
  [
    L("dory", "Gilded Banks dory", { hull: "dory" }),
    L("faering", "Pearl-inlaid faering", { hull: "faering" }),
    L("coble", "Royal lug-sail coble", { hull: "coble", sail: 1 }),
    L("smack", "Sovereign spritsail smack", { hull: "skiff", sail: 1 }),
    L("peapod", "Crown peapod lobster skiff", { hull: "faering" }),
    L("punt", "Jade estuary punt", { hull: "punt" }),
    L("panga", "Lacquered open-water panga", { hull: "panga", slim: 0.88 }),
    L("skiff", "Court clinker skiff", { hull: "skiff" }),
    L("sailDory", "Heraldic sailing dory", { hull: "dory", sail: 1 }),
  ],
  // Coastal fishers: engines only.
  [
    L("lobster", "Sovereign Downeast lobster boat", { hull: "downeast", pos: 0.66, hardtop: 1, power: "inboard", gear: ["hauler", "traps", "totes"] }),
    L("troller", "Royal salmon troller", { hull: "classic", pos: 0.6, power: "inboard", gear: ["mast", "trollpoles", "totes", "hatch"] }),
    L("sportfish", "Crown flybridge sportfisher", { hull: "sportfish", pos: 0.55, fly: 1, power: "inboard", gear: ["outriggers", "rods", "totes"] }),
    L("crabber", "Imperial inshore crabber", { hull: "workboat", pos: 0.68, power: "inboard", gear: ["pots", "hauler", "totes"] }),
    L("jigger", "Pearl-lamp squid jigger", { hull: "workboat", pos: 0.3, power: "inboard", gear: ["mast", "lamps", "jiggers", "totes"] }),
    L("swordfisher", "Gilded harpoon swordfisher", { hull: "downeast", pos: 0.5, power: "inboard", gear: ["pulpit", "mast", "crow", "rods", "totes"] }),
    L("console", "Atelier center-console", { hull: "planing", house: "console", pos: 0.46, power: "outboard", gear: ["rods", "outriggers", "totes"] }),
    L("walkaround", "Regent cuddy walkaround", { hull: "planing", house: "pilothouse", pos: 0.6, power: "outboard", gear: ["rods", "totes"] }),
    L("gillnetter", "Laureate bowpicker", { hull: "planing", pos: 0.25, power: "outboard", gear: ["totes", "hatch", "rods"] }),
    L("shrimper", "Opaline bay shrimper", { hull: "classic", pos: 0.68, power: "inboard", gear: ["mast", "totes", "hatch", "tanks"] }),
  ],
  // Deep-sea fishers.
  [
    L("trawler", "Sovereign stern trawler", { pos: 0.66, focsle: 1, gear: ["gantry", "winch", "crane", "totes"] }),
    L("beamer", "Dynasty beam trawler", { pos: 0.27, focsle: 1, gear: ["mast", "winch", "totes", "crane"] }),
    L("kingCrab", "Royal Bering crabber", { pos: 0.72, focsle: 1, gear: ["potstack", "crane"] }),
    L("aftCrab", "House-aft king crabber", { pos: 0.22, focsle: 1, gear: ["potstack", "crane", "mast"] }),
    L("longliner", "Imperial offshore longliner", { pos: 0.25, focsle: 1, gear: ["shelter", "mast", "totes"] }),
    L("squidShip", "Lantern-fleet squid jigger", { pos: 0.3, focsle: 1, gear: ["mast", "lamps", "jiggers", "totes"] }),
    L("tunaClipper", "Crown tuna clipper", { pos: 0.7, focsle: 1, gear: ["mast", "crow", "tanks", "totes", "crane"] }),
    L("dragger", "Regal scallop dragger", { pos: 0.68, focsle: 1, gear: ["gantry", "mast", "winch", "totes"] }),
    L("seiner", "Laureate purse seiner", { pos: 0.68, focsle: 1, gear: ["mast", "crow", "crane", "totes", "tanks"] }),
  ],
  // Factory flagships.
  [
    L("factory", "Imperial factory trawler", { pos: 0.7, focsle: 1, gear: ["gantry", "crane", "crane2", "shelter", "totes"] }),
    L("superSeiner", "Sovereign tuna super-seiner", { pos: 0.66, focsle: 1, gear: ["mast", "crow", "helideck", "crane", "tanks"] }),
    L("freezer", "Emperor freezer longliner", { pos: 0.23, focsle: 1, gear: ["shelter", "crane", "mast", "totes"] }),
    L("research", "Royal research trawler", { pos: 0.56, focsle: 1, gear: ["gantry", "crane", "crane2", "helideck"] }),
    L("pelagic", "Grand pelagic supertrawler", { pos: 0.25, focsle: 1, gear: ["gantry", "crane", "mast", "winch", "totes"] }),
    L("krill", "Jade krill harvester", { pos: 0.68, focsle: 1, gear: ["gantry", "shelter", "crane", "totes"] }),
    L("crabFlag", "Dynasty crab flagship", { pos: 0.7, focsle: 1, gear: ["potstack", "crane", "crane2", "mast"] }),
  ],
  // Apex harvesters.
  [
    L("triHarvester", "Mythic trimaran harvester", { pos: 0.56, multi: 1, gear: ["helideck", "crane", "gantry", "totes"] }),
    L("mothership", "Leviathan factory mothership", { slim: 0.62, pos: 0.7, focsle: 1, gear: ["gantry", "crane", "crane2", "helideck", "shelter", "totes"] }),
    L("explorer", "Celestial exploration harvester", { pos: 0.3, multi: 1, gear: ["helideck", "crane", "crane2", "mast", "totes"] }),
    L("citadel", "Crown-of-the-deep citadel", { slim: 0.7, pos: 0.26, focsle: 1, gear: ["gantry", "crane", "crane2", "mast", "winch", "potstack"] }),
  ],
];

// One signature commission per tier. Their palettes and patterns are still grown from their seeds.
export const SIGNATURE_COMMISSIONS = [
  { label: "Dory", name: "Queen of the Banks", tier: 0, cost: 6500, seed: 77104, house: "auto", pattern: "auto", arch: "sailDory" },
  { label: "Lobster", name: "Gilded Claw", tier: 1, cost: 240000, seed: 19388, house: "auto", pattern: "auto", arch: "lobster" },
  { label: "Crabber", name: "Bering Sovereign", tier: 2, cost: 8500000, seed: 88421, house: "auto", pattern: "auto", arch: "kingCrab" },
  { label: "Factory", name: "Empress Thalassa", tier: 3, cost: 145000000, seed: 52019, house: "auto", pattern: "auto", arch: "factory" },
  { label: "Leviathan", name: "Abyssal Crown IX", tier: 4, cost: 680000000, seed: 90901, house: "auto", pattern: "auto", arch: "mothership" },
];

export const LEGENDARY_PORTS = [
  "GLOUCESTER", "LOFOTEN", "DUTCH HARBOR", "HAKODATE", "VIGO", "ST. JOHN'S", "BERGEN", "REYKJAVIK", "PETERHEAD", "NEWLYN",
  "KODIAK", "TSUKIJI", "LUNENBURG", "BRIXHAM", "CASCAIS", "TROMSØ", "USHUAIA", "PORT LINCOLN", "AGADIR", "CONCARNEAU",
];

const LEG_PRE = [
  "Golden", "Gilded", "Sovereign", "Royal", "Imperial", "Auric", "Pearl", "Jade", "Ruby", "Sapphire", "Ivory", "Crimson", "Silver",
  "Crowned", "Starlit", "Midnight", "Radiant", "Celestial", "Emerald", "Opaline", "Vermilion", "Argent", "Halcyon", "Gleaming",
  "Burnished", "Lacquered", "Moonlit", "Regal", "Amber", "Cobalt",
];
const LEG_NOUN = [
  "Marlin", "Leviathan", "Kraken", "Albatross", "Trident", "Sturgeon", "Kingfisher", "Nereid", "Tide", "Harvest", "Bounty", "Osprey",
  "Narwhal", "Swordfish", "Dorado", "Sailfish", "Siren", "Triton", "Gannet", "Cormorant", "Fathom", "Meridian", "Tempest", "Tunny",
  "Halibut King", "Lobster Queen", "Herring Crown", "Salmon Prince", "Net", "Harpoon", "Longline", "Shoal", "Reef", "Current",
];
const LEG_SOLO = [
  "Thalassa", "Amphitrite", "Halcyon", "Oceanus", "Calypso", "Galatea", "Nerissa", "Pelagia", "Proteus", "Tethys", "Aegir", "Njord",
  "Sedna", "Mazu", "Ryujin", "Tangaroa", "Yemaya", "Glaucus", "Leucothea", "Ebisu", "Manannan", "Nerthus", "Ægishjálmr", "Varuna",
];
const LEG_REALM = [
  "the Grand Banks", "Lofoten", "the Dogger", "the Bering", "Hy-Brasil", "Atlantis", "Lyonesse", "Thule", "Avalon", "the Sargasso",
  "Fastnet", "Ys", "Ophir", "Tarshish", "the Skagerrak", "Georges Bank", "the Kuroshio", "the Humboldt",
];
export function makeLegendaryName(r) {
  const k = r.next();
  let name;
  if (k < 0.24) name = r.pick(LEG_SOLO);
  else if (k < 0.74) name = r.pick(LEG_PRE) + " " + r.pick(LEG_NOUN);
  else name = r.pick(LEG_NOUN) + " of " + r.pick(LEG_REALM);
  if (r.next() > 0.82) name += " " + r.pick(["II", "III", "IV", "VII", "IX", "XII"]);
  return name;
}

const HUE_NAMES = ["Garnet", "Vermilion", "Amber", "Topaz", "Peridot", "Emerald", "Jade", "Teal", "Lagoon", "Azure", "Sapphire", "Indigo", "Amethyst", "Tyrian", "Orchid", "Ruby"];
const DEEP_NAMES = ["Garnet", "Mahogany", "Bronze", "Olivine", "Forest", "Emerald", "Jade", "Teal", "Lagoon", "Azure", "Sapphire", "Indigo", "Amethyst", "Tyrian", "Mulberry", "Oxblood"];
const METALS = [
  { name: "24K", h: 0.125, s: 0.74, l: 0.63, w: 5 },
  { name: "Rose Gold", h: 0.045, s: 0.62, l: 0.71, w: 2 },
  { name: "Platinum", h: 0.58, s: 0.14, l: 0.87, w: 2 },
  { name: "Copper", h: 0.065, s: 0.68, l: 0.6, w: 1.4 },
  { name: "Green Gold", h: 0.165, s: 0.58, l: 0.62, w: 1.2 },
  { name: "White Gold", h: 0.13, s: 0.3, l: 0.82, w: 1.4 },
];
const ATELIERS = [
  "THALASSA", "NEREID", "GRAND BANKS", "HALCYON", "MAELSTROM", "LOFOTEN", "SARGASSO", "FASTNET", "TRITON", "PELAGIA", "KUROSHIO",
  "BOREALIS", "CORALLINE", "ABYSSAL", "LEEWARD", "ARGENTINE", "NACRE", "SOLARIS", "MERIDIAN", "OSPREY",
];
const weighted = (r, list) => {
  let k = r.next() * list.reduce((a, b) => a + b.w, 0);
  for (const e of list) if ((k -= e.w) <= 0) return e;
  return list[list.length - 1];
};

/** A livery harmony invented from the seed: continuous hue, one of five lacquer moods, one of six leaf metals. */
function inventPalette(r) {
  const R = (a, b) => r.range(a, b);
  const mood = weighted(r, [
    { id: "jewel", word: "Enamel", w: 4.4 },
    { id: "obsidian", word: "Obsidian", w: 1.3 },
    { id: "porcelain", word: "Porcelain", w: 1.6 },
    { id: "lacquer", word: "Lacquer", w: 1.8 },
    { id: "patina", word: "Patina", w: 1.0 },
  ]);
  let h = r.next();
  // Deep lacquers go muddy between ochre and olive, so those hues are steered to mahogany or forest green.
  if ((mood.id === "jewel" || mood.id === "obsidian" || mood.id === "patina") && h > 0.105 && h < 0.27) h = h < 0.19 ? R(0.02, 0.09) : R(0.28, 0.45);
  const metal = weighted(r, METALS),
    mh = metal.h + R(-0.012, 0.012);
  let hull, hull2;
  if (mood.id === "jewel") {
    hull = hsl(h, R(0.5, 0.82), R(0.12, 0.25));
    hull2 = hsl(h + R(-0.045, 0.045), R(0.5, 0.82), R(0.25, 0.38));
  } else if (mood.id === "obsidian") {
    hull = hsl(h, R(0.1, 0.32), R(0.06, 0.11));
    hull2 = hsl(h + R(-0.05, 0.05), R(0.25, 0.5), R(0.15, 0.23));
  } else if (mood.id === "porcelain") {
    hull = hsl(h, R(0.08, 0.26), R(0.88, 0.94));
    hull2 = hsl(h + R(-0.03, 0.03), R(0.3, 0.55), R(0.72, 0.82));
  } else if (mood.id === "lacquer") {
    hull = hsl(h, R(0.68, 0.9), R(0.3, 0.42));
    hull2 = hsl(h + R(-0.03, 0.03), R(0.7, 0.9), R(0.16, 0.26));
  } else {
    hull = hsl(h, R(0.24, 0.42), R(0.36, 0.5));
    hull2 = hsl(h + R(-0.06, 0.06), R(0.2, 0.4), R(0.56, 0.68));
  }
  const light = mood.id === "porcelain";
  // Accents stay jewel-like: complementary or analogous, never acid. Yellow-greens are steered to amber or jade.
  let ah = (((h + r.pick([0.5, 0.42, 0.58, 0.085, -0.085, 0.33, -0.33]) + R(-0.02, 0.02)) % 1) + 1) % 1;
  if (ah > 0.16 && ah < 0.3) ah = R(0.07, 0.13);
  else if (ah >= 0.3 && ah < 0.43) ah = R(0.43, 0.5);
  const accent = hsl(ah, R(0.52, 0.78), light ? R(0.27, 0.38) : R(0.3, 0.44));
  const darkBody = !light && r.next() < 0.1;
  const body = darkBody ? hsl(h, R(0.1, 0.25), R(0.1, 0.16)) : hsl(R(0.08, 0.14), R(0.22, 0.45), R(0.9, 0.95));
  const deckPick = r.next();
  const deck = deckPick < 0.62 ? hsl(R(0.075, 0.105), R(0.3, 0.48), R(0.52, 0.68)) : deckPick < 0.8 ? hsl(R(0.05, 0.08), R(0.4, 0.55), R(0.36, 0.46)) : deckPick < 0.9 ? hsl(h, R(0.05, 0.14), R(0.3, 0.4)) : hsl(R(0.1, 0.14), R(0.2, 0.3), R(0.74, 0.8));
  const glowH = r.pick([0.11, 0.09, 0.13, 0.5, 0.45, 0.04, 0.72]) + R(-0.015, 0.015);
  return {
    id: "bespoke",
    mood: mood.id,
    name: `${(mood.id === "jewel" || mood.id === "obsidian" ? DEEP_NAMES : HUE_NAMES)[Math.floor((((h % 1) + 1) % 1) * 16) % 16]} ${mood.word} & ${metal.name}`,
    house: (r.next() < 0.5 ? "ATELIER " : "MAISON ") + r.pick(ATELIERS),
    hull,
    hull2,
    body,
    accent,
    metal: hsl(mh, metal.s * R(0.92, 1.06), metal.l * R(0.96, 1.03)),
    bottom: light ? hsl(r.pick([h, ah]), R(0.42, 0.6), R(0.14, 0.2)) : hsl(r.pick([h, ah, 0.99, 0.6]), R(0.3, 0.6), R(0.08, 0.17)),
    deck,
    trim: hsl(h, R(0.2, 0.4), R(0.07, 0.11)),
    glow: hsl(glowH, R(0.85, 1), R(0.7, 0.78)),
    sailA: hsl(R(0.09, 0.13), R(0.3, 0.5), R(0.9, 0.94)),
    sailB: light ? hsl(h, R(0.5, 0.7), R(0.28, 0.38)) : hull2,
    rough: R(0.12, 0.2),
    metallic: R(0.18, 0.5),
    deckStyle: r.pick(["herringbone", "holly", "ebony", "porcelain", "chevron", "basket"]),
    finish: light ? r.pick(["alabaster", "alabaster", "emerald"]) : r.pick(["imperial", "emerald", "alabaster", "imperial"]),
  };
}

export function makeLegendaryPalette(r, arch, forcedHouseId = "auto") {
  const preset = forcedHouseId && forcedHouseId !== "auto" ? LEGENDARY_HOUSES.find((h) => h.id === forcedHouseId) : null;
  return preset ? { ...preset, mood: "preset" } : inventPalette(r);
}

/**
 * The legend genes: which pattern grammar, frieze, bow figure and cargo dress this commission wears. The categorical
 * picks live here; every continuous proportion is drawn later from the vessel's own named random streams.
 */
export function makeLegendGenes(d) {
  const r = d.stream("legend-genes");
  const pinned = LEGENDARY_PATTERNS.find((p) => p.id === d.pinnedPattern);
  const field = pinned || r.pick(LEGENDARY_PATTERNS);
  let second = r.next() < 0.42 ? r.pick(LEGENDARY_PATTERNS) : null;
  if (second && (second.id === field.id || ["facet", "strake", "wave"].includes(second.id))) second = null;
  const frieze = r.pick(LEGENDARY_FRIEZES);
  const g = {
    field: field.id,
    second: second?.id || null,
    frieze: frieze.id,
    lower: r.pick(["pin", "tooth", "scallop", "bead", "none", "pin", "scroll"]),
    ground: r.pick(["solid", "fade", "fade", "strata", "split", "sweep", "burl", "dusk"]),
    emblem: r.pick(["fish", "anchor", "trident", "wheel", "hook", "star", "shell", "crown"]),
    figure: r.pick(LEGENDARY_FIGURES),
    lantern: r.int(0, 3),
    chest: r.int(0, 3),
    serial: 1 + (d.hash % 9999),
  };
  g.name = `${field.name} & ${frieze.name}`;
  g.info = { id: field.id, name: g.name, short: field.short, desc: `${field.desc}${second ? " over " + second.name.toLowerCase() : ""}, ${frieze.name.toLowerCase()} frieze, opus ${g.serial}` };
  return g;
}
