/** WC 2026 Panini album catalog — FWC first, teams by group, Coca-Cola last. */

export const FWC_STICKERS = [
  { code: "00", title: "Panini Logo" },
  { code: "FWC1", title: "Official Emblem" },
  { code: "FWC2", title: "Official Emblem" },
  { code: "FWC3", title: "Official Mascots" },
  { code: "FWC4", title: "Official Slogan" },
  { code: "FWC5", title: "Official Ball" },
  { code: "FWC6", title: "Canada — Host Countries & Cities" },
  { code: "FWC7", title: "Mexico — Host Countries & Cities" },
  { code: "FWC8", title: "USA — Host Countries & Cities" },
  { code: "FWC9", title: "Italy 1934 — FIFA Museum" },
  { code: "FWC10", title: "Uruguay 1950 — FIFA Museum" },
  { code: "FWC11", title: "West Germany 1954 — FIFA Museum" },
  { code: "FWC12", title: "Brazil 1962 — FIFA Museum" },
  { code: "FWC13", title: "West Germany 1974 — FIFA Museum" },
  { code: "FWC14", title: "Argentina 1986 — FIFA Museum" },
  { code: "FWC15", title: "Brazil 1994 — FIFA Museum" },
  { code: "FWC16", title: "Brazil 2002 — FIFA Museum" },
  { code: "FWC17", title: "Italy 2006 — FIFA Museum" },
  { code: "FWC18", title: "Germany 2014 — FIFA Museum" },
  { code: "FWC19", title: "Argentina 2022 — FIFA Museum" },
];

export const TEAMS = [
  { code: "CZE", name: "Czechia", group: "A" },
  { code: "MEX", name: "Mexico", group: "A" },
  { code: "RSA", name: "South Africa", group: "A" },
  { code: "KOR", name: "South Korea", group: "A" },
  { code: "BIH", name: "Bosnia and Herzegovina", group: "B" },
  { code: "CAN", name: "Canada", group: "B" },
  { code: "QAT", name: "Qatar", group: "B" },
  { code: "SUI", name: "Switzerland", group: "B" },
  { code: "BRA", name: "Brazil", group: "C" },
  { code: "HAI", name: "Haiti", group: "C" },
  { code: "MAR", name: "Morocco", group: "C" },
  { code: "SCO", name: "Scotland", group: "C" },
  { code: "AUS", name: "Australia", group: "D" },
  { code: "PAR", name: "Paraguay", group: "D" },
  { code: "TUR", name: "Türkiye", group: "D" },
  { code: "USA", name: "United States", group: "D" },
  { code: "CUW", name: "Curaçao", group: "E" },
  { code: "ECU", name: "Ecuador", group: "E" },
  { code: "GER", name: "Germany", group: "E" },
  { code: "CIV", name: "Ivory Coast", group: "E" },
  { code: "JPN", name: "Japan", group: "F" },
  { code: "NED", name: "Netherlands", group: "F" },
  { code: "SWE", name: "Sweden", group: "F" },
  { code: "TUN", name: "Tunisia", group: "F" },
  { code: "BEL", name: "Belgium", group: "G" },
  { code: "EGY", name: "Egypt", group: "G" },
  { code: "IRN", name: "Iran", group: "G" },
  { code: "NZL", name: "New Zealand", group: "G" },
  { code: "CPV", name: "Cape Verde", group: "H" },
  { code: "KSA", name: "Saudi Arabia", group: "H" },
  { code: "ESP", name: "Spain", group: "H" },
  { code: "URU", name: "Uruguay", group: "H" },
  { code: "FRA", name: "France", group: "I" },
  { code: "IRQ", name: "Iraq", group: "I" },
  { code: "NOR", name: "Norway", group: "I" },
  { code: "SEN", name: "Senegal", group: "I" },
  { code: "ALG", name: "Algeria", group: "J" },
  { code: "ARG", name: "Argentina", group: "J" },
  { code: "AUT", name: "Austria", group: "J" },
  { code: "JOR", name: "Jordan", group: "J" },
  { code: "COL", name: "Colombia", group: "K" },
  { code: "COD", name: "DR Congo", group: "K" },
  { code: "POR", name: "Portugal", group: "K" },
  { code: "UZB", name: "Uzbekistan", group: "K" },
  { code: "CRO", name: "Croatia", group: "L" },
  { code: "ENG", name: "England", group: "L" },
  { code: "GHA", name: "Ghana", group: "L" },
  { code: "PAN", name: "Panama", group: "L" },
];

