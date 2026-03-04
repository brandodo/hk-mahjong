import { faanToPoints, calculatePayment } from '@engine/payment';

describe('faanToPoints', () => {
  test('0 faan = 1 point', () => expect(faanToPoints(0)).toBe(1));
  test('3 faan = 8 points', () => expect(faanToPoints(3)).toBe(8));
  test('4 faan = 16 points', () => expect(faanToPoints(4)).toBe(16));
  test('7 faan = 32 points', () => expect(faanToPoints(7)).toBe(32));
  test('10 faan = 64 points', () => expect(faanToPoints(10)).toBe(64));
  test('13 faan (limit) = 128 points', () => expect(faanToPoints(13)).toBe(128));
});

describe('calculatePayment', () => {
  test('discard win: discarder pays double, others pay single', () => {
    const result = calculatePayment(0, 1, 3); // player 0 wins, player 1 discarded, 3 faan
    const points = 8;
    expect(result.payments[1]).toBe(-points * 2); // discarder
    expect(result.payments[2]).toBe(-points);     // non-discarder
    expect(result.payments[3]).toBe(-points);     // non-discarder
    expect(result.payments[0]).toBe(points * 2 + points + points); // winner gets sum
  });

  test('self-drawn: all opponents pay double', () => {
    const result = calculatePayment(2, null, 5); // player 2 self-draws, 5 faan
    const points = 16;
    expect(result.payments[0]).toBe(-points * 2);
    expect(result.payments[1]).toBe(-points * 2);
    expect(result.payments[3]).toBe(-points * 2);
    expect(result.payments[2]).toBe(points * 2 * 3); // winner
  });

  test('payments sum to zero', () => {
    const result = calculatePayment(1, 3, 7);
    const sum = result.payments.reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);
  });
});
