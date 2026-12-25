export interface MunEventItem {
  id: string;
  indexLabel: string;
  title: string;
  category: "MUN" | "Quiz" | "Impact";
  dateLabel: string;
  statusLabel: string;
  edition: string;
  location: string;
  highlightMeta: string;
  summary: string;
  image: string;
  imageAlt: string;
  href: string;
  linkLabel: string;
  strokeColor: string;
  hasDedicatedSite: boolean;
}

export interface HistoryMilestone {
  year: string;
  title: string;
  note: string;
}

export interface GalleryPlate {
  id: string;
  image: string;
  imageAlt: string;
  aspect: "wide" | "classic" | "editorial" | "portrait";
}

export interface ClubCommitteeWing {
  index: string;
  name: string;
  summary: string;
}

export const SOCIETY_COPY = {
  wordmark: "RNS MUN Society",
  eyebrow: "RNS Institute of Technology · Est. 2023 · Bengaluru",
  /** Verbatim from Recruitment Brochure PDF, page 4 */
  quote:
    "Meaningful dialogue requires not only the confidence to speak, but also the willingness to listen.",
  missionLines: [
    "RNSIT's fastest-growing student society dedicated to diplomacy, debate, and global policy.",
    "Building informed speakers through conferences, world-affairs quizzes, and community action.",
  ],
  aboutHeading: "About the Society",
  aboutLead:
    "Established in 2023, RNSIT Model United Nations Society is the institute's premier platform for critical thinking, public speaking, diplomacy, and intellectual engagement.",
  aboutBody:
    "With over 60 active members and hundreds of participants across editions, the society runs six specialized wings alongside training workshops, cycling and nature initiatives, and founded the Qlue Quiz Club in 2026.",
  stats: [
    { value: "2023", label: "Established" },
    { value: "60+", label: "Active Members" },
    { value: "10+", label: "Events Hosted" },
  ],
  historyMilestones: [
    {
      year: "2023",
      title: "Society Founded & Inauguration",
      note: "Launched at RNSIT with an official inauguration ceremony, forming our founding cohort and weekly mock-council training sessions open to every experience level.",
    },
    {
      year: "2024",
      title: "Nexus 1.0 & Atlas 1.0",
      note: "Hosted our inaugural intra-college MUN conference (Nexus 1.0, May 2024) introducing Rules of Procedure and resolution drafting, alongside the first Atlas World Affairs Quiz.",
    },
    {
      year: "2025",
      title: "Nexus 2.0, Atlas 2.0 & Outreach",
      note: "Scaled Atlas across 15+ colleges with 170+ participants, completed Nexus 2.0, and expanded beyond debate into cycling drives, nature walks, and campus stormwater audits.",
    },
    {
      year: "2026",
      title: "Qlue, RNSMUN'26 & Zero-Waste Drive",
      note: "Founded Qlue Quiz Club, completed Nexus 3.0 (May), hosted flagship RNSMUN'26 (6 committees, 150+ delegates, Oct), and led Plastic-Free Kadalekayi Parishe (2,086 joined, 10,587 bags, Dec).",
    },
  ] as HistoryMilestone[],
  committeeWings: [
    {
      index: "01",
      name: "Delegation & Debate Team",
      summary: "Training sessions, mock councils, intercollegiate representation, and delegate mentorship.",
    },
    {
      index: "02",
      name: "Editing & Designing",
      summary: "Posters, illustrations, banners, event creatives, and video storytelling.",
    },
    {
      index: "03",
      name: "Photography & Videography",
      summary: "Event photo/video coverage, highlight reels, and society visual archives.",
    },
    {
      index: "04",
      name: "Documentation & Content Writing",
      summary: "Letters, event reports, editorial essays, and official communications.",
    },
    {
      index: "05",
      name: "Technical Team",
      summary: "Maintaining and building society websites, portals, and technical tools.",
    },
    {
      index: "06",
      name: "Social Media Management",
      summary: "Outreach strategy, partnerships, and digital community engagement.",
    },
  ] as ClubCommitteeWing[],
  recruitmentUrl: "https://forms.gle/caXmRAd9ysdgmrja7",
  contact: {
    campusTitle: "RNS Institute of Technology",
    campusLine: "Dr. Vishnuvardhan Road, Channasandra, RR Nagar, Bengaluru 560098",
    email: "mun@rnsit.ac.in",
    website: "https://mun.rnsit.ac.in",
    websiteLabel: "mun.rnsit.ac.in",
    leads: [
      { name: "Zeyan", phone: "+91 91559 73955", href: "tel:+919155973955" },
      { name: "Adith", phone: "+91 89702 62490", href: "tel:+918970262490" },
    ],
    socials: [
      { label: "Instagram", href: "https://www.instagram.com/rnsit.mun/" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/rnsit-mun-society" },
      { label: "Email", href: "mailto:mun@rnsit.ac.in" },
    ],
  },
};

/**
 * Exact 4 primary events requested by the user:
 * RNSMUN'26, Nexus, Atlas, and Plastic-Free Kadalekayi Parishe 2026.
 * Dates & facts verified against live Vercel sites, Recruitment Brochure PDF, and Drive metadata.
 */
export const EVENTS_LIST: MunEventItem[] = [
  {
    id: "rnsmun-26",
    indexLabel: "01",
    title: "RNSMUN'26",
    category: "MUN",
    dateLabel: "06–07 Oct 2026",
    statusLabel: "Concluded",
    edition: "Flagship Conference",
    location: "RNSIT Campus",
    highlightMeta: "6 Committees · ₹1L+ Prize Pool",
    summary:
      "Two-day inter-collegiate Model UN featuring UNSC, UNHRC, DISEC, Lok Sabha, UNODC, and International Press with 150+ delegates.",
    image: "/photos/drive/rnsmun-04.jpg",
    imageAlt: "RNSMUN 2026 chief guest felicitation on stage with RNSIT faculty and organizing team",
    href: "https://mun-gold.vercel.app/",
    linkLabel: "mun-gold.vercel.app",
    strokeColor: "#754b1e",
    hasDedicatedSite: true,
  },
  {
    id: "nexus",
    indexLabel: "02",
    title: "Nexus 3.0",
    category: "MUN",
    dateLabel: "May 2026",
    statusLabel: "3rd Edition",
    edition: "Intra-College MUN",
    location: "RNSIT Campus",
    highlightMeta: "3 Editions Completed",
    summary:
      "Our signature introductory Model UN designed for campus delegates to practice Rules of Procedure, debate, and resolution drafting.",
    image: "/photos/nexus-2.jpg",
    imageAlt: "Nexus IntraMUN delegates raising country placards during committee session",
    href: "https://mun.rnsit.ac.in",
    linkLabel: "mun.rnsit.ac.in",
    strokeColor: "#2c4a30",
    hasDedicatedSite: false,
  },
  {
    id: "atlas",
    indexLabel: "03",
    title: "Atlas",
    category: "Quiz",
    dateLabel: "2024 & 2025",
    statusLabel: "2 Editions",
    edition: "World Affairs Quiz",
    location: "RNSIT Campus",
    highlightMeta: "170+ Students · 15+ Colleges",
    summary:
      "Intercollegiate quiz exploring geopolitics, current affairs, history, and global culture beyond the conventional committee room.",
    image: "/photos/atlas-1.jpg",
    imageAlt: "Atlas World Affairs Quiz organizers and guests on stage at RNSIT",
    href: "https://mun.rnsit.ac.in",
    linkLabel: "mun.rnsit.ac.in",
    strokeColor: "#452024",
    hasDedicatedSite: false,
  },
  {
    id: "kadalekayi-parishe",
    indexLabel: "04",
    title: "Kadalekayi Parishe",
    category: "Impact",
    dateLabel: "02–04 Dec 2026",
    statusLabel: "Concluded",
    edition: "Plastic-Free Initiative",
    location: "Mech Block → Basavanagudi",
    highlightMeta: "2,086 Joined · 10,587 Bags",
    summary:
      "Zero-waste drive with RNSIT Climate Cell & Zero Waste Collective turning newspapers into eco-friendly bags for Bengaluru's groundnut fair.",
    image: "/photos/drive/kadlekayi-parishe-09.jpg",
    imageAlt: "Plastic-Free Kadalekayi Parishe 2026 zero-waste drive volunteers and students at RNSIT",
    href: "https://mun-plasticfree.vercel.app/",
    linkLabel: "mun-plasticfree.vercel.app",
    strokeColor: "#754b1e",
    hasDedicatedSite: true,
  },
];

/**
 * Gallery photographs (descriptions intentionally omitted from gallery UI):
 * - First frames: featured Kadalekayi Parishe 2026 photos
 * - All 36 Google Drive photographs (RNSMUN 13, Kadalekayi Parishe 12 total,
 *   Nexus 7, Stormwater audits 2, First general meeting 4)
 */
export const GALLERY_PLATES: GalleryPlate[] = [
  { id: "d37", image: "/photos/drive/kadlekayi-parishe-12.jpg", imageAlt: "Kadalekayi Parishe 2026 team group photo with event frame", aspect: "classic" },
  { id: "d38", image: "/photos/drive/kadlekayi-parishe-11.jpg", imageAlt: "Kadalekayi Parishe 2026 paper bag submission desk", aspect: "classic" },
  { id: "d01", image: "/photos/drive/rnsmun-01.jpg", imageAlt: "RNSMUN photo 1", aspect: "wide" },
  { id: "d02", image: "/photos/drive/nexus-01.jpg", imageAlt: "Nexus photo 1", aspect: "classic" },
  { id: "d03", image: "/photos/drive/kadlekayi-parishe-01.jpg", imageAlt: "Kadalekayi Parishe photo 1", aspect: "editorial" },
  { id: "d04", image: "/photos/drive/first-meeting-01.jpg", imageAlt: "First general meeting photo 1", aspect: "wide" },
  { id: "d05", image: "/photos/drive/rnsmun-02.jpg", imageAlt: "RNSMUN photo 2", aspect: "wide" },
  { id: "d06", image: "/photos/drive/kadlekayi-parishe-02.jpg", imageAlt: "Kadalekayi Parishe photo 2", aspect: "portrait" },
  { id: "d07", image: "/photos/drive/nexus-02.jpg", imageAlt: "Nexus photo 2", aspect: "classic" },
  { id: "d08", image: "/photos/drive/stormwater-audits-01.jpg", imageAlt: "Stormwater audit photo 1", aspect: "wide" },
  { id: "d09", image: "/photos/drive/rnsmun-03.jpg", imageAlt: "RNSMUN photo 3", aspect: "classic" },
  { id: "d10", image: "/photos/drive/kadlekayi-parishe-03.jpg", imageAlt: "Kadalekayi Parishe photo 3", aspect: "portrait" },
  { id: "d11", image: "/photos/drive/nexus-03.jpg", imageAlt: "Nexus photo 3", aspect: "classic" },
  { id: "d12", image: "/photos/drive/rnsmun-04.jpg", imageAlt: "RNSMUN photo 4", aspect: "wide" },
  { id: "d13", image: "/photos/drive/first-meeting-02.jpg", imageAlt: "First general meeting photo 2", aspect: "classic" },
  { id: "d14", image: "/photos/drive/kadlekayi-parishe-04.jpg", imageAlt: "Kadalekayi Parishe photo 4", aspect: "editorial" },
  { id: "d15", image: "/photos/drive/rnsmun-05.jpg", imageAlt: "RNSMUN photo 5", aspect: "wide" },
  { id: "d16", image: "/photos/drive/nexus-04.jpg", imageAlt: "Nexus photo 4", aspect: "classic" },
  { id: "d17", image: "/photos/drive/kadlekayi-parishe-05.jpg", imageAlt: "Kadalekayi Parishe photo 5", aspect: "editorial" },
  { id: "d18", image: "/photos/drive/rnsmun-06.jpg", imageAlt: "RNSMUN photo 6", aspect: "wide" },
  { id: "d19", image: "/photos/drive/stormwater-audits-02.jpg", imageAlt: "Stormwater audit photo 2", aspect: "classic" },
  { id: "d20", image: "/photos/drive/nexus-05.jpg", imageAlt: "Nexus photo 5", aspect: "classic" },
  { id: "d21", image: "/photos/drive/rnsmun-07.jpg", imageAlt: "RNSMUN photo 7", aspect: "wide" },
  { id: "d22", image: "/photos/drive/kadlekayi-parishe-06.jpg", imageAlt: "Kadalekayi Parishe photo 6", aspect: "editorial" },
  { id: "d23", image: "/photos/drive/first-meeting-03.jpg", imageAlt: "First general meeting photo 3", aspect: "wide" },
  { id: "d24", image: "/photos/drive/rnsmun-08.jpg", imageAlt: "RNSMUN photo 8", aspect: "classic" },
  { id: "d25", image: "/photos/drive/kadlekayi-parishe-07.jpg", imageAlt: "Kadalekayi Parishe photo 7", aspect: "editorial" },
  { id: "d26", image: "/photos/drive/nexus-06.jpg", imageAlt: "Nexus photo 6", aspect: "classic" },
  { id: "d27", image: "/photos/drive/rnsmun-09.jpg", imageAlt: "RNSMUN photo 9", aspect: "wide" },
  { id: "d28", image: "/photos/drive/kadlekayi-parishe-08.jpg", imageAlt: "Kadalekayi Parishe photo 8", aspect: "editorial" },
  { id: "d29", image: "/photos/drive/rnsmun-10.jpg", imageAlt: "RNSMUN photo 10", aspect: "classic" },
  { id: "d30", image: "/photos/drive/nexus-07.jpg", imageAlt: "Nexus photo 7", aspect: "wide" },
  { id: "d31", image: "/photos/drive/kadlekayi-parishe-09.jpg", imageAlt: "Kadalekayi Parishe photo 9", aspect: "editorial" },
  { id: "d32", image: "/photos/drive/rnsmun-11.jpg", imageAlt: "RNSMUN photo 11", aspect: "wide" },
  { id: "d33", image: "/photos/drive/first-meeting-04.jpg", imageAlt: "First general meeting photo 4", aspect: "classic" },
  { id: "d34", image: "/photos/drive/kadlekayi-parishe-10.jpg", imageAlt: "Kadalekayi Parishe photo 10", aspect: "editorial" },
  { id: "d35", image: "/photos/drive/rnsmun-12.jpg", imageAlt: "RNSMUN photo 12", aspect: "wide" },
  { id: "d36", image: "/photos/drive/rnsmun-13.jpg", imageAlt: "RNSMUN photo 13", aspect: "wide" },
];
