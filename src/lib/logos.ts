/**
 * Where each company's logo comes from: a website whose icon is used, or a direct image URL where that icon is missing
 * or tiny. Keys are lower case, without "(…)" or a trailing "Canada".
 */
const SITES: Record<string, string> = {
  '1password': '1password.com', acceldata: 'acceldata.io', accenture: 'accenture.com', acuity: 'acuityinc.com', ada: 'ada.cx',
  'aim defence': 'aimdefence.com', alayacare: 'alayacare.com', 'alvarez & marsal': 'www.alvarezandmarsal.com', 'aerospace corporation': 'honeywell.com', amazon: 'amazon.com',
  amd: 'ir.amd.com', aon3d: 'aon3d.com', aptiv: 'aptiv.com', 'arctic wolf': 'arcticwolf.com', asana: 'asana.com',
  'astera labs': 'asteralabs.com', autodesk: 'autodesk.com', 'bain & company': 'bain.com', 'bank of america': 'bankofamerica.com',
  bdo: 'bdo.ca', 'birdseye security solutions': 'birdseyesecurity.com', 'black diamond group': 'blackdiamondgroup.com',
  'blackberry / qnx': 'https://www.blackberry.com/favicons/favicon-32-corporate.svg', bmo: 'bmo.com', 'boston consulting group': 'bcg.com', brave: 'brave.com',
  'brookfield asset management': 'brookfield.com', cae: 'cae.com', 'canada life + lime connect': 'canadalife.com',
  'capital de recherche tower': 'tower-research.com', 'capital one': 'capitalone.com', 'cclim - quantitative equity': 'cclgroup.com',
  cdpq: 'cdpq.com', celestica: 'celestica.com', chubb: 'chubb.com', cibc: 'cibc.com', ciena: 'ciena.com',
  'citadel / citadel securities': 'citadel.com', citi: 'citi.com', 'city of woodstock': 'cityofwoodstock.ca',
  'clarius mobile health': 'clarius.com', 'clearpath robotics / otto motors': 'clearpathrobotics.com', clio: 'clio.com', cn: 'cn.ca',
  cohere: 'cohere.com', 'connor, clark & lunn financial group': 'cclgroup.com', coveo: 'coveo.com',
  'cpp investments': 'cppinvestments.com', databricks: 'databricks.com', datadog: 'datadoghq.com', datavisor: 'datavisor.com',
  'decoda health': 'decodahealth.com', deloitte: 'deloitte.com', dfx5: 'dfx5.com', 'doane grant thornton': 'doanegrantthornton.ca',
  doordash: 'doordash.com', drw: 'drw.com', eaton: 'eaton.com', 'elk valley resources': 'evr.com', encepta: 'encepta.com',
  esentire: 'esentire.com', ey: 'ey.com', 'fti consulting': 'fticonsulting.com', garmin: 'garmin.com',
  'gastronomous technologies': 'gastronomous.ca', 'georgian partners growth': 'georgian.io', geotab: 'geotab.com', giro: 'giro.ca',
  'give and go': 'giveandgo.com', 'goldman sachs': 'goldmansachs.com', google: 'google.com', 'government of nova scotia': 'novascotia.ca',
  'hammond power solutions': 'hammondpowersolutions.com', helcim: 'helcim.com', 'hewlett packard enterprise': 'hpe.com',
  'honeywell aerospace': 'honeywell.com', hoopp: 'hoopp.com', 'horizon trading solutions': 'horizontrading.io', huawei: 'huawei.com',
  ibm: 'ibm.com', intercept: 'interceptgroup.com', 'igm financial': 'ig.ca', 'j.p. morgan': 'jpmorgan.com', 'john deere': 'shop.deere.com',
  'kawartha dairy': 'kawarthadairy.com', kearney: 'kearney.com', 'kepler communications': 'kepler.space', kinaxis: 'kinaxis.com',
  klick: 'klick.com', kpmg: 'careers.kpmg.ca', 'l.e.k. consulting': 'lek.com', l3harris: 'l3harris.com',
  'loblaw digital / loblaw companies': 'loblaw.ca', 'lockheed martin': 'https://www.lockheedmartin.com/apple-touch-icon.png', lyft: 'lyft.com',
  'magnet forensics': 'magnetforensics.com', 'marvell technology': 'marvell.com', 'mawer investment management': 'mawer.com',
  'mckinsey & company': 'mckinsey.com', mda: 'mda.space', mercer: 'mercer.com', 'meridian credit union': 'meridiancu.ca',
  microsoft: 'microsoft.com', mirego: 'mirego.com', 'morgan stanley': 'morganstanley.com', 'national bank': 'nbc.ca', nokia: 'nokia.com',
  nvidia: 'nvidia.com', 'oliver wyman': 'oliverwyman.com', omers: 'omers.com', 'ontario energy board': 'oeb.ca',
  "ontario teachers' pension plan": 'otpp.com', opg: 'opg.com', orennia: 'orennia.com', 'pason systems': 'pason.com',
  'pcl construction': 'pcl.com', 'people inc.': 'people.inc', 'perella weinberg partners': 'pwpartners.com',
  peripheral: 'https://peripheral.so/assets/logos/peripheral-monogram.svg', 'physical reasoning': 'physicalreasoning.ai', pinterest: 'pinterest.com', protiviti: 'protiviti.com', 'psp investments': 'https://www.investpsp.com/static/assets/images/icons/PSP-favicon.png',
  pwc: 'pwc.com', 'q-block computing': 'q-block.ca', qualcomm: 'careers.qualcomm.com', rbc: 'jobs.rbc.com',
  'rivian and volkswagen group technologies': 'rivianvw.tech', roblox: 'roblox.com', 'rockwell automation': 'rockwellautomation.com',
  'roland berger': 'rolandberger.com', 'royal bank of canada': 'jobs.rbc.com', rsm: 'rsmcanada.com', 'sanctuary ai': 'sanctuary.ai',
  saputo: 'saputo.com', 'schneider electric': 'se.com', scotiabank: 'scotiabank.com', shopify: 'shopify.com', shyftlabs: 'shyftlabs.io',
  sitime: 'sitime.com', slalom: 'slalom.com', 'sony interactive entertainment': 'playstation.com', soti: 'soti.net',
  'squarepoint capital': 'squarepoint-capital.com', stackadapt: 'stackadapt.com', 'standard aero': 'standardaero.com', steel: 'steel.dev',
  'strategy&': 'strategyand.pwc.com', stripe: 'stripe.com', 'sun life': 'sunlife.ca', sunoco: 'sunoco.com', superhuman: 'superhuman.com',
  survalent: 'survalent.com', synopsys: 'synopsys.com', 'td bank': 'td.com', 'td securities': 'tdsecurities.com',
  techinsights: 'library.techinsights.com', 'techo-bloc': 'techo-bloc.com', tecsys: 'tecsys.com', 'telus digital': 'telusdigital.com',
  tenstorrent: 'tenstorrent.com', tesla: 'tesla.com', 'themis intelligence': 'themisintelligence.ai',
  'tower research capital': 'tower-research.com', 'turner & townsend': 'turnerandtownsend.com', uber: 'uber.com', 'veeda ai': 'veeda.ai',
  waabi: 'waabi.ai', wealthsimple: 'wealthsimple.com', workday: 'workday.com', xsolla: 'xsolla.com', 'yotta labs': 'yottalabs.ai',
  'zurich insurance': 'zurich.com',
}

