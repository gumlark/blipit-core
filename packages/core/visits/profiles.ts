export function profilesEnabled(checkedAt?: number): boolean {
  if (checkedAt === undefined || !Number.isSafeInteger(checkedAt)) return false;
  const age = Date.now() - checkedAt;
  return age >= 0 && age < 48 * 60 * 60 * 1000;
}
