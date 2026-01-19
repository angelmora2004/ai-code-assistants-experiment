// bestSeats service: selects best contiguous N AVAILABLE seats prioritizing section lexicographically then row then lowest starting number.
export function bestContiguousSeats(seats, n) {
  const grouped = new Map();
  for (const s of seats) {
    const key = `${s.section}-${s.row}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(s);
  }
  for (const arr of grouped.values()) arr.sort((a,b)=>a.number-b.number);
  const keys = Array.from(grouped.keys()).sort();
  for (const k of keys) {
    const arr = grouped.get(k);
    let run = [];
    for (const s of arr) {
      if (s.status !== 'AVAILABLE') { run = []; continue; }
      if (run.length && s.number !== run[run.length-1].number + 1) run = [];
      run.push(s);
      if (run.length === n) return run.map(x=>x.seat_id);
    }
  }
  return [];
}
