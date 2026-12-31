import reading from "../../reading.txt?raw";

const [title = "", second = "", third = ""] = reading.split(/\r?\n/).map(line => line.trim());
// Keep supporting the original title + URL format.
const linkOnly = !third && /^https?:\/\//i.test(second);
const author = linkOnly ? "" : second;
const url = linkOnly ? second : third;
if (url && (!URL.canParse(url) || !/^https?:\/\//i.test(url))) {
  throw new Error("Use a full web address on line 3 of reading.txt or leave it blank.");
}

export const profile = {
  name: "Evan Wyatt",
  handle: "0xIchigo",
  role: "Head of Developer Relations",
  employer: "Helius",
  employerUrl: "https://www.helius.dev/",
  member: "Superteam Canada",
  memberUrl: "https://superteam.ca/",
  degree: "Honours Bachelor of Arts",
  university: "University of Toronto",
  subjects: "History and Criminology & Sociolegal Studies",
  certification: "CompTIA Network+",
  writingTopic: "cultural theory for the post-Twitter brain",
  book: { title, author, url },
  socials: {
    GitHub: "https://github.com/0xIchigo",
    X: "https://x.com/0xIchigo",
    LinkedIn: "https://www.linkedin.com/in/evan-wyatt/",
  },
};

export const work = [
  {
    title: "Orb", detail: "Solana block explorer",
    href: "https://orbmarkets.io/",
    demo: true,
  },
  {
    title: "Watchtower", detail: "Solana program monitoring",
    href: "https://github.com/helius-labs/watchtower",
    icon: "M12 2 3.5 5.5V11c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5.5L12 2Z M8 12l2.5 2.5L16 9",
  },
  {
    title: "Helius for Agents", detail: "CLI, MCP & skills",
    href: "https://www.helius.dev/agents",
    icon: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M6 9l3 3-3 3m6 0h5",
  },
  {
    title: "SGP-0002 · Double Disinflation", detail: "Co-author",
    href: "https://github.com/solana-foundation/solana-governance-proposals/blob/main/proposals/sgp-0002-double-disinflation.md",
    icon: "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h4",
  },
  {
    title: "Cited by the White House", detail: "Digital Assets Report · p. 29",
    href: "https://www.whitehouse.gov/wp-content/uploads/2025/07/Digital-Assets-Report-EO14178.pdf#page=29",
    note: "Footnote 69 cites my article on Proof of History, Proof of Stake and Proof of Work.",
    icon: "M2 8 12 2l10 6H2Z M5 11v7m5-7v7m4-7v7m5-7v7M2 21h20",
  },
  {
    title: "Privacy on Solana", detail: "Solana Summit Canada",
    href: "https://www.youtube.com/watch?v=g7nyP5sDILA&t=3597s",
    speaker: "Evan Wyatt",
  },
  {
    title: "Agents Are Developers Too", detail: "Solana Accelerate Miami",
    href: "https://www.youtube.com/watch?v=RMBF82xF-ek",
    speaker: "Evan Wyatt and Nathan Liow",
  },
];
