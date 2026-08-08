/**
 * Calculates priority score and highest severity for a relief camp.
 * Severity weights: red = 3, yellow = 2, green = 1.
 * Priority score = sum of severity values across all needs.
 */
export const calculatePriorityScore = (needs = []) => {
  if (!needs || needs.length === 0) {
    return { priorityScore: 0, highestSeverity: 'green' };
  }

  let totalScore = 0;
  let hasRed = false;
  let hasYellow = false;

  const severityWeights = {
    red: 3,
    yellow: 2,
    green: 1,
  };

  needs.forEach((need) => {
    const weight = severityWeights[need.severity] || 1;
    totalScore += weight;

    if (need.severity === 'red') hasRed = true;
    if (need.severity === 'yellow') hasYellow = true;
  });

  let highestSeverity = 'green';
  if (hasRed) highestSeverity = 'red';
  else if (hasYellow) highestSeverity = 'yellow';

  return {
    priorityScore: totalScore,
    highestSeverity,
  };
};

export const severityColorMap = {
  red: {
    card: 'border-red-300 bg-red-50/40 hover:bg-red-50/70',
    badge: 'border-red-200 bg-red-100 text-red-800',
    dot: 'bg-red-600',
  },
  yellow: {
    card: 'border-amber-300 bg-amber-50/40 hover:bg-amber-50/70',
    badge: 'border-amber-200 bg-amber-100 text-amber-800',
    dot: 'bg-amber-500',
  },
  green: {
    card: 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50/70',
    badge: 'border-emerald-200 bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
  },
};
