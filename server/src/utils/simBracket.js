// ── Probability functions ──────────────────────────────────────────────────

/** P(A beats B) proportional to strength — linear scaling */
export function linearProb(sA, sB) {
  const total = sA + sB;
  if (total === 0) return 0.5;
  return sA / total;
}

/**
 * Returns a logistic probability function with the given upset factor k.
 * P(A beats B) = 1 / (1 + 10^((sB − sA) / k))
 * Lower k → favourites dominate; higher k → more upsets.
 */
export function makeLogisticProb(k) {
  return (sA, sB) => 1 / (1 + Math.pow(10, (sB - sA) / k));
}

/**
 * Returns an exponential (Boltzmann/softmax) probability function.
 * P(A beats B) = e^(λ·sA) / (e^(λ·sA) + e^(λ·sB))
 * Higher λ → skill differences amplified exponentially; lower λ → near 50/50.
 */
export function makeExponentialProb(lambda) {
  return (sA, sB) => {
    const eA = Math.exp(lambda * sA);
    const eB = Math.exp(lambda * sB);
    return eA / (eA + eB);
  };
}

// Approximation of erf(x) — Abramowitz & Stegun 7.1.26, max error < 1.5e-7
function erf(x) {
  const sign = x >= 0 ? 1 : -1;
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    t *
      (0.254829592 +
        t *
          (-0.284496736 +
            t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
      Math.exp(-(x * x));
  return sign * y;
}

/**
 * Returns a fixed-upset probability function.
 * P(upset) = u · (1 − 0.4 · |sA−sB| / 10), clamped to [0, 0.5]
 * The stronger team wins unless the upset fires; gap slightly reduces upset chance.
 */
export function makeFixedProb(upsetChance) {
  // upsetChance: 0–0.5 (fraction, not percentage)
  return (sA, sB) => {
    if (sA === sB) return 0.5;
    const gap = Math.abs(sA - sB); // 0–10
    const adjusted = Math.max(0, upsetChance * (1 - 0.4 * gap / 10));
    return sA > sB ? 1 - adjusted : adjusted;
  };
}

/**
 * Returns a normal (probit) probability function with spread σ.
 * P(A beats B) = Φ((sA − sB) / σ)  where Φ is the standard normal CDF.
 * Lower σ → skill gap is decisive; higher σ → more day-to-day variance / upsets.
 */
export function makeNormalProb(sigma) {
  return (sA, sB) => {
    const z = (sA - sB) / sigma;
    return 0.5 * (1 + erf(z / Math.SQRT2));
  };
}

// ── Utilities ─────────────────────────────────────────────────────────────

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function standingLabel(low, high) {
  return low === high ? ordinal(low) : `${ordinal(low)}-${ordinal(high)}`;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function simMatch(a, b, probFn) {
  return Math.random() < probFn(a.strength, b.strength)
    ? { winner: a, loser: b }
    : { winner: b, loser: a };
}

/**
 * Play one round. Handles nulls (byes) and odd-sized pools (last team gets a bye).
 * Returns { winners, eliminated } — both arrays contain only real (non-null) teams.
 */
function playRound(pool, probFn) {
  const winners = [];
  const eliminated = [];
  for (let i = 0; i + 1 < pool.length; i += 2) {
    const a = pool[i];
    const b = pool[i + 1];
    if (a === null && b === null) {
      // both byes — drop slot
    } else if (a === null) {
      winners.push(b);
    } else if (b === null) {
      winners.push(a);
    } else {
      const { winner, loser } = simMatch(a, b, probFn);
      winners.push(winner);
      eliminated.push(loser);
    }
  }
  // Odd pool: last team advances with a bye
  if (pool.length % 2 === 1) {
    const last = pool[pool.length - 1];
    if (last !== null) winners.push(last);
  }
  return { winners, eliminated };
}

// ── Single Elimination ─────────────────────────────────────────────────────

/**
 * Simulate one single-elimination tournament.
 * @returns {Object} teamId → standingLabel, e.g. { 0: '1st', 1: '2nd', 2: '3rd-4th', … }
 */
export function simulateSingleElim(teams, probFn) {
  const n = teams.length;
  if (n === 1) return { [teams[0].id]: '1st' };

  const bracketSize = Math.pow(2, Math.ceil(Math.log2(n)));
  // Teams arrive pre-seeded; just pad with byes to reach the next power of 2
  let current = [...teams, ...Array(bracketSize - n).fill(null)];

  const standings = {};
  let eliminatedCount = 0;

  while (current.length > 1) {
    const { winners, eliminated } = playRound(current, probFn);
    if (eliminated.length > 0) {
      const high = n - eliminatedCount;
      const low = high - eliminated.length + 1;
      const label = standingLabel(low, high);
      for (const t of eliminated) standings[t.id] = label;
      eliminatedCount += eliminated.length;
    }
    current = winners;
  }

  const winner = current.find(t => t !== null);
  if (winner) standings[winner.id] = '1st';
  return standings;
}

// ── Double Elimination ─────────────────────────────────────────────────────

/**
 * Simulate one double-elimination tournament.
 *
 * Structure:
 *  WB-R1 losers go straight to LB (no cross yet).
 *  For each subsequent WB round:
 *    1. Play internal LB round(s) until lb.length ≤ wbLosers.length.
 *    2. Cross round: pair LB survivors 1-to-1 against WB losers.
 *  After WB reduces to 1 team (champion), play LB down to 1 (LB champion).
 *  Grand Final: WB champ vs LB champ; if LB champ wins, one bracket-reset match.
 *
 * @returns {Object} teamId → standingLabel
 */
export function simulateDoubleElim(teams, probFn) {
  const n = teams.length;
  if (n === 1) return { [teams[0].id]: '1st' };

  // Teams arrive pre-seeded — use the order as-is
  let wb = [...teams];
  let lb = [];
  const standings = {};
  let eliminatedCount = 0;

  function assignWave(wave) {
    if (!wave.length) return;
    const high = n - eliminatedCount;
    const low = high - wave.length + 1;
    const label = standingLabel(low, high);
    for (const t of wave) standings[t.id] = label;
    eliminatedCount += wave.length;
  }

  // WB Round 1 — losers seed the LB directly
  const { winners: wbW1, eliminated: wbL1 } = playRound(wb, probFn);
  wb = wbW1;
  lb = [...wbL1];

  // Remaining WB rounds
  while (wb.length > 1) {
    const { winners: wbWinners, eliminated: wbLosers } = playRound(wb, probFn);
    wb = wbWinners;

    // Internal LB round(s): reduce lb until its size ≤ incoming WB losers
    while (lb.length > wbLosers.length && lb.length > 1) {
      const { winners: lbW, eliminated: lbE } = playRound(lb, probFn);
      lb = lbW;
      assignWave(lbE);
    }

    // Cross round: lb survivors vs WB losers (paired by index)
    const crossEliminated = [];
    const crossWinners = [];
    const len = Math.min(lb.length, wbLosers.length);
    for (let i = 0; i < len; i++) {
      const { winner, loser } = simMatch(lb[i], wbLosers[i], probFn);
      crossWinners.push(winner);
      crossEliminated.push(loser);
    }
    // Any overflow (unbalanced bracket edge case) — auto-advance
    for (let i = len; i < lb.length; i++) crossWinners.push(lb[i]);
    for (let i = len; i < wbLosers.length; i++) crossWinners.push(wbLosers[i]);

    assignWave(crossEliminated);
    lb = crossWinners;
  }

  // WB champion determined. Play LB down to 1 (the LB champion).
  while (lb.length > 1) {
    const { winners: lbW, eliminated: lbE } = playRound(lb, probFn);
    lb = lbW;
    assignWave(lbE);
  }

  // Grand Final
  const wbChamp = wb[0];
  const lbChamp = lb[0];
  const { winner: gfWinner, loser: gfLoser } = simMatch(wbChamp, lbChamp, probFn);

  if (gfWinner.id === wbChamp.id) {
    // WB champ wins outright
    standings[gfLoser.id] = '2nd';
    standings[wbChamp.id] = '1st';
  } else {
    // LB champ wins GF → bracket reset (WB champ has only 1 loss now)
    const { winner: rWinner, loser: rLoser } = simMatch(lbChamp, wbChamp, probFn);
    standings[rLoser.id] = '2nd';
    standings[rWinner.id] = '1st';
  }

  return standings;
}
