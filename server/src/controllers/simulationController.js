import {
  linearProb,
  makeLogisticProb,
  makeExponentialProb,
  makeNormalProb,
  makeFixedProb,
  simulateSingleElim,
  simulateDoubleElim,
} from '../utils/simBracket.js';

/**
 * POST /api/tournaments/sim
 *
 * Body:
 *  numTeams        — informational (teams.length is used)
 *  bracketType     — 'single_elimination' | 'double_elimination'
 *  numSimulations  — 1–100000
 *  probDistribution— 'linear' | 'logistic'
 *  teams           — [{ name: string, value: number (0–10) }]
 */
export async function simulateTournament(req, res) {
  try {
    const { bracketType, numSimulations, probDistribution, logisticK, exponentialLambda, normalSigma, fixedUpsetChance, teams } = req.body;

    // ── Validation ────────────────────────────────────────────────────────
    if (!Array.isArray(teams) || teams.length < 2) {
      return res.status(400).json({ success: false, error: 'At least 2 teams are required.' });
    }
    if (teams.length > 64) {
      return res.status(400).json({ success: false, error: 'Maximum 64 teams.' });
    }

    const sims = parseInt(numSimulations, 10);
    if (isNaN(sims) || sims < 1 || sims > 1_000_000) {
      return res
        .status(400)
        .json({ success: false, error: 'numSimulations must be between 1 and 1,000,000.' });
    }

    if (!['single_elimination', 'double_elimination'].includes(bracketType)) {
      return res.status(400).json({ success: false, error: 'Invalid bracket type.' });
    }

    if (!['linear', 'logistic', 'exponential', 'normal', 'fixed'].includes(probDistribution)) {
      return res.status(400).json({ success: false, error: 'Invalid probability distribution.' });
    }

    // ── Prepare team list ─────────────────────────────────────────────────
    const teamList = teams.map((t, i) => ({
      id: i,
      name: String(t.name || `Team ${i + 1}`),
      strength: Math.min(10, Math.max(0, parseFloat(t.value) || 0)),
    }));

    let probFn;
    switch (probDistribution) {
      case 'logistic': {
        const k = Math.min(20, Math.max(0.5, parseFloat(logisticK) || 5));
        probFn = makeLogisticProb(k);
        break;
      }
      case 'exponential': {
        const lambda = Math.min(2, Math.max(0.1, parseFloat(exponentialLambda) || 0.5));
        probFn = makeExponentialProb(lambda);
        break;
      }
      case 'normal': {
        const sigma = Math.min(5, Math.max(0.5, parseFloat(normalSigma) || 2));
        probFn = makeNormalProb(sigma);
        break;
      }
      case 'fixed': {
        const u = Math.min(0.5, Math.max(0, parseFloat(fixedUpsetChance) / 100 || 0.2));
        probFn = makeFixedProb(u);
        break;
      }
      default:
        probFn = linearProb;
    }
    const simFn    = bracketType === 'single_elimination' ? simulateSingleElim : simulateDoubleElim;

    // Seed the bracket once — same draw is used for every simulation run
    const seeded = [...teamList].sort(() => Math.random() - 0.5);

    // ── Run simulations ───────────────────────────────────────────────────
    // counts[teamId][standingLabel] = number of times this team finished there
    const counts = {};
    for (let i = 0; i < sims; i++) {
      const result = simFn(seeded, probFn);
      for (const [teamId, label] of Object.entries(result)) {
        if (!counts[teamId]) counts[teamId] = {};
        counts[teamId][label] = (counts[teamId][label] || 0) + 1;
      }
    }

    // ── Collect and sort standing labels ──────────────────────────────────
    const allLabels = new Set();
    for (const tc of Object.values(counts)) {
      for (const label of Object.keys(tc)) allLabels.add(label);
    }

    // Sort by the leading number in each label (1st < 2nd < 3rd-4th < 5th-8th …)
    const sortedLabels = [...allLabels].sort((a, b) => {
      const leadingNum = s => parseInt(s.replace(/[^\d].*/, ''), 10);
      return leadingNum(a) - leadingNum(b);
    });

    // ── Build result rows ─────────────────────────────────────────────────
    // Sort teams by strength descending for readability
    const sortedTeams = [...teamList].sort((a, b) => b.strength - a.strength);

    const results = sortedTeams.map(t => ({
      team: t.name,
      strength: t.strength,
      probabilities: Object.fromEntries(
        sortedLabels.map(label => [label, (counts[t.id]?.[label] ?? 0) / sims])
      ),
    }));

    return res.json({ success: true, standings: sortedLabels, results, simulations: sims });
  } catch (err) {
    req.log?.error('Simulation error', { error: err.message, stack: err.stack });
    return res.status(500).json({ success: false, error: 'Simulation failed.' });
  }
}
