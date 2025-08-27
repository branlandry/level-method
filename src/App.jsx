"use client"

import { useEffect, useMemo, useState } from "react"
import Papa from "papaparse"
import { ChevronDown, ChevronRight, Upload, Filter, X, Info } from "lucide-react"

// =============================================================
// STATIC HIERARCHY (from your pivot)
// =============================================================
// Each Category contains Subsets and a list of marker names.
// These are matched against MEASURE_NAME values in the uploaded CSV.

const HIERARCHY_SPEC = [
  {
    name: "Energy Systems & Fueling",
    description:
      "Markers reflecting substrate availability and metabolic handling of fuels before, during, and after exercise.",
    subsets: [
      {
        name: "Glucose & carbohydrate metabolism",
        description:
          "Sugars and related metabolites showing carbohydrate availability and utilization during exercise.",
        markers: ["Alanine", "Glucose"],
      },
      {
        name: "Lipid transport & HDL function",
        description:
          "Apolipoproteins and lipid transfer proteins that indicate lipid mobilization and transport during exercise and recovery.",
        markers: [
          "Apolipoprotein A-I",
          "Apolipoprotein A-II",
          "Apolipoprotein A-IV",
          "Apolipoprotein C-I",
          "Apolipoprotein C-II",
          "Apolipoprotein C-III",
          "Clusterin",
          "Phospholipid transfer protein",
          "Zinc-alpha-2-glycoprotein",
        ],
      },
      {
        name: "Osmolytes & one-carbon metabolism",
        description:
          "Small molecules that regulate fluid balance and methylation pathways, relevant to hydration and endurance performance.",
        markers: ["Betaine", "Choline", "Taurine", "Trimethylamine N-oxide"],
      },
    ],
  },
  {
    name: "Health Context & Confounders",
    description:
      "Non-performance markers that affect interpretation of exercise-related biomarkers, used for data quality control.",
    subsets: [
      {
        name: "Diet & exposure",
        description:
          "Markers influenced by diet, supplements, or environmental exposures that can skew exercise biomarker readings.",
        markers: ["Cotinine", "Proline-Betaine", "Trigonelline", "Trimethylamine N-oxide"],
      },
      {
        name: "Hemolysis control",
        description:
          "Indicators of red blood cell breakdown, often due to sample handling or mechanical stress during exercise.",
        markers: ["Haptoglobin", "Hemoglobin subunit alpha 1", "Hemopexin"],
      },
      {
        name: "Hydration & renal status",
        description:
          "Markers reflecting kidney function and hydration, which can confound other exercise markers.",
        markers: ["Beta-2-microglobulin", "Creatinine", "Cystatin-C", "Protein AMBP"],
      },
    ],
  },
  {
    name: "Joint & Connective Tissue",
    description:
      "Markers linked to tendon, ligament, cartilage, and bone health, important for resilience against high-impact training loads.",
    subsets: [
      {
        name: "Cartilage/bone markers",
        description: "Proteins that reflect cartilage turnover, bone metabolism, and joint health.",
        markers: ["Alpha-2-HS-glycoprotein", "Cartilage acidic protein 1", "Fetuin-B", "Tetranectin"],
      },
      {
        name: "Collagen turnover",
        description:
          "Indicators of collagen synthesis and degradation, reflecting connective tissue adaptation to training.",
        markers: ["Fibulin-1", "Lumican", "trans-OH-Proline"],
      },
    ],
  },
  {
    name: "Mental & Neural Readiness",
    description:
      "Neurotransmitter-related markers influencing motivation, fatigue perception, and neural drive during training.",
    subsets: [
      {
        name: "Dopaminergic precursors",
        description: "Amino acids serving as precursors for dopamine synthesis.",
        markers: ["Phenylalanine", "Tyrosine"],
      },
      {
        name: "GABA & relaxation",
        description: "Neurotransmitter involved in inhibitory signaling and relaxation.",
        markers: ["Gamma-aminobutyric acid"],
      },
      {
        name: "Serotonin & mood",
        description: "Neurotransmitters and metabolites affecting mood and central fatigue.",
        markers: ["Kynurenine", "Serotonin", "Tryptophan"],
      },
    ],
  },
  {
    name: "Muscle & Strength Systems",
    description:
      "Markers related to skeletal muscle protein turnover, hypertrophy signaling, and amino acid availability for recovery and adaptation.",
    subsets: [
      {
        name: "Amino acids for synthesis",
        description:
          "Essential amino acids critical for muscle protein synthesis and repair, especially after resistance exercise.",
        markers: ["Glutamine", "Histidine", "Isoleucine", "Leucine", "Lysine", "Methionine", "Valine"],
      },
      {
        name: "Muscle protein turnover",
        description:
          "Indicators of muscle breakdown and synthesis, often shifting after resistance or high-intensity training.",
        markers: [
          "Creatine",
          "Creatinine",
          "Insulin-like growth factor-binding protein 2",
          "Insulin-like growth factor-binding protein 3",
          "Insulin-like growth factor-binding protein complex acid labile subunit",
          "Methylhistidine",
        ],
      },
      {
        name: "Polyamines & growth support",
        description: "Small molecules involved in cell growth and tissue regeneration.",
        markers: ["Putrescine", "Spermidine"],
      },
    ],
  },
  {
    name: "Recovery & Adaptation",
    description:
      "Markers reflecting the body's repair processes, resilience to training stress, and readiness for subsequent bouts of exercise.",
    subsets: [
      {
        name: "Inflammation & immune readiness",
        description:
          "Proteins and immune factors that rise during tissue damage or infection.",
        markers: [
          "Alpha-1-acid glycoprotein 1",
          "Alpha-1-antichymotrypsin",
          "Alpha-1-antitrypsin",
          "Alpha-1B-glycoprotein",
          "C-reactive protein",
          "Complement C3",
          "Complement C4-B",
          "Complement factor B",
          "Complement factor H",
          "Leucine-rich alpha-2-glycoprotein 1",
          "Lipopolysaccharide-binding protein",
          "Protein S100-A9",
          "Serum amyloid A-4 protein",
          "Serum amyloid P-component",
        ],
      },
      {
        name: "Oxidative stress balance",
        description:
          "Antioxidant enzymes and oxidation products indicating balance between ROS generation and neutralization.",
        markers: ["Ceruloplasmin", "Glutathione peroxidase 3", "Methionine-Sulfoxide", "Peroxiredoxin-2"],
      },
      {
        name: "Tissue repair & ECM remodeling",
        description:
          "Structural and adhesive proteins that reflect connective tissue turnover and muscle repair.",
        markers: [
          "Extracellular matrix protein 1",
          "Fibronectin",
          "Fibulin-1",
          "Lumican",
          "Proteoglycan 4",
          "Tetranectin",
          "trans-OH-Proline",
          "Vitronectin",
        ],
      },
    ],
  },
  {
    name: "Joint & Connective Tissue", // duplicated above? keep as level category for supergroup mapping
    description: "Markers for tendon/ligament/cartilage/bone health.",
    subsets: [
      // Kept minimal here because full set is defined above under the same name in your pivot
    ],
  },
  {
    name: "Vascular & Blood Flow",
    description:
      "Markers of vascular health, endothelial responsiveness, and hemostatic balance.",
    subsets: [
      {
        name: "Coagulation & clot regulation",
        description: "Proteins involved in blood clot formation and breakdown.",
        markers: [
          "Antithrombin-III",
          "Coagulation factor IX",
          "Coagulation factor X",
          "Coagulation factor XI",
          "Coagulation factor XII",
          "Coagulation factor XIII A chain",
          "Coagulation factor XIII B chain",
          "Fibrinogen alpha chain",
          "Fibrinogen beta chain",
          "Fibrinogen gamma chain",
          "Plasminogen",
          "Protein S",
          "Prothrombin",
        ],
      },
      {
        name: "Endothelial activation & vessel health",
        description: "Proteins involved in endothelial cell activation and angiogenesis.",
        markers: [
          "Angiogenin",
          "Cadherin-5",
          "Fibronectin",
          "Intercellular adhesion molecule 1",
          "L-selectin",
          "Pigment epithelium-derived factor",
          "Thrombospondin-1",
          "Vasorin",
          "von Willebrand Factor",
        ],
      },
      {
        name: "Nitric oxide & vasodilation",
        description: "Molecules that regulate nitric oxide production and vasodilation.",
        markers: ["Acetyl-Ornithine", "Arginine", "Asymmetric dimethylarginine", "Citrulline", "Ornithine"],
      },
    ],
  },
]

