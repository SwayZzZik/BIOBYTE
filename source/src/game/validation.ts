export function matchesAssignments(actual: Record<string, string>, expected: Record<string, string>) {
  const keys = Object.keys(expected)
  return keys.length === Object.keys(actual).length && keys.every((key) => expected[key] === actual[key])
}

export function sameOrder(actual: string[], expected: string[]) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index])
}

export function sameSelection(actual: string[], expected: string[]) {
  return sameOrder([...actual].sort(), [...expected].sort())
}
