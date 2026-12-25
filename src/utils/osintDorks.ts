import type { EntityType, GraphNode, GraphProject, Language } from '../types/graph';

export interface DorkLink {
  id: string;
  label: string;
  query: string;
  url: string;
  source: string;
  kind: 'pivot' | 'dork';
  note?: string;
}

function googleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase();
}

export function buildEntityDorks(
  label: string,
  entityType: EntityType = 'evidence',
  lang: Language = 'ka',
  opts?: { emailSha256?: string }
): DorkLink[] {
  const rawTrimmed = label.trim();
  const clean = rawTrimmed.replace(/^@/, '');
  const quoted = `"${clean}"`;
  const ka = lang === 'ka';

  switch (entityType) {
    case 'person':
      return [
        {
          id: 'person-opencorp',
          label: ka ? 'OpenCorporates რეესტრი' : 'OpenCorporates Registry',
          query: clean,
          url: `https://opencorporates.com/officers?q=${encodeURIComponent(clean)}`,
          source: 'OpenCorporates',
          kind: 'pivot',
        },
        {
          id: 'person-github',
          label: ka ? 'GitHub მომხმარებლების ძიება' : 'GitHub User Search',
          query: clean,
          url: `https://github.com/search?q=${encodeURIComponent(clean)}&type=users`,
          source: 'GitHub',
          kind: 'pivot',
        },
        {
          id: 'person-archive',
          label: ka ? 'Archive.org (სტატიები / ჩანაწერები)' : 'Archive.org Mentions',
          query: clean,
          url: `https://archive.org/search?query=${encodeURIComponent(quoted)}`,
          source: 'Archive.org',
          kind: 'pivot',
        },
        {
          id: 'linkedin-xray',
          label: ka ? 'LinkedIn X-Ray პროფილის ძიება' : 'LinkedIn X-Ray Profile',
          query: `site:linkedin.com/in/ ${quoted}`,
          url: googleSearchUrl(`site:linkedin.com/in/ ${quoted}`),
          source: 'Google X-Ray',
          kind: 'dork',
        },
        {
          id: 'docs-pdf',
          label: ka ? 'საჯარო PDF / DOCX დოკუმენტები' : 'Public PDF / DOCX Mentions',
          query: `${quoted} (filetype:pdf OR filetype:docx OR filetype:xlsx)`,
          url: googleSearchUrl(`${quoted} (filetype:pdf OR filetype:docx OR filetype:xlsx)`),
          source: 'Google Dork',
          kind: 'dork',
        },
        {
          id: 'social-cross',
          label: ka ? 'სოციალურ ქსელებში ხსენებები' : 'Cross-Platform Social Mentions',
          query: `${quoted} (site:x.com OR site:facebook.com OR site:instagram.com OR site:t.me)`,
          url: googleSearchUrl(`${quoted} (site:x.com OR site:facebook.com OR site:instagram.com OR site:t.me)`),
          source: ka ? 'სოც. ძიება' : 'Social Search',
          kind: 'dork',
        },
      ];

    case 'organization':
      return [
        {
          id: 'org-opencorp',
          label: ka ? 'OpenCorporates კომპანიის ძიება' : 'OpenCorporates Company Lookup',
          query: clean,
          url: `https://opencorporates.com/companies?q=${encodeURIComponent(clean)}`,
          source: 'OpenCorporates',
          kind: 'pivot',
        },
        {
          id: 'org-shodan',
          label: ka ? 'Shodan ორგანიზაციის ძიება' : 'Shodan Org Assets',
          query: `org:"${clean}"`,
          url: `https://www.shodan.io/search?query=${encodeURIComponent(`org:"${clean}"`)}`,
          source: 'Shodan',
          kind: 'pivot',
        },
        {
          id: 'org-crtsh',
          label: ka ? 'crt.sh TLS სერტიფიკატები' : 'crt.sh Organization Certs',
          query: `https://crt.sh/?O=${clean}`,
          url: `https://crt.sh/?O=${encodeURIComponent(clean)}`,
          source: 'crt.sh',
          kind: 'pivot',
        },
        {
          id: 'org-archive',
          label: ka ? 'Archive.org დოკუმენტები' : 'Archive.org Records',
          query: clean,
          url: `https://archive.org/search?query=${encodeURIComponent(quoted)}`,
          source: 'Archive.org',
          kind: 'pivot',
        },
        {
          id: 'org-staff',
          label: ka ? 'LinkedIn თანამშრომლების X-Ray' : 'LinkedIn Employees X-Ray',
          query: `site:linkedin.com/in/ ${quoted}`,
          url: googleSearchUrl(`site:linkedin.com/in/ ${quoted}`),
          source: 'LinkedIn X-Ray',
          kind: 'dork',
        },
        {
          id: 'org-sec',
          label: ka ? 'საჯარო უსაფრთხოების / პოლიტიკის დოკუმენტები' : 'Public Security / Policy Docs',
          query: `${quoted} ("security.txt" OR "privacy policy" OR "terms" OR filetype:pdf)`,
          url: googleSearchUrl(`${quoted} ("security.txt" OR "privacy policy" OR "terms" OR filetype:pdf)`),
          source: 'Google Dork',
          kind: 'dork',
        },
      ];

    case 'domain': {
      const dom = normalizeDomain(clean);
      return [
        {
          id: 'dom-crtsh',
          label: ka ? 'სერტიფიკატების გამჭვირვალობა (crt.sh)' : 'Certificate Transparency (crt.sh)',
          query: `https://crt.sh/?q=%25.${dom}`,
          url: `https://crt.sh/?q=${encodeURIComponent(`%.${dom}`)}`,
          source: 'crt.sh',
          kind: 'pivot',
        },
        {
          id: 'dom-wayback',
          label: ka ? 'Archive.org / Wayback Machine' : 'Wayback Machine Archive',
          query: `https://web.archive.org/web/*/${dom}`,
          url: `https://web.archive.org/web/*/${encodeURIComponent(dom)}`,
          source: 'Archive.org',
          kind: 'pivot',
        },
        {
          id: 'dom-shodan',
          label: ka ? 'Shodan ჰოსტინგის ძიება' : 'Shodan Hostname Lookup',
          query: `hostname:${dom}`,
          url: `https://www.shodan.io/search?query=${encodeURIComponent(`hostname:${dom}`)}`,
          source: 'Shodan',
          kind: 'pivot',
        },
        {
          id: 'dom-vt',
          label: ka ? 'VirusTotal დომენის რეპუტაცია' : 'VirusTotal Domain Intel',
          query: `https://www.virustotal.com/gui/domain/${dom}`,
          url: `https://www.virustotal.com/gui/domain/${encodeURIComponent(dom)}`,
          source: 'VirusTotal',
          kind: 'pivot',
        },
        {
          id: 'dom-urlscan',
          label: ka ? 'urlscan.io პასიური სკანები' : 'urlscan.io Saved Scans',
          query: `domain:${dom}`,
          url: `https://urlscan.io/search/#domain%3A${encodeURIComponent(dom)}`,
          source: 'urlscan.io',
          kind: 'pivot',
        },
        {
          id: 'dom-rdap',
          label: ka ? 'RDAP / WHOIS ჩანაწერი' : 'RDAP / WHOIS Record',
          query: `https://rdap.org/domain/${dom}`,
          url: `https://rdap.org/domain/${encodeURIComponent(dom)}`,
          source: 'RDAP',
          kind: 'pivot',
        },
        {
          id: 'dom-subdomains',
          label: ka ? 'ინდექსირებული ქვედომენები' : 'Indexed Subdomains',
          query: `site:*.${dom} -www`,
          url: googleSearchUrl(`site:*.${dom} -www`),
          source: 'Google Dork',
          kind: 'dork',
        },
        {
          id: 'dom-files',
          label: ka ? 'დომენზე განთავსებული დოკუმენტები' : 'Exposed Documents on Domain',
          query: `site:${dom} (filetype:pdf OR filetype:xlsx OR filetype:csv OR filetype:txt)`,
          url: googleSearchUrl(`site:${dom} (filetype:pdf OR filetype:xlsx OR filetype:csv OR filetype:txt)`),
          source: 'Google Dork',
          kind: 'dork',
        },
      ];
    }

    case 'email': {
      const emailDomain = rawTrimmed.includes('@') ? normalizeDomain(rawTrimmed.split('@')[1] || '') : '';
      const gravatarUrl = opts?.emailSha256
        ? `https://gravatar.com/${opts.emailSha256}`
        : 'https://gravatar.com/';
      return [
        {
          id: 'email-hibp',
          label: ka ? 'HaveIBeenPwned გაჟონვის შემოწმება' : 'HaveIBeenPwned Breach Check',
          query: `https://haveibeenpwned.com/`,
          url: 'https://haveibeenpwned.com/',
          source: 'HIBP',
          kind: 'pivot',
          note: ka
            ? 'ჩასვით ელფოსტა HIBP-ზე გაჟონვის მეტადატის შესამოწმებლად (პაროლებს ნუ გამოიყენებთ).'
            : 'Paste the email into HIBP to check historical breach metadata only.',
        },
        {
          id: 'email-gravatar',
          label: ka
            ? opts?.emailSha256
              ? 'Gravatar პროფილი (SHA-256 ჰეში)'
              : 'Gravatar პროფილის შემოწმება'
            : opts?.emailSha256
            ? 'Gravatar Profile (SHA-256)'
            : 'Gravatar Lookup Hint',
          query: opts?.emailSha256 || rawTrimmed,
          url: gravatarUrl,
          source: 'Gravatar',
          kind: 'pivot',
          note: opts?.emailSha256
            ? `SHA-256: ${opts.emailSha256.slice(0, 16)}…`
            : ka
            ? 'ელფოსტის SHA-256/MD5 ჰეშით მოწმდება საჯარო ავატარი.'
            : 'Check public avatar existence via SHA-256/MD5 email hash.',
        },
        {
          id: 'email-epieos',
          label: ka ? 'Epieos პასიური ელფოსტის პროფილი' : 'Epieos Passive Email Lookup',
          query: rawTrimmed,
          url: 'https://epieos.com/',
          source: 'Epieos',
          kind: 'pivot',
          note: ka ? 'გადაამოწმეთ საჯარო Google / Skype / სერვისების კვალი.' : 'Checks public Google / service account hints without alerting target.',
        },
        ...(emailDomain
          ? [
              {
                id: 'email-domain-vt',
                label: ka ? `დომენის შემოწმება (${emailDomain})` : `Domain Intel (${emailDomain})`,
                query: `https://www.virustotal.com/gui/domain/${emailDomain}`,
                url: `https://www.virustotal.com/gui/domain/${encodeURIComponent(emailDomain)}`,
                source: 'VirusTotal',
                kind: 'pivot' as const,
              },
            ]
          : []),
        {
          id: 'email-exact',
          label: ka ? 'ზუსტი საჯარო ხსენებები' : 'Exact Public Mentions',
          query: `"${rawTrimmed}"`,
          url: googleSearchUrl(`"${rawTrimmed}"`),
          source: 'Google',
          kind: 'dork',
        },
        {
          id: 'email-pastes',
          label: ka ? 'კოდისა და Paste არქივების ძიება' : 'Code & Paste Index Search',
          query: `"${rawTrimmed}" (site:github.com OR site:gitlab.com OR site:pastebin.com)`,
          url: googleSearchUrl(`"${rawTrimmed}" (site:github.com OR site:gitlab.com OR site:pastebin.com)`),
          source: ka ? 'რეპო Dork' : 'Paste / Repo Dork',
          kind: 'dork',
        },
      ];
    }

    case 'ip':
      return [
        {
          id: 'ip-shodan',
          label: ka ? 'Shodan პასიური ჰოსტის ჩანაწერი' : 'Shodan Passive Host Record',
          query: `https://www.shodan.io/host/${clean}`,
          url: `https://www.shodan.io/host/${encodeURIComponent(clean)}`,
          source: 'Shodan',
          kind: 'pivot',
        },
        {
          id: 'ip-vt',
          label: ka ? 'VirusTotal IP რეპუტაცია' : 'VirusTotal IP Intelligence',
          query: `https://www.virustotal.com/gui/ip-address/${clean}`,
          url: `https://www.virustotal.com/gui/ip-address/${encodeURIComponent(clean)}`,
          source: 'VirusTotal',
          kind: 'pivot',
        },
        {
          id: 'ip-censys',
          label: ka ? 'Censys ჰოსტის პროფილი' : 'Censys Host Profile',
          query: `https://search.censys.io/hosts/${clean}`,
          url: `https://search.censys.io/hosts/${encodeURIComponent(clean)}`,
          source: 'Censys',
          kind: 'pivot',
        },
        {
          id: 'ip-abuse',
          label: ka ? 'AbuseIPDB რეპუტაციის შემოწმება' : 'AbuseIPDB Reputation',
          query: `https://www.abuseipdb.com/check/${clean}`,
          url: `https://www.abuseipdb.com/check/${encodeURIComponent(clean)}`,
          source: 'AbuseIPDB',
          kind: 'pivot',
        },
        {
          id: 'ip-bgptools',
          label: ka ? 'BGP / ASN მარშრუტიზაციის ძიება' : 'BGP / ASN Routing Lookup',
          query: `https://bgp.tools/prefix/${clean}`,
          url: `https://bgp.tools/prefix/${encodeURIComponent(clean)}`,
          source: 'BGP.tools',
          kind: 'pivot',
        },
        {
          id: 'ip-rdap',
          label: ka ? 'RDAP მფლობელობის ჩანაწერი' : 'RDAP Allocation Record',
          query: `https://rdap.org/ip/${clean}`,
          url: `https://rdap.org/ip/${encodeURIComponent(clean)}`,
          source: 'RDAP',
          kind: 'pivot',
        },
        {
          id: 'ip-mentions',
          label: ka ? 'საფრთხეების ანგარიშებში ხსენებები' : 'Open Threat Report Mentions',
          query: `"${clean}" (threat OR malware OR abuse OR whois)`,
          url: googleSearchUrl(`"${clean}" (threat OR malware OR abuse OR whois)`),
          source: 'Google Dork',
          kind: 'dork',
        },
      ];

    case 'social':
      return [
        {
          id: 'soc-gh',
          label: ka ? 'GitHub პროფილის შემოწმება' : 'GitHub Profile',
          query: `https://github.com/${clean}`,
          url: `https://github.com/${encodeURIComponent(clean)}`,
          source: 'GitHub',
          kind: 'pivot',
        },
        {
          id: 'soc-x',
          label: ka ? 'X (Twitter) პროფილი' : 'X / Twitter Handle',
          query: `https://x.com/${clean}`,
          url: `https://x.com/${encodeURIComponent(clean)}`,
          source: 'X',
          kind: 'pivot',
        },
        {
          id: 'soc-reddit',
          label: ka ? 'Reddit მომხმარებლის არქივი' : 'Reddit User Profile',
          query: `https://www.reddit.com/user/${clean}`,
          url: `https://www.reddit.com/user/${encodeURIComponent(clean)}`,
          source: 'Reddit',
          kind: 'pivot',
        },
        {
          id: 'soc-all',
          label: ka ? 'სახელის ძიება სხვადასხვა პლატფორმაზე' : 'Cross-Network Handle Pivot',
          query: `"${clean}" (site:github.com OR site:x.com OR site:reddit.com OR site:t.me OR site:instagram.com)`,
          url: googleSearchUrl(`"${clean}" (site:github.com OR site:x.com OR site:reddit.com OR site:t.me OR site:instagram.com)`),
          source: ka ? 'მომხმარებლის ძიება' : 'Username Pivot',
          kind: 'dork',
        },
        {
          id: 'soc-forums',
          label: ka ? 'ფორუმებსა და ბლოგებზე კვალი' : 'Forum & Blog Reuse',
          query: `"${clean}" -site:facebook.com -site:instagram.com`,
          url: googleSearchUrl(`"${clean}" -site:facebook.com -site:instagram.com`),
          source: 'Google Dork',
          kind: 'dork',
        },
      ];

    case 'phone': {
      const digitsOnly = clean.replace(/[^0-9]/g, '');
      return [
        ...(digitsOnly
          ? [
              {
                id: 'phone-wa',
                label: ka ? 'WhatsApp ბმულის მითითება (wa.me)' : 'WhatsApp Link Hint (wa.me)',
                query: `https://wa.me/${digitsOnly}`,
                url: `https://wa.me/${digitsOnly}`,
                source: 'WhatsApp',
                kind: 'pivot' as const,
                note: ka ? 'ნუ მისწერთ — გამოიყენეთ მხოლოდ პასიური დაკვირვება.' : 'Do not message target — observe public profile hints only.',
              },
              {
                id: 'phone-tg',
                label: ka ? 'Telegram ბმული (t.me)' : 'Telegram Link Hint (t.me)',
                query: `https://t.me/+${digitsOnly}`,
                url: `https://t.me/+${digitsOnly}`,
                source: 'Telegram',
                kind: 'pivot' as const,
              },
            ]
          : []),
        {
          id: 'phone-exact',
          label: ka ? 'ნომრის ზუსტი ხსენებები' : 'Exact Number Mentions',
          query: `"${clean}" OR "${clean.replace(/[^0-9+]/g, '')}"`,
          url: googleSearchUrl(`"${clean}" OR "${clean.replace(/[^0-9+]/g, '')}"`),
          source: 'Google Dork',
          kind: 'dork',
        },
        {
          id: 'phone-msg',
          label: ka ? 'მესენჯერები და დირექტორიები' : 'Messaging & Directory Traces',
          query: `"${clean}" (site:t.me OR site:wa.me OR site:facebook.com)`,
          url: googleSearchUrl(`"${clean}" (site:t.me OR site:wa.me OR site:facebook.com)`),
          source: ka ? 'დირექტორიის ძიება' : 'Directory Pivot',
          kind: 'dork',
        },
      ];
    }

    case 'location':
      return [
        {
          id: 'loc-maps',
          label: ka ? 'Google Maps სატელიტი / ქუჩის ხედი' : 'Google Maps Satellite / Street',
          query: `https://www.google.com/maps/search/?api=1&query=${clean}`,
          url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`,
          source: 'Google Maps',
          kind: 'pivot',
        },
        {
          id: 'loc-osm',
          label: ka ? 'OpenStreetMap ძიება' : 'OpenStreetMap Lookup',
          query: `https://www.openstreetmap.org/search?query=${clean}`,
          url: `https://www.openstreetmap.org/search?query=${encodeURIComponent(clean)}`,
          source: 'OSM',
          kind: 'pivot',
        },
        {
          id: 'loc-reg',
          label: ka ? 'მისამართზე რეგისტრირებული კომპანიები' : 'Businesses Registered at Address',
          query: `${quoted} ("LLC" OR "Ltd" OR "Inc" OR "შპს" OR "office")`,
          url: googleSearchUrl(`${quoted} ("LLC" OR "Ltd" OR "Inc" OR "შპს" OR "office")`),
          source: ka ? 'მისამართის ძიება' : 'Address Pivot',
          kind: 'dork',
        },
      ];

    case 'crypto': {
      const token = clean.split(/[\s/]+/)[0] || clean;
      return [
        {
          id: 'crypto-blockchair',
          label: ka ? 'Blockchair მულტი-ქსელური ძიება' : 'Blockchair Multi-Chain Search',
          query: `https://blockchair.com/search?q=${token}`,
          url: `https://blockchair.com/search?q=${encodeURIComponent(token)}`,
          source: 'Blockchair',
          kind: 'pivot',
        },
        ...(token.startsWith('0x')
          ? [
              {
                id: 'crypto-etherscan',
                label: ka ? 'Etherscan მისამართის პროფილი' : 'Etherscan Address Explorer',
                query: `https://etherscan.io/address/${token}`,
                url: `https://etherscan.io/address/${encodeURIComponent(token)}`,
                source: 'Etherscan',
                kind: 'pivot' as const,
              },
            ]
          : []),
        ...(token.startsWith('bc1') || /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(token)
          ? [
              {
                id: 'crypto-mempool',
                label: ka ? 'Mempool.space BTC ექსპლორერი' : 'Mempool.space BTC Explorer',
                query: `https://mempool.space/address/${token}`,
                url: `https://mempool.space/address/${encodeURIComponent(token)}`,
                source: 'Mempool',
                kind: 'pivot' as const,
              },
            ]
          : []),
        {
          id: 'crypto-chainabuse',
          label: ka ? 'Chainabuse საჩივრების ბაზა' : 'Chainabuse Reports Check',
          query: `https://www.chainabuse.com/address/${token}`,
          url: `https://www.chainabuse.com/address/${encodeURIComponent(token)}`,
          source: 'Chainabuse',
          kind: 'pivot',
        },
        {
          id: 'crypto-mentions',
          label: ka ? 'მისამართის / IBAN-ის საჯარო ხსენებები' : 'Public Address / IBAN Mentions',
          query: `${quoted} (ransom OR scam OR donation OR explorer OR bank)`,
          url: googleSearchUrl(`${quoted} (ransom OR scam OR donation OR explorer OR bank)`),
          source: ka ? 'ბლოკჩეინ Dork' : 'Blockchain / Fin Dork',
          kind: 'dork',
        },
      ];
    }

    case 'evidence':
    default:
      return [
        {
          id: 'ev-archive',
          label: ka ? 'Archive.org წყაროს ძიება' : 'Archive.org Search',
          query: clean,
          url: `https://archive.org/search?query=${encodeURIComponent(quoted)}`,
          source: 'Archive.org',
          kind: 'pivot',
        },
        {
          id: 'ev-exact',
          label: ka ? 'ზუსტი ფრაზის გადამოწმება ვებში' : 'Exact Phrase Web Corroboration',
          query: quoted,
          url: googleSearchUrl(quoted),
          source: 'Google',
          kind: 'dork',
        },
        {
          id: 'ev-pdf',
          label: ka ? 'დაარქივებული ანგარიშები და PDF-ები' : 'Archived Reports & Documents',
          query: `${quoted} filetype:pdf`,
          url: googleSearchUrl(`${quoted} filetype:pdf`),
          source: 'Google Dork',
          kind: 'dork',
        },
      ];
  }
}

