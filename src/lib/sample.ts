import { addDays, formatDayYear, formatTime } from './dates'
import { mergeRoles, parseLastRun, parseTab } from './parse'
import type { Category, RadarData } from './types'

const HEADER = [
  'Company', 'Role', 'Sub-Track', 'Location / Remote', 'Year Level', 'Term', 'Posted Date & Time (EST)',
  'Application Deadline', 'Compensation', 'Source', 'Apply Link', 'Date Added (EST)', 'Status', 'Notes',
]

const UPCOMING_HEADER = [
  'Company', 'Program / Role', 'Sub-Track', 'Location / Remote', 'Year Level', 'Target Term', 'Expected Open Window',
  'Last Year\'s Open Date', 'Careers / Program Link', 'Watch Status', 'Notes', '', '', '',
]

const FIRST = 'First-Year Priority'
const ALL = 'All Undergrad Years'
const SECOND = '2nd Year and Up'
const THIRD = 'Penultimate Year'

/** Company, role, sub-track, location, year, term, posted days ago, deadline in days (or text), pay, notes */
type Open = [string, string, string, string, string, string, number, number | string, string, string]
/** Company, role, sub-track, location, year, term, expected opening, notes */
type Upcoming = [string, string, string, string, string, string, string, string]

const OPEN: Record<Category, Open[]> = {
  SWE: [
    ['Northlane', 'Software Engineering Intern', 'Backend', 'Toronto, ON (Hybrid)', ALL, 'Summer 2027', 0, 5, '$42/hr', 'Works on the routing service, mostly Go and Postgres.\nOne online assessment, then two interviews.\nReferral not required.'],
    ['Fernwood Labs', 'First-Year Explorer Intern', 'Full Stack', 'Remote (Canada)', FIRST, 'Summer 2027', 1, 12, '$34/hr', 'Built for students finishing first year. No prior internship expected.\nInclude a link to one project, coursework counts.'],
    ['Tidewater Systems', 'Platform Engineering Intern', 'Infrastructure', 'Vancouver, BC', SECOND, 'Summer 2027', 2, 21, '$45/hr', 'Kubernetes or Terraform exposure is a plus.'],
    ['Quillstack', 'Frontend Intern', 'Web', 'Remote (US/Canada)', ALL, 'Winter/Summer 2027', 4, 'Rolling', '$38/hr', 'Reviews applications as they arrive, so earlier is better.'],
    ['Copperline', 'Mobile Developer Intern', 'iOS', 'Montréal, QC', SECOND, 'Summer 2027', 9, 33, '', 'French is an asset but not required.'],
    ['Mapleforge', 'Software Developer Co-op', 'Developer Tools', 'Waterloo, ON', ALL, 'Summer 2027', 16, 2, '$36/hr', 'Four or eight month terms.'],
    ['Brightkiln', 'Site Reliability Intern', 'Infrastructure', 'New York, NY', THIRD, 'Summer 2027', 38, -3, '$52/hr', 'Visa sponsorship available.'],
  ],
  Cybersecurity: [
    ['Holloway Security', 'Security Analyst Intern', 'SOC', 'Ottawa, ON', ALL, 'Summer 2027', 1, 7, '$31/hr', 'Shift rotation in the final month.\nMust be eligible for reliability clearance.'],
    ['Ironbark', 'Application Security Intern', 'AppSec', 'Remote (Canada)', SECOND, 'Summer 2027', 5, 18, '$40/hr', 'Capture-the-flag experience helps.'],
    ['Peregrine Trust', 'Cyber Risk Discovery Program', 'GRC', 'Toronto, ON', FIRST, 'Summer 2027', 3, 9, '', 'Two-week rotation across risk, identity and incident response.'],
  ],
  Consulting: [
    ['Alder & Finch', 'Business Analyst Intern', 'Strategy', 'Toronto, ON', THIRD, 'Summer 2027', 2, 4, '$1,650/week', 'Case interview in two rounds.\nTranscript and one-page resume needed.'],
    ['Meridian Row', 'Technology Consulting Intern', 'Digital', 'Calgary, AB (Hybrid)', ALL, 'Summer 2027', 6, 26, '$33/hr', ''],
    ['Stonebridge Advisory', 'First-Year Insight Week', 'Strategy', 'Montréal, QC', FIRST, 'Spring 2027', 0, 15, 'Travel covered', 'Five days in the office with a team project on the last day.'],
  ],
  'AI & Data': [
    ['Lattice Harbor', 'Machine Learning Intern', 'Applied ML', 'Toronto, ON', SECOND, 'Summer 2027', 0, 5, '$48/hr', 'Python and one deep learning framework.\nPublications not required.'],
    ['Seedling Analytics', 'Data Science Intern', 'Product Analytics', 'Remote (US/Canada)', ALL, 'Summer 2027', 3, 28, '$37/hr', 'SQL screen, then a short take-home.'],
    ['Copse Research', 'Undergraduate Research Intern', 'NLP', 'Edmonton, AB', ALL, 'Summer 2027', 11, 40, '$8,500 stipend', 'Supervisor match happens after the offer.'],
    ['Fernwood Labs', 'Data Engineering Intern', 'Pipelines', 'Remote (Canada)', SECOND, 'Fall 2027', 7, 'Rolling', '$39/hr', ''],
  ],
  Product: [
    ['Quillstack', 'Associate Product Manager Intern', 'Growth', 'San Francisco, CA', THIRD, 'Summer 2027', 1, 11, '$55/hr', 'Send a one-page teardown of a product you use every day.'],
    ['Parcel & Pine', 'Product Design Intern', 'UX', 'Vancouver, BC (Hybrid)', ALL, 'Summer 2027', 8, 21, '$35/hr', 'Portfolio required. Class projects are fine.'],
    ['Northlane', 'Product Operations Intern', 'Operations', 'Toronto, ON', ALL, 'Winter 2027', 13, 1, '', 'Starts in the second week of January.'],
  ],
  'Finance & Quant': [
    ['Kestrel Capital', 'Quantitative Trading Intern', 'Trading', 'New York, NY', THIRD, 'Summer 2027', 2, 7, '$5,200/week', 'Timed math test, then a full day of interviews.'],
    ['Harrow Street', 'First-Year Markets Program', 'Sales & Trading', 'Toronto, ON', FIRST, 'Summer 2027', 4, 19, '$32/hr', 'Leads to a second-year summer analyst interview.'],
    ['Bluewater Pension', 'Investment Analyst Intern', 'Public Equities', 'Toronto, ON', SECOND, 'Summer 2027', 20, 35, '$34/hr', ''],
  ],
  'Hardware & Embedded': [
    ['Solder Point', 'Embedded Firmware Intern', 'Firmware', 'Kitchener, ON', ALL, 'Summer 2027', 1, 14, '$35/hr', 'C or Rust on ARM boards. Bring something you have built to the interview.'],
    ['Arclight Robotics', 'Robotics Hardware Intern', 'Mechatronics', 'Boston, MA', SECOND, 'Summer 2027', 6, 28, '$44/hr', ''],
    ['Tidewater Systems', 'FPGA Design Intern', 'Digital Design', 'Vancouver, BC', THIRD, 'Fall 2027', 24, 'Rolling', '$46/hr', 'Verilog coursework is enough to apply.'],
  ],
}

