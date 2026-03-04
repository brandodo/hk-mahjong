export function faanToPoints(faan: number): number {
  if (faan <= 0) return 1;
  if (faan <= 3) return 8;
  if (faan <= 6) return 16;
  if (faan <= 9) return 32;
  if (faan <= 12) return 64;
  return 128; // limit
}

export type PaymentResult = {
  payments: [number, number, number, number]; // positive = gain, negative = loss
};

export function calculatePayment(
  winner: number,
  discarder: number | null, // null = self-drawn
  faan: number,
): PaymentResult {
  const points = faanToPoints(faan);
  const payments: [number, number, number, number] = [0, 0, 0, 0];

  if (discarder != null) {
    // Discard win: discarder pays double, others pay single
    for (let i = 0; i < 4; i++) {
      if (i === winner) continue;
      if (i === discarder) {
        payments[i] = -points * 2;
      } else {
        payments[i] = -points;
      }
    }
  } else {
    // Self-drawn: all others pay double
    for (let i = 0; i < 4; i++) {
      if (i === winner) continue;
      payments[i] = -points * 2;
    }
  }

  // Winner gets sum of what others lose
  let winnerGain = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== winner) winnerGain += Math.abs(payments[i]);
  }
  payments[winner] = winnerGain;

  return { payments };
}