export function buildOfflineExposureHints(
  label: string,
  entityType: EntityType = 'evidence',
  lang: Language = 'ka'
) {
  const ka = lang === 'ka';

  const hintsByTypeKa: Record<EntityType, Array<{ title: string; category: string; rationale: string; passiveMethod: string }>> = {
    person: [
      { title: 'კორპორატიული როლების გადამოწმება', category: 'საჯარო რეესტრი', rationale: 'გადაამოწმეთ დირექტორის ან მეწილის სტატუსი სახელთან კავშირში.', passiveMethod: 'მოძებნეთ ეროვნულ სამეწარმეო რეესტრებსა და OpenCorporates-ში.' },
      { title: 'სახელებისა და ავატარების დამთხვევა', category: 'SOCMINT', rationale: 'ერთნაირი ფსევდონიმები და ფოტოები აკავშირებს სხვადასხვა პლატფორმას.', passiveMethod: 'გამოიყენეთ Google X-Ray ძიება და უკუ-გამოსახულების ძიება.' },
      { title: 'საჯარო დოკუმენტების მეტადატა', category: 'DOCINT', rationale: 'ავტორის მიერ გამოქვეყნებული PDF ფაილები ხშირად შეიცავს მომხმარებლის სახელს.', passiveMethod: 'შეამოწმეთ საჯარო PDF ფაილები filetype:pdf ოპერატორით.' },
    ],
    organization: [
      { title: 'მფლობელობის სტრუქტურა და რეესტრი', category: 'FININT', rationale: 'დაადგინეთ ბენეფიციარი მფლობელები, შვილობილი კომპანიები და ისტორიული სახელები.', passiveMethod: 'შეამოწმეთ საჯარო კორპორატიული რეესტრები და ფინანსური ანგარიშები.' },
      { title: 'ASN და IP დიაპაზონების იდენტიფიკაცია', category: 'TECHINT', rationale: 'განსაზღვრეთ კომპანიაზე რეგისტრირებული საჯარო IP ბლოკები.', passiveMethod: 'პასიურად შეამოწმეთ BGP.tools და RIPE/ARIN RDAP ბაზები.' },
      { title: 'ტექნოლოგიური სტეკის სიგნალები', category: 'SOCMINT', rationale: 'ვაკანსიები და ღია რეპოზიტორიები ავლენს ღრუბლოვან სერვისებს.', passiveMethod: 'დაათვალიერეთ საჯარო ვაკანსიები და ოფიციალური GitHub ორგანიზაცია.' },
    ],
    domain: [
      { title: 'სერტიფიკატების გამჭვირვალობის ლოგები', category: 'პასიური DNS', rationale: 'აღმოაჩინეთ ისტორიული და შიდა ქვედომენები აქტიური სკანირების გარეშე.', passiveMethod: 'გამოიყენეთ crt.sh ან Censys-ის პასიური CT არქივები.' },
      { title: 'ისტორიული WHOIS და ვებ-არქივი', category: 'DNSINT', rationale: 'წინა რეგისტრატორები და Wayback ჩანაწერები ავლენს ადრეულ მფლობელებს.', passiveMethod: 'შეამოწმეთ RDAP ისტორია და Wayback Machine-ის სნეპშოტები.' },
      { title: 'MX და SPF/DMARC ჩანაწერები', category: 'ფოსტის ინფრა', rationale: 'აჩვენებს გამოყენებულ საფოსტო სერვისებს და დაკავშირებულ დომენებს.', passiveMethod: 'პასიური DNS TXT/MX ჩანაწერების ნახვა საჯარო რეზოლვერებით.' },
    ],
    email: [
      { title: 'გაჟონვის მეტადატის შემოწმება', category: 'Cred OSINT', rationale: 'დაადგინეთ, ფიგურირებდა თუ არა მისამართი ძველ მესამე მხარის ინციდენტებში.', passiveMethod: 'გამოიყენეთ HaveIBeenPwned (არ გამოიყენოთ გაჟონილი პაროლები).' },
      { title: 'კოდის კომიტები და Gravatar კვალი', category: 'DEVINT', rationale: 'Git კომიტები ხშირად აკავშირებს ელფოსტას რეალურ პროფილთან.', passiveMethod: 'მოძებნეთ საჯარო GitHub კომიტებში და Gravatar ჰეშით.' },
    ],
    ip: [
      { title: 'Shodan / Censys პასიური პროფილი', category: 'ინფრა OSINT', rationale: 'ნახეთ ინდექსირებული პორტები და TLS სერტიფიკატები პაკეტების გაგზავნის გარეშე.', passiveMethod: 'შეამოწმეთ Shodan, Censys და VirusTotal-ის პასიური ჩანაწერები.' },
      { title: 'ASN და ჰოსტინგ პროვაიდერი', category: 'ქსელური OSINT', rationale: 'გაარკვიეთ, ჰოსტი დგას CDN-ის უკან თუ გამოყოფილ სერვერზე.', passiveMethod: 'შეამოწმეთ RIPE/ARIN RDAP და BGP პრეფიქსები.' },
    ],
    social: [
      { title: 'ფსევდონიმის გამოყენება პლატფორმებზე', category: 'SOCMINT', rationale: 'ერთი და იგივე სახელი აკავშირებს ფორუმებს, GitHub-სა და მესენჯერებს.', passiveMethod: 'გაუშვით ზუსტი დამთხვევის Dork-ები სხვადასხვა დომენზე.' },
      { title: 'პოსტების დროითი ზონა და აქტივობა', category: 'ქცევითი ანალიზი', rationale: 'საჯარო პოსტების UTC დრო მიუთითებს აქტიურ საათებსა და რეგიონზე.', passiveMethod: 'გააანალიზეთ არქივირებული პოსტების გამოქვეყნების დროები.' },
    ],
    phone: [
      { title: 'ოპერატორის და ქვეყნის პრეფიქსი', category: 'TELINT', rationale: 'დაადგინეთ თავდაპირველი ოპერატორი და VoIP/მობილური ტიპი.', passiveMethod: 'გამოიყენეთ ნუმერაციის გეგმის პასიური ცნობარები (ნუ დარეკავთ ნომერზე).' },
      { title: 'საჯარო განცხადებები და რეესტრები', category: 'ვებ OSINT', rationale: 'ნომრები ხშირად გვხვდება ბიზნეს-დირექტორიებსა და PDF ფაილებში.', passiveMethod: 'მოძებნეთ ნომრის სხვადასხვა ფორმატი ბრჭყალებში.' },
    ],
    location: [
      { title: 'ისტორიული სატელიტური სურათები', category: 'GEOINT', rationale: 'შეადარეთ სხვადასხვა წლის რუკები შენობის და აბრების ცვლილებისთვის.', passiveMethod: 'გამოიყენეთ Google Maps, OpenStreetMap და ქუჩის ხედის არქივი.' },
      { title: 'მისამართზე რეგისტრირებული სუბიექტები', category: 'რეესტრი', rationale: 'ფიქტიური კომპანიები ხშირად იზიარებენ ერთსა და იმავე ვირტუალურ ოფისს.', passiveMethod: 'მოძებნეთ ზუსტი მისამართი ბიზნეს-რეესტრებში.' },
    ],
    crypto: [
      { title: 'ბლოკჩეინ კლასტერები და ტრანზაქციები', category: 'Chain OSINT', rationale: 'დაადგინეთ კავშირი რეგულირებად ბირჟებთან ან ცნობილ მისამართებთან.', passiveMethod: 'გამოიყენეთ საჯარო ბლოკ-ექსპლორერები (Blockchair, Etherscan).' },
      { title: 'საფულის ხსენებები ვებში', category: 'ვებ OSINT', rationale: 'ფორუმები და GitHub ფაილები ხშირად აკავშირებს საფულეს ფსევდონიმთან.', passiveMethod: 'მოძებნეთ სრული მისამართი ბრჭყალებში საძიებო სისტემით.' },
    ],
    evidence: [
      { title: 'წყაროსა და დროის დაარქივება', category: 'ვერიფიკაცია', rationale: 'შეინახეთ ბმულები და სნეპშოტები მასალის წაშლამდე ან შეცვლამდე.', passiveMethod: 'შექმენით Wayback Machine ასლი და დააფიქსირეთ UTC დრო.' },
      { title: 'მრავალწყაროიანი გადამოწმება', category: 'ანალიზი', rationale: 'ერთ წყაროზე დაფუძნებული ცნობა უნდა დარჩეს საშუალო/დაბალ სანდოობაზე.', passiveMethod: 'შეადარეთ ინფორმაცია დამოუკიდებელ პირველად რეესტრს.' },
    ],
  };

  const hintsByTypeEn: Record<EntityType, Array<{ title: string; category: string; rationale: string; passiveMethod: string }>> = {
    person: [
      { title: 'Corporate Officer Cross-Check', category: 'Public Registry', rationale: 'Verify director/shareholder roles linked to the name.', passiveMethod: 'Search national business registries and OpenCorporates.' },
      { title: 'Username & Avatar Reuse', category: 'SOCMINT', rationale: 'Correlate handles and profile images across platforms.', passiveMethod: 'Run passive Google X-Ray queries and reverse-image lookups.' },
      { title: 'Public Document Metadata', category: 'DOCINT', rationale: 'PDFs authored by subjects often reveal software/usernames.', passiveMethod: 'Inspect public PDF author fields using filetype:pdf dorks.' },
    ],
    organization: [
      { title: 'Corporate Ownership & Filings', category: 'FININT', rationale: 'Identify parent holdings, UBOs, and historical name changes.', passiveMethod: 'Check public corporate registries, SEC/EDGAR, or local trade portals.' },
      { title: 'ASN & Netblock Enumeration', category: 'TECHINT', rationale: 'Map public IP allocations registered to the company.', passiveMethod: 'Query BGP.tools, ARIN/RIPE RDAP databases passively.' },
      { title: 'Employee Tech Stack Signals', category: 'SOCMINT', rationale: 'Job posts & developer repos reveal cloud providers and tools.', passiveMethod: 'Review public job listings and official GitHub org repositories.' },
    ],
    domain: [
      { title: 'Certificate Transparency Logs', category: 'Passive DNS', rationale: 'Discover historical and internal-facing subdomains without probing.', passiveMethod: 'Query crt.sh or Censys passive CT archives.' },
      { title: 'Historical WHOIS & Archive', category: 'DNSINT', rationale: 'Previous registrars or Wayback snapshots reveal earlier owners.', passiveMethod: 'Check RDAP history and Wayback Machine timestamps.' },
      { title: 'MX & SPF/DMARC Records', category: 'Mail Infra', rationale: 'Reveals third-party mail providers and linked domain includes.', passiveMethod: 'Passive DNS TXT/MX record lookup via public resolvers.' },
    ],
    email: [
      { title: 'Breach Exposure Metadata Check', category: 'Cred OSINT', rationale: 'Assess whether the address appeared in historical third-party breaches.', passiveMethod: 'Check HaveIBeenPwned or breach metadata catalogs (never use leaked credentials).' },
      { title: 'Commit & Gravatar Attribution', category: 'DEVINT', rationale: 'Git commits and Gravatar hashes often tie emails to real identities.', passiveMethod: 'Search public GitHub commits and SHA-256/MD5 Gravatar existence.' },
    ],
    ip: [
      { title: 'Passive Shodan / Censys Snapshot', category: 'Infra OSINT', rationale: 'View indexed open ports, TLS certs, and banners without sending packets.', passiveMethod: 'Inspect Shodan, Censys, and VirusTotal passive host profiles.' },
      { title: 'ASN & Hosting Provider Ownership', category: 'Network OSINT', rationale: 'Determine if host sits behind CDN, VPN exit, or dedicated VPS.', passiveMethod: 'Check RIPE/ARIN RDAP and BGP prefix announcements.' },
    ],
    social: [
      { title: 'Handle Reuse Across Platforms', category: 'SOCMINT', rationale: 'Consistent handles link accounts across forums, GitHub, and messaging.', passiveMethod: 'Run exact-match dorks across developer, forum, and social domains.' },
      { title: 'Posting Cadence & Timezone Hints', category: 'Behavioral', rationale: 'Public post timestamps help estimate active working hours/UTC offset.', passiveMethod: 'Analyze public post UTC timestamps from archived/live feeds.' },
    ],
    phone: [
      { title: 'Carrier & Country Prefix Analysis', category: 'TELINT', rationale: 'Identify original carrier, VoIP vs. mobile allocation, and region.', passiveMethod: 'Use passive numbering-plan lookups (never call or message target).' },
      { title: 'Public Classifieds & Registry Mentions', category: 'Web OSINT', rationale: 'Phone numbers often appear in public business listings or PDFs.', passiveMethod: 'Search formatted variations (+country, dashes, spaces) in quotes.' },
    ],
    location: [
      { title: 'Multi-Source Imagery Chronology', category: 'GEOINT', rationale: 'Compare historical satellite/street views for construction or signage.', passiveMethod: 'Cross-check Google Maps, OpenStreetMap, and historical imagery.' },
      { title: 'Registered Entities at Coordinates', category: 'Registry', rationale: 'Shell companies frequently share registered virtual-office addresses.', passiveMethod: 'Search exact street address against business registration databases.' },
    ],
    crypto: [
      { title: 'On-Chain Cluster & Counterparty Flow', category: 'Chain OSINT', rationale: 'Trace deposits to KYC-regulated exchanges or known bridges.', passiveMethod: 'Inspect public block explorers (Blockchair, Etherscan) and labels.' },
      { title: 'Off-Chain Address Mentions', category: 'Web OSINT', rationale: 'Forum posts or GitHub readmes often link addresses to aliases.', passiveMethod: 'Search full wallet string in quotes across indexed public forums.' },
    ],
    evidence: [
      { title: 'Timestamp & Source Preservation', category: 'Verification', rationale: 'Ensure URLs and screenshots are archived before content is edited/deleted.', passiveMethod: 'Save Wayback Machine snapshot and record SHA-256 hash + UTC time.' },
      { title: 'Cross-Source Corroboration', category: 'Analysis', rationale: 'Single-source claims should remain Low/Medium confidence until corroborated.', passiveMethod: 'Triangulate claim against an independent primary registry or archive.' },
    ],
  };

  const map = ka ? hintsByTypeKa : hintsByTypeEn;

  return {
    summary: ka
      ? `ოფლაინ პასიური OSINT მეთოდოლოგია ობიექტისთვის „${label}“ (${entityType}). AI-ზე დაფუძნებული ღრმა ანალიზისთვის საჭიროა Gemini API კავშირი.`
      : `Offline passive OSINT methodology checklist for ${label} (${entityType}). Connect a Gemini API key for entity-specific AI analysis.`,
    checks: map[entityType] || map.evidence,
  };
}

