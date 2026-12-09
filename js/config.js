// PITWALL // ONE settings and reference data: edit these, nothing else needs to change.
window.PW_CONFIG = {
  // All support and sponsorship goes to Harry's Sponsor Driven page (race updates, results, 2027 Club100 backing).
  SPONSOR_URL: 'https://www.sponsordriven.com/harrychappellracing',
  // Windows desktop app download (GitHub release of the site repo).
  DOWNLOAD_URL: 'https://github.com/chapps0001-stack/murmur-site/releases/latest/download/PITWALL-ONE-Setup.exe',
  DISCORD_URL: 'https://discord.gg/GXrKdeZ4Xb',
  SITE_URL: 'https://murmurone.co.uk',
  // Accounts (Supabase Auth + the pw_garage table). The publishable key is meant for browsers; row-level security
  // limits every account to its own garage row.
  SUPABASE_URL: 'https://jsfidbtzwrfvcyhmjgrd.supabase.co',
  SUPABASE_KEY: 'sb_publishable_VDWIcB_k3EgmUqKekNkVtw_u4y0JdXw',
  // The four direct action buttons (Follow & Race Hub).
  ACTIONS: [
    { id: 'youtube', label: '▶ SUBSCRIBE ON YOUTUBE', url: 'https://www.youtube.com/@harrychappellracing?sub_confirmation=1' },
    { id: 'tiktok', label: 'FOLLOW ON TIKTOK', url: 'https://www.tiktok.com/@harrychappellracing' },
    { id: 'sponsor', label: '🏁 SPONSOR DRIVEN — RACE UPDATES & BACKING', url: 'https://www.sponsordriven.com/harrychappellracing' },
    { id: 'linktree', label: '🔗 ALL LINKS / LINKTREE', url: 'https://linktr.ee/harrychappellracing' },
  ],
  SOCIALS: [
    ['YouTube', 'https://www.youtube.com/@harrychappellracing?sub_confirmation=1'],
    ['TikTok', 'https://www.tiktok.com/@harrychappellracing'],
    ['Instagram', 'https://www.instagram.com/harrychappellracing'],
    ['X', 'https://x.com/harrychappellracing'],
    ['Linktree', 'https://linktr.ee/harrychappellracing'],
    ['Sponsor Driven', 'https://www.sponsordriven.com/harrychappellracing'],
  ],
};

// 2027 Club100 Junior calendar (postcode restrictions removed for 2027, so both series are open).
// Dates are ISO (yyyy-mm-dd); 'end' is set for two-day events. Venue null = not announced yet.
window.PW_CLUB100 = {
  academy: [
    { id: 'acad-shen', venue: 'Shenington', date: '2027-02-06', end: '2027-02-07' },
    { id: 'acad-buck', venue: 'Buckmore Park', date: '2027-02-20' },
  ],
  series: {
    south: { name: 'Junior South', rounds: 8, scoring: 'Best 12 of 16 finals', events: [
      { id: 's1', venue: 'Whilton Mill', date: '2027-03-14' }, { id: 's2', venue: 'Rissington', date: '2027-04-17' },
      { id: 's3', venue: 'Llandow', date: '2027-05-16' }, { id: 's4', venue: null, date: '2027-06-26' },
      { id: 's5', venue: null, date: '2027-07-25' }, { id: 's6', venue: 'Ellough Park', date: '2027-09-18' },
      { id: 's7', venue: 'Buckmore Park', date: '2027-10-03' }, { id: 's8', venue: null, date: '2027-11-20', end: '2027-11-21' }] },
    north: { name: 'Junior North', rounds: 7, scoring: 'Best 10 of 14 finals', events: [
      { id: 'n1', venue: 'Glan y Gors', date: '2027-04-04' }, { id: 'n2', venue: 'Rowrah', date: '2027-05-08' },
      { id: 'n3', venue: 'PF International', date: '2027-05-31' }, { id: 'n4', venue: 'Whilton Mill', date: '2027-06-12' },
      { id: 'n5', venue: null, date: '2027-07-17', end: '2027-07-18' }, { id: 'n6', venue: null, date: '2027-10-23', end: '2027-10-24' },
      { id: 'n7', venue: null, date: '2027-11-07' }] },
  },
  format: [['Practice', '11 min'], ['Qualifying', '11 min'], ['Pre-Final', '11 min'], ['Trophy Final', '11 min']],
  kit: [
    'Helmet: FIA CMR (under 15) or FIA-approved (15 and over)',
    'Race suit: FIA Level 2 (CIK/FIA Grade 1 or 2)',
    'Academy Day test completed (required before racing)',
  ],
};
