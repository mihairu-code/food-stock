/** Дома, из которых человек вышел сам: так приложение отличает свой выход от исключения и не говорит «Вас удалили». */
const left = new Set<string>()

export function markLeftHousehold(householdId: string): void {
  left.add(householdId)
}

export function unmarkLeftHousehold(householdId: string): void {
  left.delete(householdId)
}

export const leftHouseholdSelf = (householdId: string): boolean => left.has(householdId)