export function runOfflinePatternExtractor(rawText: string) {
  const entities: Array<{
    id: string;
    label: string;
    type: EntityType;
    confidence: 'Low';
    verificationStatus: 'Unverified';
    subtitle?: string;
    notes?: string;
  }> = [];
  const seen = new Set<string>();

  const add = (label: string, type: EntityType, subtitle: string) => {
    const key = `${type}:${label.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    entities.push({
      id: `off_${entities.length + 1}`,
      label,
      type,
      confidence: 'Low',
      verificationStatus: 'Unverified',
      subtitle,
      notes: 'Extracted automatically (Unverified) — review before confirming.',
    });
  };

  for (const m of rawText.matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)) {
    add(m[0], 'email', 'Email');
  }
  for (const m of rawText.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) {
    add(m[0], 'ip', 'IPv4 Address');
  }
  for (const m of rawText.matchAll(/(?:https?:\/\/)?([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)/g)) {
    const dom = m[1].toLowerCase();
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(dom) && !rawText.includes(`@${dom}`)) {
      add(dom, 'domain', 'Domain');
    }
  }
  for (const m of rawText.matchAll(/(?:^|\s)(@[a-zA-Z0-9_]{3,30})/g)) {
    add(m[1], 'social', 'Social Handle');
  }
  for (const m of rawText.matchAll(/\b(?:0x[a-fA-F0-9]{20,42}|bc1[a-zA-HJ-NP-Z0-9]{20,60}|[A-Z]{2}\d{2}[A-Z0-9]{10,28})\b/g)) {
    add(m[0], 'crypto', 'Wallet / IBAN');
  }
  for (const m of rawText.matchAll(/\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{2,4}[\s-]?\d{2,4}/g)) {
    add(m[0].trim(), 'phone', 'Phone Number');
  }

  const relationships: Array<{ source: string; target: string; relation: string }> = [];
  if (entities.length >= 2) {
    const anchor = entities[0];
    for (let i = 1; i < entities.length; i++) {
      relationships.push({
        source: anchor.id,
        target: entities[i].id,
        relation: 'mentioned_with',
      });
    }
  }

  return { entities, relationships };
}

export function buildOfflineReportSummary(project: GraphProject, lang: Language = 'ka'): string {
  const ka = lang === 'ka';
  const highNodes = project.nodes.filter((n) => n.confidence === 'High');
  const otherNodes = project.nodes.filter((n) => n.confidence !== 'High');
  const nodeMap = new Map<string, GraphNode>(project.nodes.map((n) => [n.id, n]));

  if (ka) {
    return `# ${project.title || 'Kvali...Graph გამოძიების ანგარიში'}

*გენერირებულია ოფლაინ სტრუქტურული შეჯამებით (ცოცხალი AI მიუწვდომელია)*

## მოკლე რეზიუმე
მოცემული გამოძიების საქმე მოიცავს **${project.nodes.length} ელემენტს** და **${project.edges.length} დოკუმენტირებულ კავშირს**. ${project.description || ''}

## ცენტრალური ელემენტები და ძირითადი მიგნებები
${project.nodes
  .filter((n) => n.shape !== 'group')
  .slice(0, 15)
  .map((n) => `- **${n.label}** (${n.entityType || 'ელემენტი'}, სანდოობა: ${n.confidence || 'Medium'})${n.verificationStatus === 'Unverified' ? ' [დაუმოწმებელი]' : ''}${n.subtitle ? ` — ${n.subtitle}` : ''}`)
  .join('\n') || '- ელემენტები ჯერ არ არის დამატებული.'}

## დადასტურებული ფაქტები და გადასამოწმებელი საკითხები
### მაღალი სანდოობის ელემენტები
${highNodes.map((n) => `- **${n.label}**${n.url ? ` ([წყარო](${n.url}))` : ''}`).join('\n') || '- მაღალი სანდოობით მონიშნული ელემენტები ჯერ არ არის.'}

### გადამოწმებას საჭიროებს (საშუალო / დაბალი / დაუმოწმებელი)
${otherNodes.map((n) => `- **${n.label}** (${n.confidence || 'შეუფასებელი'}${n.verificationStatus === 'Unverified' ? ', დაუმოწმებელი' : ''})`).join('\n') || '- ყველა ელემენტი მონიშნულია მაღალი სანდოობით.'}

## კავშირების ანალიზი
${project.edges
  .map((e) => {
    const s = nodeMap.get(e.source)?.label || e.source;
    const t = nodeMap.get(e.target)?.label || e.target;
    return `- **${s}** — \`${e.relation}\` → **${t}**`;
  })
  .join('\n') || '- კავშირები ჯერ არ არის დოკუმენტირებული.'}

## რეკომენდებული შემდეგი პასიური ნაბიჯები
- გადაამოწმეთ საშუალო და დაბალი სანდოობის ელემენტები დამოუკიდებელ პირველად წყაროებთან.
- შეამოწმეთ დომენებისა და IP კვანძების სერტიფიკატების გამჭვირვალობა (\`crt.sh\`) და RDAP/BGP მონაცემები.
- შეინახეთ წყაროების URL ბმულები და განაახლეთ დროის ნიშნულები საქმის დახურვამდე.`;
  }

  return `# ${project.title || 'Kvali...Graph Investigation Report'}

*Generated via Offline Structural Summarizer (Live AI unavailable)*

## Executive Summary
This investigation case currently tracks **${project.nodes.length} entities** and **${project.edges.length} documented relationships**. ${project.description || ''}

## Central Entities & Key Findings
${project.nodes
  .filter((n) => n.shape !== 'group')
  .slice(0, 15)
  .map((n) => `- **${n.label}** (${n.entityType || 'entity'}, Confidence: ${n.confidence || 'Medium'})${n.verificationStatus === 'Unverified' ? ' [Unverified]' : ''}${n.subtitle ? ` — ${n.subtitle}` : ''}`)
  .join('\n') || '- No entities recorded yet.'}

## Verified Facts vs. Items Requiring Verification
### High Confidence Entities
${highNodes.map((n) => `- **${n.label}**${n.url ? ` ([Source](${n.url}))` : ''}`).join('\n') || '- None marked High confidence yet.'}

### Items Requiring Verification (Medium / Low / Unverified)
${otherNodes.map((n) => `- **${n.label}** (${n.confidence || 'Unrated'}${n.verificationStatus === 'Unverified' ? ', Unverified' : ''})`).join('\n') || '- All entities marked High confidence.'}

## Relationship Analysis
${project.edges
  .map((e) => {
    const s = nodeMap.get(e.source)?.label || e.source;
    const t = nodeMap.get(e.target)?.label || e.target;
    return `- **${s}** — \`${e.relation}\` → **${t}**`;
  })
  .join('\n') || '- No edges documented.'}

## Recommended Next Pivots (Passive OSINT)
- Corroborate all Medium/Low/Unverified entities against independent primary sources.
- Run passive Certificate Transparency (\`crt.sh\`) and RDAP/BGP checks on domain and IP nodes.
- Preserve source URLs and update timestamps before closing the investigation.`;
}