// =============================================================
// SUPERGROUP SPEC (single declaration)
// =============================================================
// Connects cross-cutting "supergroups" to specific (category, subset) pairs.
// Subset descriptions are overridden where provided.
const SUPERGROUP_SPEC = [
  {
    name: "Circulation & Endurance Systems",
    subsets: [
      { category: "Vascular & Blood Flow", subset: "Endothelial activation & vessel health", description: "Proteins involved in endothelial cell activation, vascular remodeling, and angiogenesis in response to exercise stress." },
      { category: "Vascular & Blood Flow", subset: "Nitric oxide & vasodilation", description: "Amino acids and related molecules that regulate nitric oxide production and blood vessel dilation for oxygen delivery." },
      { category: "Vascular & Blood Flow", subset: "Coagulation & clot regulation", description: "Proteins involved in blood clot formation and breakdown, which can be acutely altered by intense exercise." },
      { category: "Mental & Neural Readiness", subset: "Serotonin & mood", description: "Neurotransmitters and metabolites affecting mood, motivation, and central fatigue." },
      { category: "Mental & Neural Readiness", subset: "GABA & relaxation", description: "Neurotransmitter involved in inhibitory signaling and relaxation." },
      { category: "Mental & Neural Readiness", subset: "Dopaminergic precursors", description: "Amino acids serving as precursors for dopamine synthesis, potentially influencing focus and drive." },
    ],
  },
  {
    name: "Performance & Muscular Systems",
    subsets: [
      { category: "Muscle & Strength Systems", subset: "Muscle protein turnover" },
      { category: "Muscle & Strength Systems", subset: "Amino acids for synthesis" },
      { category: "Muscle & Strength Systems", subset: "Polyamines & growth support", description: "Small molecules involved in cell growth and tissue regeneration, potentially influencing muscle recovery." },
      { category: "Energy Systems & Fueling", subset: "Glucose & carbohydrate metabolism" },
      { category: "Energy Systems & Fueling", subset: "Lipid transport & HDL function" },
      { category: "Energy Systems & Fueling", subset: "Osmolytes & one-carbon metabolism" },
    ],
  },
  {
    name: "Recovery & Resilience Systems",
    subsets: [
      { category: "Recovery & Adaptation", subset: "Inflammation & immune readiness", description: "Proteins and immune factors that rise during tissue damage or infection, helping identify systemic inflammation and immune system priming after exercise." },
      { category: "Recovery & Adaptation", subset: "Tissue repair & ECM remodeling", description: "Structural and adhesive proteins that reflect connective tissue turnover, muscle repair, and extracellular matrix remodeling following training." },
      { category: "Recovery & Adaptation", subset: "Oxidative stress balance", description: "Antioxidant enzymes and oxidation products indicating the body's balance between reactive oxygen species generation and neutralization during/after exercise." },
      { category: "Joint & Connective Tissue", subset: "Cartilage/bone markers" },
      { category: "Joint & Connective Tissue", subset: "Collagen turnover" },
    ],
  },
]

