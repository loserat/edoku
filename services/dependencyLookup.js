// Preserve Array.find's first-match order even when task and requirement keys overlap.
function dependencyLookup(rows) {
  const tasks = new Map(), requirements = new Map();
  rows.forEach((row, index) => {
    if (!tasks.has(row.taskId)) tasks.set(row.taskId, { row, index });
    if (!requirements.has(row.requirementId)) requirements.set(row.requirementId, { row, index });
  });
  return task => {
    const direct = tasks.get(task.id);
    const requirement = task.target?.kind === 'requirement' ? requirements.get(task.target.requirementId) : null;
    return (!direct ? requirement : !requirement || direct.index < requirement.index ? direct : requirement)?.row;
  };
}
module.exports = { dependencyLookup };
