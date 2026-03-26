export function generateBracket(players) {
    if (players.length & (players.length - 1)) {
        throw new Error("Players must be a power of 2 (2, 4, 8, 16...)");
    }

    let rounds = [];
    let currentRound = [];

    // First round (pair players)
    for (let i = 0; i < players.length; i += 2) {
        currentRound.push({
            id: `match-${i / 2}`,
            player1: players[i],
            player2: players[i + 1],
            winner: null
        });
    }

    rounds.push(currentRound);

    // Generate empty future rounds
    let numMatches = currentRound.length;

    while (numMatches > 1) {
        numMatches /= 2;
        let nextRound = [];

        for (let i = 0; i < numMatches; i++) {
            nextRound.push({
                id: `match-${rounds.length}-${i}`,
                player1: null,
                player2: null,
                winner: null
            });
        }

        rounds.push(nextRound);
    }

    return rounds;
}