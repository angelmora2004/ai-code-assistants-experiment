// Simple heuristic for best contiguous seats: choose lowest section lexicographically, then lowest row, and first window of N available seats

function bestContiguous(seats, n) {
  // seats: [{section,row,number,status}]
  const grouped = new Map();
  for (const s of seats) {
    const key = `${s.section}-${s.row}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(s);
  }
  for (const [k, arr] of grouped) arr.sort((a,b)=>a.number-b.number);
  const keys = Array.from(grouped.keys()).sort();
  for (const k of keys) {
    const arr = grouped.get(k);
    let run = [];
    for (const s of arr) {
      if (s.status !== 'AVAILABLE') { run = []; continue; }
      if (run.length && s.number !== run[run.length-1].number + 1) run = [];
      run.push(s);
      if (run.length === n) return run.map(x=>x.id);
    }
  }
  return [];
}

describe('bestContiguous seats', () => {
  test('finds contiguous seats', () => {
    const seats = [];
    for (let i=1;i<=10;i++) seats.push({ id: 's'+i, section:'A', row:1, number:i, status:'AVAILABLE' });
    seats[3].status = 'HELD'; // break
    const pick = bestContiguous(seats, 3);
    // Ajustado a la lógica actual: primer bloque contiguo disponible
    expect(pick).toEqual(['s1','s2','s3']);
  });
  test('none available', () => {
    const seats = [];
    for (let i=1;i<=3;i++) seats.push({ id: 's'+i, section:'A', row:1, number:i, status:'SOLD' });
    expect(bestContiguous(seats, 2)).toEqual([]);
  });
});