// =============================================================
// Types (JSDoc to keep it JS)
// =============================================================
/** @typedef {{
 *  MEASURE_NAME: string,
 *  LAB_CONCENTRATION?: string,
 *  LOWER_REFERENCE_RANGE?: string,
 *  UPPER_REFERENCE_RANGE?: string,
 *  COLOR?: string,
 *  SCORE?: string|number,
 *  BiomarkerScore?: string|number,
 *  BIOMARKER_SCORE?: string|number,
 * }} ClientRow */

/** @typedef {{ name: string, color: string, labConcentration?: string, referenceRange?: string, score?: number|null }} MarkerDetail */
/** @typedef {{ name: string, description?: string, markers: MarkerDetail[], score?: number|null }} SubcategoryBlock */
/** @typedef {{ name: string, description?: string, subcategories: SubcategoryBlock[], score?: number|null }} CategoryBlock */

// =============================================================
// Helpers: labels, parsing, scoring (aggregation only)
// =============================================================
function colorLabel(color) {
  switch ((color || "").toLowerCase()) {
    case "blue":
    case "green":
      return { text: "In range", className: "bg-[#3fb6dc] text-white" }
    case "yellow":
      return { text: "Borderline", className: "bg-[#ffc800] text-black" }
    case "red":
      return { text: "Out of range", className: "bg-[#cf3616] text-white" }
    default:
      return null
  }
}

// ===== Level Method score bands (rank mapping) =====
const SCORE_BANDS = [
  { min: 0, label: "WHITE" },
  { min: 52, label: "WHITE I" },
  { min: 54, label: "YELLOW" },
  { min: 56, label: "YELLOW I" },
  { min: 58, label: "YELLOW II" },
  { min: 60, label: "YELLOW III" },
  { min: 62, label: "ORANGE" },
  { min: 64, label: "ORANGE I" },
  { min: 66, label: "ORANGE II" },
  { min: 68, label: "ORANGE III" },
  { min: 70, label: "BLUE" },
  { min: 72, label: "BLUE I" },
  { min: 74, label: "BLUE II" },
  { min: 76, label: "BLUE III" },
  { min: 78, label: "PURPLE" },
  { min: 80, label: "PURPLE I" },
  { min: 82, label: "PURPLE II" },
  { min: 84, label: "PURPLE III" },
  { min: 86, label: "BROWN" },
  { min: 88, label: "BROWN I" },
  { min: 89, label: "BROWN II" },
  { min: 90, label: "BROWN III" },
  { min: 91, label: "BLACK" },
  { min: 92, label: "BLACK I" },
  { min: 93, label: "BLACK II" },
  { min: 94, label: "BLACK III" },
  { min: 95, label: "RED" },
  { min: 96, label: "RED I" },
  { min: 97, label: "RED II" },
  { min: 98, label: "RED III" },
  { min: 99, label: "RED IV" },
  { min: 100, label: "RED V" },
]

