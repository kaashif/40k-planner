// Exact binomial tails. Extra damage from a failed save stays on that model.
export function bin(n, k, p) {
  let a = p ** k * (1 - p) ** (n - k);
  for (let i = 1; i <= k; i++) a *= (n - i + 1) / i;
  return a;
}
function tail(n, p, need) {
  let result = 0;
  for (let i = need; i <= n; i++) result += bin(n, i, p);
  return result;
}
export function sisters(bases = 3) {
  // A natural six auto-wounds. A five still needs a 5+ wound roll. Sisters save on 3+.
  return [1, 2, 3, 4, 5].map((count) =>
    tail(4 * bases, (1 / 6 + ((1 / 6) * 2) / 6) / 3, count),
  );
}
export function terminators(hit, vigil, sweep = false, chipped = false) {
  const n = sweep ? 17 : 9,
    p = (hit * (sweep ? 1 / 2 : 5 / 6) * 1) / 2;
  const damage = (sweep ? 2 : 6) - Number(vigil);
  const perModel = Math.ceil(6 / damage);
  const first = Math.ceil((chipped ? 5 : 6) / damage);
  const [one, two, three] = [0, 1, 2].map((i) =>
    tail(n, p, first + i * perModel),
  );
  return { one, two, three, mean: one + two + three };
}
export function strikeTargets(hit) {
  // The Achillus imposes -1 to wound. Telemon reduces ranged damage only.
  const telemon = (((hit * 2) / 3) * 1) / 2;
  let kill = 0;
  for (let i = 3; i <= 9; i++)
    kill += bin(9, i, telemon) * tail(6 * i, 2 / 3, 14);
  return {
    achillus: tail(9, (((hit * 1) / 2) * 2) / 3, 2),
    caladius: tail(9, (((hit * 2) / 3) * 2) / 3, 3),
    telemon: kill,
  };
}
