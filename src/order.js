/* The order (bag): one list of lines shared by every page and kept in this browser, so it survives
   a reload and stays the same across product pages and tabs.

   A line stores only the shopper's choices: product code, size ('50'…'57' or 'custom'), garment
   color, shayla yes/no, the shayla's color or fabric, and the quantity. Prices, categories and
   labels come from the current product data and copy when shown, so a saved order never shows a
   stale price and reads correctly in either language. */

import { productByCode, standardSizes } from './products'

export const ORDER_STORAGE_KEY = 'viscose-order'
const MAX_QUANTITY = 99
const MAX_TEXT_LENGTH = 120

export const formatPrice = (amount) => `${amount} OMR`
export const shaylaSizeLabel = (labels, sizeKey) => (sizeKey ? labels.shaylaSizes[sizeKey] : null)

export function unitPrice(product, withShayla) {
  if (product.price == null) return null
  return product.price + (withShayla && product.shayla ? product.shayla.price : 0)
}

// Lines that differ in any choice stay separate; the same choices raise the quantity. A JSON key
// keeps free-text choices from colliding the way a joined string could.
export const lineKey = (line) => JSON.stringify([line.code, line.size, line.color, line.shayla, line.shaylaDetail])

// Rebuilds a line from saved or new choices, dropping anything that no longer fits the products.
export function orderLine(choice) {
  if (!choice || typeof choice !== 'object') return null
  const product = productByCode(choice.code)
  if (!product) return null
  if (choice.size !== 'custom' && !standardSizes.includes(choice.size)) return null
  const text = (value) => (typeof value === 'string' ? value.trim().slice(0, MAX_TEXT_LENGTH) : '')
  const shayla = Boolean(product.shayla) && choice.shayla === true
  const quantity = Number.isInteger(choice.quantity) ? Math.min(Math.max(choice.quantity, 1), MAX_QUANTITY) : 1
  const line = {
    code: product.code,
    size: choice.size,
    color: text(choice.color),
    shayla,
    shaylaDetail: shayla && product.shayla.detail ? text(choice.shaylaDetail) : null,
  }
  return { ...line, quantity, key: lineKey(line) }
}

export function addLine(order, choice) {
  const line = orderLine({ ...choice, quantity: 1 })
  if (!line) return order
  const existing = order.find((item) => item.key === line.key)
  if (!existing) return [...order, line]
  return order.map((item) => (item.key === line.key ? { ...item, quantity: Math.min(item.quantity + 1, MAX_QUANTITY) } : item))
}

export function changeQuantity(order, key, amount) {
  return order
    .map((item) => (item.key === key ? { ...item, quantity: Math.min(item.quantity + amount, MAX_QUANTITY) } : item))
    .filter((item) => item.quantity > 0)
}

export function readSavedOrder() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(ORDER_STORAGE_KEY) || '[]')
    if (!Array.isArray(saved)) return []
    return saved.reduce((order, choice) => {
      const line = orderLine(choice)
      if (!line) return order
      const existing = order.find((item) => item.key === line.key)
      if (!existing) return [...order, line]
      existing.quantity = Math.min(existing.quantity + line.quantity, MAX_QUANTITY)
      return order
    }, [])
  } catch {
    return []
  }
}

export function saveOrder(order) {
  try {
    const value = JSON.stringify(order.map(({ key, ...choices }) => choices))
    const storage = window.localStorage
    if (!order.length) storage.removeItem(ORDER_STORAGE_KEY)
    else if (storage.getItem(ORDER_STORAGE_KEY) !== value) storage.setItem(ORDER_STORAGE_KEY, value)
  } catch {
    // Storage can be full or switched off; the order still works until the page is closed.
  }
}

export const itemCount = (order) => order.reduce((sum, item) => sum + item.quantity, 0)

// The calculable amount: pieces and shaylas only. The store confirms the delivery fee and the order total.
export function itemsSubtotal(order) {
  let total = 0
  for (const item of order) {
    const price = unitPrice(productByCode(item.code), item.shayla)
    if (price == null) return null
    total += price * item.quantity
  }
  return total
}

export const categoryShort = (product, labels) => (product.category === 'occasion' ? labels.occasion : labels.everyday)

// [label, value, kind] for each detail of a line, in the given language. The message wording for a
// custom size tells the store the measurements follow in the chat.
export function lineDetails(item, labels, forMessage = false) {
  const product = productByCode(item.code)
  const size = item.size === 'custom' ? (forMessage ? labels.customSizeMessage : labels.customSizeLine) : item.size
  const details = [
    [labels.size, size],
    [labels.colorShort, item.color || labels.confirmOnWhatsApp],
  ]
  if (product.shayla) {
    details.push([labels.shayla, item.shayla ? labels.shaylaYes(product.shayla.price, shaylaSizeLabel(labels, product.shayla.size)) : labels.shaylaNo])
    if (item.shayla && product.shayla.detail) details.push([labels.shaylaDetails[product.shayla.detail].short, item.shaylaDetail || labels.confirmOnWhatsApp])
  }
  const price = unitPrice(product, item.shayla)
  if (price != null) details.push([labels.unitPrice, formatPrice(price), 'price'])
  return details
}

export function orderMessage(order, labels) {
  const lines = [labels.messageGreeting, '']
  order.forEach((item, index) => {
    const product = productByCode(item.code)
    lines.push(`${index + 1}. ${labels.productName(item.code)} — ${categoryShort(product, labels)}`)
    lineDetails(item, labels, true).forEach(([label, value]) => lines.push(`${label}: ${value}`))
    lines.push(`${labels.quantity}: ${item.quantity}`, '')
  })
  const subtotal = itemsSubtotal(order)
  if (subtotal != null) lines.push(`${labels.itemsSubtotal}: ${formatPrice(subtotal)}`)
  lines.push(labels.messageClosing)
  return lines.join('\n')
}