/** Names whose divisions share the parent's logo, such as "RBC Capital Markets". Generic words stay out of this list. */
const PARENTS = [
  'amazon', 'bdo', 'bmo', 'cibc', 'deloitte', 'ey', 'google', 'huawei', 'ibm', 'kpmg', 'l3harris', 'mda', 'mercer', 'microsoft',
  'national bank', 'nvidia', 'pwc', 'qualcomm', 'rbc', 'scotiabank', 'td bank',
]

const WHITE_LOGOS = new Set(['peripheral'])

/** Hosts that carry many employers, so their icon says nothing about the company. */
const SHARED_HOSTS =
  /(^|\.)(myworkdayjobs|myworkday|greenhouse|lever|ashbyhq|linkedin|indeed|glassdoor|oraclecloud|bamboohr|smartrecruiters|workable|ultipro|ukg|dayforcehcm|successfactors|sapsf|eightfold|recruitee|breezy|dover|fitzii|applytojobs?|comeet|careerpuck|hibob|tal|icims|jobvite|taleo|adp|paylocity|rippling|gem|teamtailor|personio|jazzhr|avature|phenompeople|simplify|github|google|notion|airtable|typeform|tally|forms|bit)\.[a-z.]+$/

export interface Logo {
  src: string
  /** False when the site was guessed from the apply link rather than looked up. */
  known: boolean
  /** The logo is white, so it needs a dark tile. */
  isWhite: boolean
}

const iconOf = (site: string) =>
  site.startsWith('https://')
    ? site
    : `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${site}&size=128`

export function logoFor(company: string, applyUrl: string | null): Logo | null {
  const name = company
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const parent = PARENTS.find((key) => name.startsWith(`${key} `))
  const key = [name, name.replace(/ canada$/, ''), parent].find((candidate) => candidate && Object.hasOwn(SITES, candidate))
  if (key) return { src: iconOf(SITES[key]), known: true, isWhite: WHITE_LOGOS.has(key) }

  if (!applyUrl) return null
  let host: string
  try {
    host = new URL(applyUrl).hostname
  } catch {
    return null
  }
  if (SHARED_HOSTS.test(host)) return null
  const labels = host.split('.')
  const isTwoPartSuffix = /^(co|com|gov|gc|org|net|ac|edu)$/.test(labels.at(-2) ?? '') && labels.at(-1)?.length === 2
  return { src: iconOf(labels.slice(isTwoPartSuffix ? -3 : -2).join('.')), known: false, isWhite: false }
}