function scoreBandLabel(score) {
  if (score === null || score === undefined || !Number.isFinite(score)) return null
  const s = Math.floor(score)
  let best = null
  for (const band of SCORE_BANDS) {
    if (s >= band.min) best = band.label
  }
  return best
}

// Use Level Method color palette for the score bar, based on rank
const BAND_COLORS = {
  WHITE: { bg: "#ffffff", text: "text-gray-900" },
  "WHITE I": { bg: "#ffffff", text: "text-gray-900" },
  YELLOW: { bg: "#ffff00", text: "text-gray-900" },
  "YELLOW I": { bg: "#ffff00", text: "text-gray-900" },
  "YELLOW II": { bg: "#ffff00", text: "text-gray-900" },
  "YELLOW III": { bg: "#ffff00", text: "text-gray-900" },
  ORANGE: { bg: "#ffa500", text: "text-gray-900" },
  "ORANGE I": { bg: "#ffa500", text: "text-gray-900" },
  "ORANGE II": { bg: "#ffa500", text: "text-gray-900" },
  "ORANGE III": { bg: "#ffa500", text: "text-gray-900" },
  BLUE: { bg: "#0000ff", text: "text-white" },
  "BLUE I": { bg: "#0000ff", text: "text-white" },
  "BLUE II": { bg: "#0000ff", text: "text-white" },
  "BLUE III": { bg: "#0000ff", text: "text-white" },
  PURPLE: { bg: "#800080", text: "text-white" },
  "PURPLE I": { bg: "#800080", text: "text-white" },
  "PURPLE II": { bg: "#800080", text: "text-white" },
  "PURPLE III": { bg: "#800080", text: "text-white" },
  BROWN: { bg: "#8B4513", text: "text-white" },
  "BROWN I": { bg: "#8B4513", text: "text-white" },
  "BROWN II": { bg: "#8B4513", text: "text-white" },
  "BROWN III": { bg: "#8B4513", text: "text-white" },
  BLACK: { bg: "#000000", text: "text-white" },
  "BLACK I": { bg: "#000000", text: "text-white" },
  "BLACK II": { bg: "#000000", text: "text-white" },
  "BLACK III": { bg: "#000000", text: "text-white" },
  RED: { bg: "#ff0000", text: "text-white" },
  "RED I": { bg: "#ff0000", text: "text-white" },
  "RED II": { bg: "#ff0000", text: "text-white" },
  "RED III": { bg: "#ff0000", text: "text-white" },
  "RED IV": { bg: "#ff0000", text: "text-white" },
  "RED V": { bg: "#ff0000", text: "text-white" },
}

// Biomarker score chip colored by biomarker color
function biomarkerScoreChip(score, color) {
  if (score === null || score === undefined) return { text: "no data", className: "bg-gray-300 text-gray-800" }
  const c = (color || "").toLowerCase()
  if (c === "red") return { text: String(score), className: "bg-[#cf3616] text-white" }
  if (c === "yellow") return { text: String(score), className: "bg-[#ffc800] text-black" }
  if (c === "blue" || c === "green") return { text: String(score), className: "bg-[#3fb6dc] text-white" }
  return { text: String(score), className: "bg-gray-300 text-gray-800" }
}

function isNumericString(x) {
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(x).trim())
}

function formatValue(value) {
  if (value === undefined || value === null || value === "") return "—"
  const s = String(value).trim()
  if (!isNumericString(s)) return s
  const num = Number(s)
  const abs = Math.abs(num)
  if (abs >= 1) return Math.round(num).toString()
  const prec = Number(num.toPrecision(3))
  return prec.toString().replace(/\.0+$/, "").replace(/(\.\d*?[1-9])0+$/, "$1")
}

function displayConcentration(value) {
  const s = (value ?? "").toString().trim()
  if (!isNumericString(s)) return "no data"
  return formatValue(s)
}

function formatRange(lower, upper) {
  const l = (lower ?? "").toString().trim()
  const u = (upper ?? "").toString().trim()
  if (!isNumericString(l) || !isNumericString(u)) return "no data"
  return `${formatValue(l)} – ${formatValue(u)}`
}

