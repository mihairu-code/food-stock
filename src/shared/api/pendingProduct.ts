/** До ответа сервера перенесённый из покупок продукт живёт под временным id, и строку нельзя трогать. */
const PENDING_PREFIX = 'pending:'

export const pendingProductId = (shoppingItemId: string): string => `${PENDING_PREFIX}${shoppingItemId}`

export const isPendingProduct = (productId: string): boolean => productId.startsWith(PENDING_PREFIX)
