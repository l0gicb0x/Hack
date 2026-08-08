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