function markerStatusChip(color, labConcentration, referenceRange) {
  const concNoData = displayConcentration(labConcentration) === "no data"
  const rangeNoData = (referenceRange ?? "") === "no data"
  if (concNoData || rangeNoData) return { text: "no data", className: "bg-gray-300 text-gray-800" }
  return colorLabel(color) ?? { text: "no data", className: "bg-gray-300 text-gray-800" }
}

// ScoreBar for visualizing scores (category/subset/supergroup) with Level Method rank + color
function ScoreBar({ score }) {
  const pct = typeof score === "number" && isFinite(score) ? Math.max(0, Math.min(100, score)) : 0
  const band = scoreBandLabel(score)
  const colors = band ? BAND_COLORS[band] : { bg: "#e5e7eb", text: "text-gray-800" }
  return (
    <div className="w-full h-5 bg-gray-200 rounded-full overflow-hidden relative border border-gray-400">
      <div className="h-5" style={{ width: `${pct}%`, backgroundColor: colors.bg }} />
      {band && (
        <span className={`absolute inset-0 flex items-center justify-center text-xs font-semibold ${colors.text}`}>
          {band}
        </span>
      )}
      {score === null && (
        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-gray-600">no data</span>
      )}
    </div>
  )
}

// Parse incoming biomarker score from flexible column names
function parseIncomingScore(r) {
  const cand = [r.SCORE, r.BiomarkerScore, r.BIOMARKER_SCORE]
  for (const c of cand) {
    if (c === undefined || c === null || c === "") continue
    const s = String(c).trim()
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) continue
    const v = Number(s)
    if (Number.isFinite(v)) return Math.max(0, Math.min(100, Math.floor(v)))
  }
  return null
}

// Color → weight mapping per your spec
function colorWeight(color) {
  const c = (color || "").toLowerCase()
  if (c === "red") return 4
  if (c === "yellow") return 2
  if (c === "blue" || c === "green") return 1
  return 1
}

// Aggregate subset/category/supergroup scores using color weights; ignore null scores
function aggregateWeightedScore(markers) {
  let num = 0
  let den = 0
  for (const m of markers) {
    if (m.score === null || m.score === undefined || Number.isNaN(m.score)) continue
    const w = colorWeight(m.color)
    num += Number(m.score) * w
    den += 100 * w
  }
  if (den === 0) return null
  return Math.floor((num / den) * 100)
}

// CSV util
function parseCsv(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      transform: (v) => (typeof v === "string" ? v.trim() : v),
      complete: (res) => resolve(res.data),
      error: reject,
    })
  })
}