const UPCOMING: Partial<Record<Category, Upcoming[]>> = {
  SWE: [
    ['Kitebridge', 'First-Year Engineering Program', 'Full Stack', 'Toronto, ON', FIRST, 'Summer 2027', 'January 2027', 'Opened in the second week of January last year.'],
    ['Larkspur', 'Software Engineering Intern', 'Backend', 'Remote (Canada)', ALL, 'Fall 2027', 'May 2027', ''],
  ],
  Cybersecurity: [['Ironbark', 'Red Team Intern', 'Offensive', 'Remote (Canada)', THIRD, 'Fall 2027', 'April 2027', 'Small cohort, usually two seats.']],
  Consulting: [['Alder & Finch', 'Sophomore Leadership Program', 'Strategy', 'Toronto, ON', SECOND, 'Summer 2027', 'February 2027', 'Expected after winter reading week.']],
  'AI & Data': [['Lattice Harbor', 'AI Residency for Undergraduates', 'Research', 'Montréal, QC', ALL, 'Fall 2027', 'March 2027', '']],
  'Finance & Quant': [['Kestrel Capital', 'Discover Trading Day', 'Trading', 'New York, NY', FIRST, 'Spring 2027', 'January 2027', 'One-day program with a mock trading game.']],
}

/** Made-up listings laid out like the sheet and read by the same parser as the live tabs. */
export function sampleRadar(): RadarData {
  const now = new Date()
  const day = (offset: number): string => formatDayYear(addDays(now, offset))
  const link = (company: string): string => `https://example.com/${company.toLowerCase().replace(/[^a-z]+/g, '-')}`

  const roles = Object.entries(OPEN).flatMap(([name, open]) => {
    const category = name as Category
    const openRows = open.map(([company, role, track, place, year, term, posted, due, pay, notes]) => [
      company, role, track, place, year, term, day(-posted), typeof due === 'number' ? day(due) : due,
      pay, 'Company site', link(company), day(-posted), 'Open', notes,
    ])
    const upcomingRows = (UPCOMING[category] ?? []).map(([company, role, track, place, year, term, opens, notes]) => [
      company, role, track, place, year, term, opens, 'Not publicly recorded', link(company), 'Watching', notes, '', '', '',
    ])
    return parseTab([['OPEN NOW'], HEADER, ...openRows, ['UPCOMING & EXPECTED (NOT OPEN YET)'], UPCOMING_HEADER, ...upcomingRows], category, now)
  })

  const ranAt = new Date(now.getTime() - 95 * 60_000)
  const lastRun = parseLastRun([[`${formatDayYear(ranAt)} ${formatTime(ranAt)}`]], now)
  return { roles: mergeRoles(roles), lastRun, failedTabs: [], fetchedAt: now }
}