export const COCA_COLA_STICKERS = [
  { code: "CC1", title: "Lamine Yamal — Spain" },
  { code: "CC2", title: "Joshua Kimmich — Germany" },
  { code: "CC3", title: "Harry Kane — England" },
  { code: "CC4", title: "Santiago Giménez — Mexico" },
  { code: "CC5", title: "Antonee Robinson — USA" },
  { code: "CC6", title: "Jefferson Lerma — Colombia" },
  { code: "CC7", title: "Edson Álvarez — Mexico" },
  { code: "CC8", title: "Virgil van Dijk — Netherlands" },
  { code: "CC9", title: "Alphonso Davies — Canada" },
  { code: "CC10", title: "Weston McKennie — USA" },
  { code: "CC11", title: "Lautaro Martínez — Argentina" },
  { code: "CC12", title: "Gabriel Magalhães — Brazil" },
];

export const ALBUM_TOTAL = 980;
export const COCA_COLA_TOTAL = COCA_COLA_STICKERS.length;
export const TOTAL_STICKERS = ALBUM_TOTAL + COCA_COLA_TOTAL;

function teamStickerCodes(teamCode) {
  return Array.from({ length: 20 }, (_, i) => `${teamCode}${i + 1}`);
}

function buildSections() {
  const sections = [{ id: "all", label: "All sections", type: "all" }];

  sections.push({
    id: "fwc",
    label: "FWC — Tournament & FIFA Museum",
    type: "fwc",
    stickers: FWC_STICKERS,
  });

  let currentGroup = null;
  for (const team of TEAMS) {
    if (team.group !== currentGroup) {
      currentGroup = team.group;
      sections.push({
        id: `group-${currentGroup.toLowerCase()}`,
        label: `Group ${currentGroup}`,
        type: "group",
        group: currentGroup,
        teams: [],
      });
    }
    const groupSection = sections[sections.length - 1];
    groupSection.teams.push({
      id: team.code.toLowerCase(),
      code: team.code,
      name: team.name,
      group: team.group,
      stickers: teamStickerCodes(team.code).map((code, i) => ({
        code,
        title: `${team.name} #${i + 1}`,
        team: team.name,
      })),
    });
  }

  sections.push({
    id: "coca-cola",
    label: "Coca-Cola Extras",
    type: "coca-cola",
    stickers: COCA_COLA_STICKERS,
  });

  return sections;
}

export const SECTIONS = buildSections();

/** Flat ordered list of every trackable sticker code. */
export const ALL_CODES = (() => {
  const codes = [];
  for (const s of FWC_STICKERS) codes.push(s.code);
  for (const team of TEAMS) codes.push(...teamStickerCodes(team.code));
  for (const s of COCA_COLA_STICKERS) codes.push(s.code);
  return codes;
})();

export const CODE_META = (() => {
  const map = {};
  for (const s of FWC_STICKERS) {
    map[s.code] = { ...s, section: "fwc", sectionLabel: "FWC" };
  }
  for (const team of TEAMS) {
    teamStickerCodes(team.code).forEach((code, i) => {
      map[code] = {
        code,
        title: `${team.name} #${i + 1}`,
        team: team.name,
        teamCode: team.code,
        group: team.group,
        section: team.code.toLowerCase(),
        sectionLabel: `${team.code} — ${team.name}`,
      };
    });
  }
  for (const s of COCA_COLA_STICKERS) {
    map[s.code] = { ...s, section: "coca-cola", sectionLabel: "Coca-Cola" };
  }
  return map;
})();

export function isAlbumCode(code) {
  return CODE_META[code]?.section !== "coca-cola";
}