// =============================================================
// Component
// =============================================================
export default function InteractiveBiomarkerDashboard() {
  /** @type {[ClientRow[]|null, Function]} */
  const [clientRows, setClientRows] = useState(null)
  const [expandedCat, setExpandedCat] = useState({})
  const [expandedSub, setExpandedSub] = useState({})
  const [expandedSuper, setExpandedSuper] = useState({})
  const [expandedSuperCat, setExpandedSuperCat] = useState({})
  const [query, setQuery] = useState("")
  const [error, setError] = useState(null)

  // Dev-time tests (non-invasive)
  useEffect(() => {
    // band checks
    console.assert(scoreBandLabel(49) === "WHITE", "49 -> WHITE")
    console.assert(scoreBandLabel(50) === "WHITE", "50 -> WHITE")
    console.assert(scoreBandLabel(52) === "WHITE I", "52 -> WHITE I")
    console.assert(scoreBandLabel(68) === "ORANGE III", "68 -> ORANGE III")
    console.assert(scoreBandLabel(70) === "BLUE", "70 -> BLUE")
    console.assert(scoreBandLabel(97) === "RED II", "97 -> RED II")

    // displayConcentration & range
    console.assert(displayConcentration("NR") === "no data", "NR -> no data")
    console.assert(displayConcentration("0.5") === "0.5", "0.5 persists with sig figs")
    console.assert(formatRange("0", "3") === "0 – 3", "lower 0 is valid")

    // weighted aggregation example (Alanine 97 yellow=2, Glucose 14 red=4) => 41
    const agg = aggregateWeightedScore([
      { name: "Alanine", color: "yellow", score: 97 },
      { name: "Glucose", color: "red", score: 14 },
    ])
    console.assert(agg === 41, "weighted subset example => 41")

    // parse incoming score
    console.assert(parseIncomingScore({ MEASURE_NAME: "X", SCORE: 88 }) === 88, "SCORE parsed")
    console.assert(parseIncomingScore({ MEASURE_NAME: "X", BiomarkerScore: "91" }) === 91, "BiomarkerScore parsed")
    console.assert(parseIncomingScore({ MEASURE_NAME: "X", BIOMARKER_SCORE: "not a number" }) === null, "invalid score -> null")

    // biomarker chip colors follow COLOR
    console.assert(biomarkerScoreChip(88, "yellow").className.includes("#ffc800"), "yellow chip")
    console.assert(biomarkerScoreChip(55, "red").className.includes("#cf3616"), "red chip")

    // supergroup references exist in hierarchy
    const setPairs = new Set(
      HIERARCHY_SPEC.flatMap((c) => c.subsets?.map((s) => `${c.name}::${s.name}`) || [])
    )
    for (const sg of SUPERGROUP_SPEC) {
      for (const ref of sg.subsets) {
        console.assert(setPairs.has(`${ref.category}::${ref.subset}`), `Supergroup ref missing: ${ref.category}::${ref.subset}`)
      }
    }
  }, [])

  // Map client rows by measure name
  const clientMap = useMemo(() => {
    const map = new Map()
    if (clientRows) {
      for (const r of clientRows) {
        if (!r.MEASURE_NAME) continue
        map.set(r.MEASURE_NAME, r)
      }
    }
    return map
  }, [clientRows])

  // Build display model from static spec + overlay with client data
  const categories = useMemo(() => {
    return HIERARCHY_SPEC.map((cat) => {
      const subblocks = (cat.subsets || []).map((sub) => {
        const markers = sub.markers.map((m) => {
          const client = clientMap.get(m)
          const rr = formatRange(client?.LOWER_REFERENCE_RANGE, client?.UPPER_REFERENCE_RANGE)
          return {
            name: m,
            color: client?.COLOR || "",
            labConcentration: client?.LAB_CONCENTRATION,
            referenceRange: rr,
            score: client ? parseIncomingScore(client) : null,
          }
        })
        const subScore = aggregateWeightedScore(markers)
        return { name: sub.name, description: sub.description, markers, score: subScore }
      })
      const catScore = aggregateWeightedScore(subblocks.flatMap((s) => s.markers))
      return { name: cat.name, description: cat.description, subcategories: subblocks, score: catScore }
    })
  }, [clientMap])

  // Diagnostics (only: hierarchy markers missing in client file)
  const allHierarchyMarkers = useMemo(
    () => new Set(HIERARCHY_SPEC.flatMap((c) => (c.subsets || []).flatMap((s) => s.markers))),
    []
  )

  const missingClientMarkers = useMemo(() => {
    if (!clientRows) return Array.from(allHierarchyMarkers)
    const clientSet = new Set(clientRows.map((r) => r.MEASURE_NAME))
    return Array.from(allHierarchyMarkers).filter((m) => !clientSet.has(m)).sort()
  }, [clientRows, allHierarchyMarkers])

  // Build supergroups as: Supergroup -> Level1(Category) -> Subset
  const supergroups = useMemo(() => {
    // Index existing (category, subset) with the enriched marker data
    const index = new Map()
    for (const cat of categories) {
      for (const sub of cat.subcategories) {
        index.set(`${cat.name}::${sub.name}`, { cat, sub })
      }
    }

    return SUPERGROUP_SPEC.map((sg) => {
      // Group the referenced subsets by category (Level 1)
      const byCat = new Map()
      for (const ref of sg.subsets) {
        const hit = index.get(`${ref.category}::${ref.subset}`)
        if (!hit) continue
        const key = hit.cat.name
        if (!byCat.has(key)) byCat.set(key, [])
        byCat.get(key).push({
          name: hit.sub.name,
          description: ref.description || hit.sub.description,
          markers: hit.sub.markers,
          score: hit.sub.score,
        })
      }

      // Build groups: each Level 1 category inside this supergroup with its own score (only from included subsets)
      const groups = Array.from(byCat.entries()).map(([level1Name, subs]) => {
        const score = aggregateWeightedScore(subs.flatMap((s) => s.markers))
        return { level1Name, subcategories: subs, score }
      })

      // Supergroup score aggregates all included subsets
      const sgScore = aggregateWeightedScore(groups.flatMap((g) => g.subcategories).flatMap((s) => s.markers))

      return { name: sg.name, groups, score: sgScore }
    })
  }, [categories])

  // Totals for summary chips (based on COLOR)
  const totals = useMemo(() => {
    const counts = { blue: 0, yellow: 0, red: 0 }
    for (const cat of categories) {
      for (const sub of cat.subcategories) {
        for (const m of sub.markers) {
          const c = (m.color || "").toLowerCase()
          if (c === "blue" || c === "green") counts.blue++
          else if (c === "yellow") counts.yellow++
          else if (c === "red") counts.red++
        }
      }
    }
    return counts
  }, [categories])

  // Upload handler
  const onClientUpload = async (file) => {
    try {
      setError(null)
      if (!file) return
      const rows = await parseCsv(file)
      if (!rows.length) throw new Error("CSV contained no data")
      if (!Object.prototype.hasOwnProperty.call(rows[0] || {}, "MEASURE_NAME")) {
        throw new Error('Client CSV missing required column: "MEASURE_NAME"')
      }
      setClientRows(rows.filter((r) => r.MEASURE_NAME))
    } catch (e) {
      setError(e?.message || "Failed to parse client CSV")
    }
  }

  const matchesQuery = (m) =>
    !query || m.name.toLowerCase().includes(query.toLowerCase()) || (m.labConcentration || "").includes(query)

  // =============================================================
  // Render
  // =============================================================
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">Exercise Biomarker Dashboard</h1>
          <p className="text-gray-600 max-w-3xl mx-auto">
            Upload a single CSV of client results (e.g., <span className="font-medium">get_reds_and_yellows_for_client.csv</span>). The hierarchy is built-in and matched by <span className="font-medium">MEASURE_NAME</span>.
          </p>
        </header>

        {/* Uploader */}
        <section className="mb-8">
          <Uploader
            title="Upload client results CSV"
            hint="Columns: MEASURE_NAME, LAB_CONCENTRATION?, LOWER_REFERENCE_RANGE?, UPPER_REFERENCE_RANGE?, COLOR?, SCORE?"
            onFile={onClientUpload}
          />
          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
          )}
        </section>

        {/* Summary */}
        <section className="mb-8 bg-white rounded-xl shadow p-6">
          <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-8 justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-1">Summary</h2>
              <p className="text-gray-600 text-sm">
                {HIERARCHY_SPEC.length.toLocaleString()} categories • {HIERARCHY_SPEC.reduce((a, c) => a + (c.subsets?.length || 0), 0).toLocaleString()} subcategories • {Array.from(allHierarchyMarkers).length.toLocaleString()} markers
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <SummaryPill label="In range (blue/green)" value={totals.blue} className="bg-[#3fb6dc] text-white" />
              <SummaryPill label="Borderline (yellow)" value={totals.yellow} className="bg-[#ffc800] text-black" />
              <SummaryPill label="Out of range (red)" value={totals.red} className="bg-[#cf3616] text-white" />
            </div>
          </div>

          {missingClientMarkers.length > 0 && (
            <div className="mt-4 grid md:grid-cols-1 gap-4 text-sm">
              <DiagCard title={`${missingClientMarkers.length} hierarchy markers missing client data`} items={missingClientMarkers} icon="info" />
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search markers by name or concentration…"
                className="w-full rounded-lg border px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-sky-300"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Filter className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
            {query && (
              <button
                onClick={() => setQuery("")}
                className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
              >
                <X className="h-4 w-4" /> Clear
              </button>
            )}
          </div>
        </section>

        {/* Supergroups (Supergroup -> Level 1 -> Subset) */}
        <section className="space-y-4 mb-8">
          {supergroups.map((sg) => {
            const sgKey = sg.name
            const sgOpen = !!expandedSuper[sgKey]
            return (
              <div key={sgKey} className="bg-white rounded-xl shadow">
                <div
                  className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedSuper((s) => ({ ...s, [sgKey]: !s[sgKey] }))}
                >
                  <div className="flex items-center gap-3">
                    {sgOpen ? (
                      <ChevronDown className="h-5 w-5 text-gray-600" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-600" />
                    )}
                    <div>
                      <div className="text-xl font-semibold text-gray-900">{sg.name}</div>
                      <div className="text-xs text-gray-500">{sg.groups.reduce((a, g) => a + g.subcategories.reduce((aa, s) => aa + s.markers.length, 0), 0)} markers</div>
                    </div>
                  </div>
                  <div className="w-48"><ScoreBar score={sg.score} /></div>
                </div>

                {sgOpen && (
                  <div className="px-5 pb-5 space-y-3">
                    {sg.groups.map((g) => {
                      const gKey = `${sg.name}::${g.level1Name}`
                      const gOpen = !!expandedSuperCat[gKey]
                      return (
                        <div key={gKey} className="rounded-lg border">
                          <div
                            className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
                            onClick={() => setExpandedSuperCat((s) => ({ ...s, [gKey]: !s[gKey] }))}
                          >
                            <div className="flex items-center gap-3">
                              {gOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                              <div>
                                <div className="font-medium text-gray-900">{g.level1Name}</div>
                                <div className="text-xs text-gray-500">{g.subcategories.reduce((a, s) => a + s.markers.length, 0)} markers</div>
                              </div>
                            </div>
                            <div className="w-40"><ScoreBar score={g.score} /></div>
                          </div>

                          {gOpen && (
                            <div className="px-4 pb-4 space-y-3">
                              {g.subcategories.map((sub) => {
                                const subKey = `${gKey}::${sub.name}`
                                const isSubOpen = !!expandedSub[subKey]
                                const filteredMarkers = sub.markers.filter(matchesQuery)
                                return (
                                  <div key={subKey} className="rounded-lg border">
                                    <div
                                      className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
                                      onClick={() => setExpandedSub((s) => ({ ...s, [subKey]: !s[subKey] }))}
                                    >
                                      <div className="flex items-center gap-3">
                                        {isSubOpen ? (
                                          <ChevronDown className="h-4 w-4 text-gray-500" />
                                        ) : (
                                          <ChevronRight className="h-4 w-4 text-gray-500" />
                                        )}
                                        <div>
                                          <div className="font-medium text-gray-900">{sub.name}</div>
                                          {sub.description && <div className="text-xs text-gray-500">{sub.description}</div>}
                                          <div className="text-xs text-gray-500">{sub.markers.length} markers</div>
                                        </div>
                                      </div>
                                      <div className="w-40"><ScoreBar score={sub.score} /></div>
                                    </div>

                                    {isSubOpen && (
                                      <div className="px-4 pb-4">
                                        <div className="space-y-3">
                                          {filteredMarkers.map((m) => {
                                            const statusChip = markerStatusChip(m.color, m.labConcentration, m.referenceRange)
                                            const biomarkerScore = biomarkerScoreChip(m.score, m.color)
                                            return (
                                              <div key={m.name} className="p-4 bg-gray-50 rounded-lg border">
                                                <div className="flex items-start justify-between mb-3">
                                                  <div className="flex items-center gap-3 flex-wrap">
                                                    <h4 className="font-medium text-gray-900">{m.name}</h4>
                                                    {statusChip && (
                                                      <span className={`text-xs px-2 py-1 rounded ${statusChip.className}`}>
                                                        {statusChip.text}
                                                      </span>
                                                    )}
                                                    <span className={`text-xs px-2 py-1 rounded font-semibold ${biomarkerScore.className}`} title={scoreBandLabel(m.score) || undefined}>
                                                      {biomarkerScore.text}
                                                    </span>
                                                  </div>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                                  <div>
                                                    <span className="font-medium text-gray-700">Lab Concentration:</span>
                                                    <div className="text-gray-900">{displayConcentration(m.labConcentration)}</div>
                                                  </div>
                                                  <div>
                                                    <span className="font-medium text-gray-700">Reference Range:</span>
                                                    <div className="text-gray-900">{m.referenceRange || "no data"}</div>
                                                  </div>
                                                </div>
                                              </div>
                                            )
                                          })}
                                          {filteredMarkers.length === 0 && (
                                            <div className="p-4 text-sm text-gray-500">No markers match your search.</div>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

          {supergroups.length === 0 && (
            <div className="text-center text-gray-500 py-8">No supergroups could be built from the current CSV.</div>
          )}
        </section>
      </div>
    </div>
  )
}

// =============================================================
// Small UI bits
// =============================================================
function Uploader({ title, hint, onFile }) {
  const [dragOver, setDragOver] = useState(false)
  return (
    <div className="rounded-xl border bg-white p-5 shadow">
      <div className="mb-1 text-sm font-medium text-gray-900">{title}</div>
      {hint && (
        <div className="mb-3 flex items-center gap-2 text-xs text-gray-600">
          <Info className="h-4 w-4" /> {hint}
        </div>
      )}
      <label
        className={`mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-10 text-sm transition ${
          dragOver ? "bg-gray-50" : "bg-white"
        }`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          const file = e.dataTransfer.files?.[0]
          if (file) onFile(file)
        }}
      >
        <Upload className="h-5 w-5" /> Drop CSV here or click to choose
        <input
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0] || null)}
        />
      </label>
    </div>
  )
}

function SummaryPill({ label, value, className = "" }) {
  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ${className}`}>
      <span className="font-semibold">{Number(value ?? 0).toLocaleString()}</span>
      <span className="opacity-90">{label}</span>
    </div>
  )
}

function DiagCard({ title, items, icon }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-900">
        <span className={`inline-block h-2 w-2 rounded-full ${icon === "warn" ? "bg-[#cf3616]" : "bg-sky-500"}`} />
        {title}
      </div>
      <div className="max-h-40 overflow-auto text-xs text-gray-600">
        {items.map((it) => (
          <div key={it} className="truncate">• {it}</div>
        ))}
      </div>
    </div>
  )
}
