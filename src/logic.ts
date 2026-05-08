import { Game, Player, Result, Round, Tournament } from './types';

/**
 * SHUFFLE HELPER
 */
function shuffle<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

/**
 * CALCULATE STANDINGS
 */
export function calculateStandings(players: Player[], rounds: Round[]): Player[] {
  const updatedPlayers = players.map(p => ({
    ...p,
    score: 0,
    buchholz: 0,
    wins: 0,
    gamesPlayed: 0,
    opponents: [],
  }));

  const playerMap = new Map(updatedPlayers.map(p => [p.id, p]));

  // 1. Calculate base score, wins, and opponents
  rounds.forEach(round => {
    round.games.forEach(game => {
      const white = playerMap.get(game.whiteId);
      const black = playerMap.get(game.blackId);

      if (game.result === '1-0') {
        if (white) {
          white.score += 1;
          white.wins += 1;
          white.gamesPlayed += 1;
          if (black) white.opponents.push(black.id);
        }
        if (black) {
          black.gamesPlayed += 1;
          if (white) black.opponents.push(white.id);
        }
      } else if (game.result === '0-1') {
        if (black) {
          black.score += 1;
          black.wins += 1;
          black.gamesPlayed += 1;
          if (white) black.opponents.push(white.id);
        }
        if (white) {
          white.gamesPlayed += 1;
          if (black) white.opponents.push(black.id);
        }
      } else if (game.result === '0.5-0.5') {
        if (white) {
          white.score += 0.5;
          white.gamesPlayed += 1;
          if (black) white.opponents.push(black.id);
        }
        if (black) {
          black.score += 0.5;
          black.gamesPlayed += 1;
          if (white) black.opponents.push(white.id);
        }
      } else if (game.result === '1-0b') {
        if (white) {
          white.score += 1;
          // Byes count as wins in some places, but usually "Number of Wins" in chess tiebreaks 
          // often refers to over-the-board wins. However, for simplicity we'll count it.
          white.wins += 1; 
        }
      }
    });
  });

  // 2. Calculate Buchholz
  updatedPlayers.forEach(p => {
    p.buchholz = p.opponents.reduce((sum, oppId) => {
      const opp = playerMap.get(oppId);
      return sum + (opp?.score || 0);
    }, 0);
  });

  // 3. Sort
  return updatedPlayers.sort((a, b) => {
    // 1. Score
    if (b.score !== a.score) return b.score - a.score;

    // 2. Direct Encounter (Simplified: if A beat B and they have same score)
    const directEncounter = rounds.reduce((res, round) => {
      if (res !== 0) return res;
      const game = round.games.find(g => 
        (g.whiteId === a.id && g.blackId === b.id) || 
        (g.whiteId === b.id && g.blackId === a.id)
      );
      if (game && game.result) {
        if (game.result === '1-0' || game.result === '1-0b') return game.whiteId === a.id ? 1 : -1;
        if (game.result === '0-1') return game.blackId === a.id ? 1 : -1;
      }
      return 0;
    }, 0);
    if (directEncounter !== 0) return (directEncounter > 0 ? -1 : 1); // If a won, a should come first (lower index)

    // 3. Buchholz
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;

    // 4. Number of wins
    if (b.wins !== a.wins) return b.wins - a.wins;

    // 5. Rating
    return (b.rating || 0) - (a.rating || 0);
  });
}


/**
 * PAIRING SYSTEM
 */
export function generatePairings(tournament: Tournament, roundNumber: number): Game[] {
  const players = calculateStandings(tournament.players, tournament.rounds);
  const games: Game[] = [];
  const pairedIds = new Set<string>();

  if (roundNumber === 1) {
    // Sort by rating (desc) then shuffle same ratings
    const sorted = [...players].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    const half = Math.ceil(sorted.length / 2);
    const topHalf = sorted.slice(0, half);
    const bottomHalf = sorted.slice(half);

    for (let i = 0; i < topHalf.length; i++) {
        const white = topHalf[i];
        const black = bottomHalf[i];
        
        if (black) {
            games.push({
                id: crypto.randomUUID(),
                round: roundNumber,
                whiteId: white.id,
                blackId: black.id,
                result: null
            });
        } else {
            games.push({
                id: crypto.randomUUID(),
                round: roundNumber,
                whiteId: white.id,
                blackId: 'BYE',
                result: '1-0b'
            });
        }
    }
    return games;
  }

  // Round 2+ (Swiss)
  const availablePlayers = [...players];
  
  // Handle Bye for odd number
  if (availablePlayers.length % 2 !== 0) {
    // Player with lowest score who hasn't had a bye
    const byeCandidateIndex = availablePlayers
        .slice()
        .reverse()
        .findIndex(p => !tournament.rounds.some(r => r.games.some(g => g.result === '1-0b' && (g.whiteId === p.id || g.blackId === p.id))));
    
    if (byeCandidateIndex !== -1) {
        const actualIndex = availablePlayers.length - 1 - byeCandidateIndex;
        const byePlayer = availablePlayers.splice(actualIndex, 1)[0];
        games.push({
            id: crypto.randomUUID(),
            round: roundNumber,
            whiteId: byePlayer.id,
            blackId: 'BYE',
            result: '1-0b'
        });
        pairedIds.add(byePlayer.id);
    }
  }

  while (availablePlayers.length >= 2) {
    const white = availablePlayers.shift()!;
    let blackIndex = -1;

    // Try to find a player with similar score who hasn't played white yet
    for (let i = 0; i < availablePlayers.length; i++) {
      const candidate = availablePlayers[i];
      const alreadyPlayed = tournament.rounds.some(r => 
        r.games.some(g => 
            (g.whiteId === white.id && g.blackId === candidate.id) || 
            (g.whiteId === candidate.id && g.blackId === white.id)
        )
      );

      if (!alreadyPlayed) {
        blackIndex = i;
        break;
      }
    }

    if (blackIndex === -1) blackIndex = 0; // Force pairing if no choice left (should be rare in small tournaments)
    
    const black = availablePlayers.splice(blackIndex, 1)[0];
    
    // Simple color balancing (not full FIDE, but functional)
    const whiteCount = white.colorHistory.filter(c => c === 'white').length;
    const blackCount = black.colorHistory.filter(c => c === 'white').length;

    if (whiteCount > blackCount) {
        games.push({ id: crypto.randomUUID(), round: roundNumber, whiteId: black.id, blackId: white.id, result: null });
    } else {
        games.push({ id: crypto.randomUUID(), round: roundNumber, whiteId: white.id, blackId: black.id, result: null });
    }
  }

  return games;
}
