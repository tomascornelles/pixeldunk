import type { Kit, MatchConfig, MatchState } from "./model";

export type Conference = "Este" | "Oeste";
export type SeasonPhase = "regular" | "playoffs" | "finals" | "complete";

export interface SeasonGame {
  id: string;
  home: string;
  away: string;
  homeScore?: number;
  awayScore?: number;
}

export interface SeasonState {
  version: 1;
  teamId: string;
  kit: Kit;
  phase: SeasonPhase;
  regularGames: SeasonGame[];
  playoffRounds: SeasonGame[][];
  round: number;
  final?: SeasonGame;
  activeMatch?: MatchState;
  matchSettings?: Pick<MatchConfig, "quarterSeconds" | "quarters" | "overtime">;
}

export interface SeasonTeam {
  id: string;
  conference: Conference;
}

const STORAGE_KEY = "pixeldunk-season-v1";

/** Conferences oficiales. El calendario usa 10 rivales distintos de la misma conferencia. */
const EAST = [
  "nba-atlanta-hawks", "nba-boston-celtics", "nba-brooklyn-nets", "nba-charlotte-hornets",
  "nba-chicago-bulls", "nba-cleveland-cavaliers", "nba-detroit-pistons", "nba-indiana-pacers",
  "nba-miami-heat", "nba-milwaukee-bucks", "nba-new-york-knicks", "nba-orlando-magic",
  "nba-philadelphia-76ers", "nba-toronto-raptors", "nba-washington-wizards",
];
const WEST = [
  "nba-dallas-mavericks", "nba-denver-nuggets", "nba-golden-state-warriors", "nba-houston-rockets",
  "nba-la-clippers", "nba-los-angeles-lakers", "nba-memphis-grizzlies", "nba-minnesota-timberwolves",
  "nba-new-orleans-pelicans", "nba-oklahoma-city-thunder", "nba-phoenix-suns",
  "nba-portland-trail-blazers", "nba-sacramento-kings", "nba-san-antonio-spurs", "nba-utah-jazz",
];

export const SEASON_TEAMS: SeasonTeam[] = [
  ...EAST.map((id) => ({ id, conference: "Este" as const })),
  ...WEST.map((id) => ({ id, conference: "Oeste" as const })),
];

export function createSeason(
  teamId: string,
  kit: Kit,
  matchSettings?: SeasonState["matchSettings"],
): SeasonState {
  const regularGames = [...makeConferenceSchedule(EAST), ...makeConferenceSchedule(WEST)];
  return { version: 1, teamId, kit, phase: "regular", regularGames, playoffRounds: [], round: 0, matchSettings };
}

export function loadSeason(): SeasonState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as SeasonState;
    if (value.version !== 1 || !SEASON_TEAMS.some((team) => team.id === value.teamId)) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveSeason(season: SeasonState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(season));
  } catch {
    // El partido sigue siendo jugable aunque el navegador no permita almacenamiento.
  }
}

