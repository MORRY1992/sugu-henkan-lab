import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reconcilePayments } from '../src/payment-check.mjs'

const invoiceHeader = '請求番号,請求額'
const paymentHeader = '入金ID,請求番号,入金額'

test('請求番号を完全一致で照合し、複数入金と一部入金を区別する', () => {
  const invoices = '\uFEFF請求番号\t請求額\r\n001\t１,０００\r\n01\t200\r\n02\t800'
  const payments = paymentHeader + '\nA,001,600\nB,001,400\nC,02,300'
  const result = reconcilePayments(invoices, payments, { invoiceSeparator: '\t' })
  assert.deepEqual(result.invoices.map(({ invoiceId, status, difference }) => [invoiceId, status, difference]), [
    ['001', '入金済み', 0n], ['01', '未入金', 200n], ['02', '一部入金', 500n],
  ])
  assert.deepEqual(result.reviewPayments, [])
})

test('請求番号・入金IDの重複、過入金、参照先不明を確定扱いにしない', () => {
  const invoices = invoiceHeader + '\nA,100\nB,100\nB,100\nC,100\nD,100'
  const payments = paymentHeader + '\nx,A,100\nx,C,30\ny,B,100\nz,D,110\nw,UNKNOWN,6\nv,,30'
  const result = reconcilePayments(invoices, payments)
  assert.deepEqual(result.invoices.map(({ status, confirmed, difference }) => [status, confirmed, difference]), [
    ['要確認', 0n, null], ['要確認', 0n, null], ['要確認', 0n, null],
    ['要確認', 0n, null], ['要確認', 110n, null],
  ])
  assert.deepEqual(result.invoices[4].reasons, ['入金合計が請求額を超過'])
  assert.deepEqual(result.reviewPayments.map(({ reasons }) => reasons), [
    ['入金IDが重複'], ['入金IDが重複'], ['請求番号が重複'], ['一致する請求番号なし'], ['請求番号なし'],
  ])
})

test('入金のない表は見出しで区別し、金額の欠落や小数は入力エラーにする', () => {
  const invoices = invoiceHeader + '\nA,100'
  assert.equal(reconcilePayments(invoices, paymentHeader).invoices[0].status, '未入金')
  assert.throws(() => reconcilePayments(invoices, ''), /見出し/)
  for (const amount of ['', '0', '-1', '1.5', '1e3', '"10,00"']) {
    assert.throws(() => reconcilePayments(invoices, paymentHeader + '\nx,A,' + amount), /入金表のデータ1件目/)
  }
})

test('入金の集計が安全整数の範囲を超える場合も1円単位で保持する', () => {
  const invoices = invoiceHeader + '\nA,999999999999999'
  const paymentRows = Array.from({ length: 10 }, (_, i) => `row-${i},A,999999999999999`)
  const result = reconcilePayments(invoices, [paymentHeader, ...paymentRows].join('\n'))
  assert.equal(result.invoices[0].confirmed, 9999999999999990n)
  assert.equal(result.invoices[0].status, '要確認')
})

test('金額の全角数字とカンマは受け付け、脚注や丸数字を金額に変換しない', () => {
  const invoice = invoiceHeader + '\nA,１０，００１'
  const payment = paymentHeader + '\nP,A,'
  for (const value of ['1000¹', '2①', '１₀', '⑩']) {
    assert.throws(() => reconcilePayments(invoiceHeader + '\nA,' + value, paymentHeader), /請求表のデータ1件目/)
    assert.throws(() => reconcilePayments(invoice, payment + value), /入金表のデータ1件目/)
  }
  const [item] = reconcilePayments(invoice, payment + '１，０００').invoices
  assert.equal(item.status, '一部入金')
  assert.equal(item.difference, 9001n)
})
