import { parseDelimited } from './core.mjs'

const invoiceColumns = ['請求番号', '請求額']
const paymentColumns = ['入金ID', '請求番号', '入金額']

function readTable(text, separator, columns, label) {
  const [header, ...body] = parseDelimited(text, separator)
  if (header?.length !== columns.length || columns.some((name, index) => name !== header[index].trim())) {
    throw new Error(`${label}の見出しは「${columns.join('／')}」の順で入力してください。`)
  }
  return body.flatMap((cells, index) => {
    const values = cells.map(value => value.trim())
    if (values.every(value => value === '')) return []
    if (values.length !== columns.length) {
      throw new Error(`${label}のデータ${index + 1}件目の列数を確認してください。`)
    }
    return [{ values, row: index + 1 }]
  })
}

function readYen(value, label, row) {
  // NFKC on the entire field would turn footnotes such as 1000¹ into 10001.
  const digits = value.replace(/[０-９，]+/g, part => part.normalize('NFKC'))
  if (!/^(?:[0-9]{1,15}|[0-9]{1,3}(?:,[0-9]{3}){1,4})$/.test(digits)) {
    throw new Error(`${label}のデータ${row}件目は、半角・全角の数字で15桁以内の正の整数（円）を入力してください。`)
  }
  const amount = BigInt(digits.replaceAll(',', ''))
  if (amount === 0n) {
    throw new Error(`${label}のデータ${row}件目は1円以上で入力してください。`)
  }
  return amount
}

function countBy(records, key) {
  const counts = new Map()
  for (const record of records) {
    const value = record[key]
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}

export function reconcilePayments(invoiceText, paymentText, {
  invoiceSeparator = ',',
  paymentSeparator = ',',
} = {}) {
  const invoices = readTable(invoiceText, invoiceSeparator, invoiceColumns, '請求表').map(({ values, row }) => {
    const [invoiceId, yen] = values
    if (!invoiceId) throw new Error(`請求表のデータ${row}件目に請求番号を入力してください。`)
    return { invoiceId, billed: readYen(yen, '請求表', row), row }
  })
  if (!invoices.length) throw new Error('請求表に明細を1件以上入力してください。')

  const payments = readTable(paymentText, paymentSeparator, paymentColumns, '入金表').map(({ values, row }) => {
    const [paymentId, invoiceId, yen] = values
    if (!paymentId) throw new Error(`入金表のデータ${row}件目に入金IDを入力してください。`)
    return { paymentId, invoiceId, amount: readYen(yen, '入金表', row), row }
  })

  const invoiceCounts = countBy(invoices, 'invoiceId')
  const paymentCounts = countBy(payments, 'paymentId')
  const confirmedPayments = new Map()
  const affectedInvoices = new Set()
  const reviewPayments = []

  for (const payment of payments) {
    const { invoiceId, paymentId, amount } = payment
    const reasons = []
    if (paymentCounts.get(paymentId) > 1) {
      reasons.push('入金IDが重複')
      affectedInvoices.add(invoiceId)
    }
    if (!invoiceId) reasons.push('請求番号なし')
    else if (!invoiceCounts.has(invoiceId)) reasons.push('一致する請求番号なし')
    else if (invoiceCounts.get(invoiceId) > 1) reasons.push('請求番号が重複')

    if (reasons.length) {
      reviewPayments.push({ ...payment, reasons })
      continue
    }
    confirmedPayments.set(invoiceId, (confirmedPayments.get(invoiceId) ?? 0n) + amount)
  }

  return {
    invoices: invoices.map(invoice => {
      const { invoiceId, billed } = invoice
      const reasons = []
      if (invoiceCounts.get(invoiceId) > 1) reasons.push('請求番号が重複')
      if (affectedInvoices.has(invoiceId)) reasons.push('対応する入金IDが重複')

      const confirmed = confirmedPayments.get(invoiceId) ?? 0n
      if (confirmed > billed) reasons.push('入金合計が請求額を超過')
      let status = '要確認'
      let difference = null
      if (!reasons.length) {
        difference = billed - confirmed
        if (confirmed === 0n) status = '未入金'
        else if (difference === 0n) status = '入金済み'
        else status = '一部入金'
      }
      return { ...invoice, confirmed, difference, status, reasons }
    }),
    reviewPayments,
  }
}