export function deleteSeason(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function seasonGames(season: SeasonState): SeasonGame[] {
  return season.phase === "regular"
    ? season.regularGames
    : season.phase === "playoffs"
      ? season.playoffRounds.flat()
      : season.final ? [season.final] : [];
}

export function seasonRecord(season: SeasonState): { wins: number; losses: number; played: number } {
  return season.regularGames.reduce((record, game) => {
    if (!hasTeam(game, season.teamId) || game.homeScore === undefined || game.awayScore === undefined) return record;
    const won = game.home === season.teamId
      ? game.homeScore > game.awayScore
      : game.awayScore > game.homeScore;
    return { wins: record.wins + Number(won), losses: record.losses + Number(!won), played: record.played + 1 };
  }, { wins: 0, losses: 0, played: 0 });
}

/** Simula los encuentros de la liga hasta dejar listo el siguiente partido del usuario. */
export function advanceSeason(season: SeasonState): SeasonGame | null {
  if (season.phase === "regular") {
    const next = season.regularGames.find((game) => !isPlayed(game) && hasTeam(game, season.teamId));
    const stop = next ? season.regularGames.indexOf(next) : season.regularGames.length;
    for (let i = 0; i < stop; i++) simulate(season.regularGames[i]);
    if (next) return next;
    for (const game of season.regularGames) simulate(game);
    season.playoffRounds = createOpeningRound(season);
    season.round = 0;
    season.phase = "playoffs";
  }

  while (season.phase === "playoffs") {
    const round = season.playoffRounds[season.round];
    if (!round) {
      season.final = makeGame("nba-finals", conferenceWinner(season, "Este"), conferenceWinner(season, "Oeste"));
      season.phase = "finals";
      break;
    }
    for (const game of round) if (!hasTeam(game, season.teamId)) simulate(game);
    const userGame = round.find((game) => !isPlayed(game) && hasTeam(game, season.teamId));
    if (userGame) return userGame;
    for (const game of round) simulate(game);
    season.round += 1;
    if (season.round < 3) season.playoffRounds.push(createNextRound(season, season.round));
  }

  if (season.phase === "finals" && season.final) {
    if (!hasTeam(season.final, season.teamId)) simulate(season.final);
    if (isPlayed(season.final)) season.phase = "complete";
    else return season.final;
  }
  return null;
}

export function recordSeasonGame(season: SeasonState, gameId: string, homeScore: number, awayScore: number): void {
  const game = seasonGames(season).find((candidate) => candidate.id === gameId);
  if (!game) return;
  if (homeScore === awayScore) awayScore += 1;
  game.homeScore = homeScore;
  game.awayScore = awayScore;
  if (season.phase === "finals") season.phase = "complete";
}

export function standings(season: SeasonState, conference: Conference): Array<{ teamId: string; wins: number; losses: number }> {
  const ids = SEASON_TEAMS.filter((team) => team.conference === conference).map((team) => team.id);
  return ids.map((teamId) => {
    const record = season.regularGames.reduce((sum, game) => {
      if (game.homeScore === undefined || game.awayScore === undefined) return sum;
      const score = teamId === game.home ? game.homeScore : teamId === game.away ? game.awayScore : null;
      const other = teamId === game.home ? game.awayScore : teamId === game.away ? game.homeScore : null;
      if (score === null || other === null) return sum;
      return { wins: sum.wins + Number(score > other), losses: sum.losses + Number(score < other) };
    }, { wins: 0, losses: 0 });
    return { teamId, ...record };
  }).sort((a, b) => b.wins - a.wins || a.losses - b.losses || a.teamId.localeCompare(b.teamId));
}

function makeConferenceSchedule(ids: string[]): SeasonGame[] {
  const games: SeasonGame[] = [];
  // 10-regular graph on 15 teams: every franchise gets exactly 10 unique opponents.
  for (let i = 0; i < ids.length; i++) {
    for (let offset = 1; offset <= 5; offset++) {
      const j = (i + offset) % ids.length;
      games.push(makeGame(`reg-${ids[i]}-${ids[j]}`, ids[i], ids[j]));
    }
  }
  return games;
}

function createOpeningRound(season: SeasonState): SeasonGame[][] {
  const games: SeasonGame[] = [];
  for (const conference of ["Este", "Oeste"] as const) {
    const seeds = standings(season, conference).slice(0, 8).map((entry) => entry.teamId);
    for (const [high, low] of [[0, 7], [3, 4], [2, 5], [1, 6]]) {
      games.push(makeGame(`${conference}-p1-${high}`, seeds[high], seeds[low]));
    }
  }
  return [games];
}

function createNextRound(season: SeasonState, roundIndex: number): SeasonGame[] {
  const prior = season.playoffRounds[roundIndex - 1];
  const games: SeasonGame[] = [];
  for (const conference of ["Este", "Oeste"] as const) {
    const previous = prior.filter((game) => conferenceOf(game.home) === conference);
    const winners = previous.map(winner);
    for (let i = 0; i < winners.length; i += 2) {
      games.push(makeGame(`${conference}-p${roundIndex + 1}-${i / 2}`, winners[i], winners[i + 1]));
    }
  }
  return games;
}

function conferenceWinner(season: SeasonState, conference: Conference): string {
  const game = season.playoffRounds[2].find((item) => conferenceOf(item.home) === conference)!;
  return winner(game);
}

function conferenceOf(teamId: string): Conference {
  return SEASON_TEAMS.find((team) => team.id === teamId)?.conference ?? "Este";
}
function makeGame(id: string, home: string, away: string): SeasonGame { return { id, home, away }; }
function hasTeam(game: SeasonGame, teamId: string): boolean { return game.home === teamId || game.away === teamId; }
function isPlayed(game: SeasonGame): boolean { return game.homeScore !== undefined && game.awayScore !== undefined; }
function winner(game: SeasonGame): string {
  return (game.homeScore ?? 0) > (game.awayScore ?? 0) ? game.home : game.away;
}
function simulate(game: SeasonGame): void {
  if (isPlayed(game)) return;
  game.homeScore = 12 + Math.floor(Math.random() * 15);
  game.awayScore = 12 + Math.floor(Math.random() * 15);
  if (game.homeScore === game.awayScore) game.awayScore += 1;
}
