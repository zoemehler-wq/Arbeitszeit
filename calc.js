// Rechenregeln der Fachleistungsstunden-App. Keine Oberfläche, kein Speicher: nur Funktionen.
// Datumsangaben sind Texte im Format JJJJ-MM-TT.
const Calc = (() => {
  const ABSENT = ['urlaub', 'krank', 'feiertag'];
  const ms = d => Date.parse(d + 'T00:00:00Z');
  const add = (d, n) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10);
  const weekday = d => (new Date(ms(d)).getUTCDay() + 6) % 7; // 0 = Montag
  const days = (a, b) => Math.round((ms(b) - ms(a)) / 864e5) + 1; // beide Tage eingeschlossen
  const sum = (list, f) => Math.round(list.reduce((s, x) => s + f(x), 0) * 100) / 100;

  function period(kind, today) {
    if (kind === 'woche') { const from = add(today, -weekday(today)); return { from, to: add(from, 6) }; }
    if (kind === 'monat') {
      const [y, m] = today.split('-').map(Number);
      return { from: today.slice(0, 8) + '01', to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
    }
    return { from: today.slice(0, 4) + '-01-01', to: today.slice(0, 4) + '-12-31' };
  }

  const daily = s => s.workdays.length ? s.weekly / s.workdays.length : 0;

  function contractHours(s, from, to) {
    const start = from > s.since ? from : s.since;
    let n = 0;
    for (let d = start; d <= to; d = add(d, 1)) if (s.workdays.includes(weekday(d))) n++;
    return n * daily(s);
  }

  // s.absence: 'senkt'  = Urlaub, Krankheit und Feiertage zählen nicht zur Arbeitszeit, aus der die Quote berechnet wird
  //            'zaehlt' = sie zählen als Arbeitszeit ohne Fachleistung und müssen aufgeholt werden
  function personal(entries, s, p, today) {
    const inP = entries.filter(e => e.date >= p.from && e.date <= p.to && e.date >= s.since);
    const done = inP.filter(e => e.date <= today);
    const of = (l, t) => sum(l.filter(e => t.includes(e.type)), e => e.hours);
    const fls = of(done, ['fls']), other = of(done, ['sonst']), absent = of(done, ABSENT);
    const worked = fls + other;
    const base = worked + (s.absence === 'zaehlt' ? absent : 0);
    const rate = base ? fls / base : null;
    const soll = contractHours(s, p.from, today < p.to ? today : p.to);
    const goalBase = contractHours(s, p.from, p.to) - (s.absence === 'zaehlt' ? 0 : of(inP, ABSENT));
    const goal = Math.max(0, goalBase * s.target);
    return { fls, other, absent, worked, base, rate, soll, balance: worked + absent - soll, goal,
      open: Math.max(0, goal - fls), status: status(rate, s) };
  }
  const status = (rate, s) => rate === null ? 'leer' : rate >= s.target - 1e-9 ? 'gut' : rate >= s.target - s.margin - 1e-9 ? 'knapp' : 'niedrig';

  return { ABSENT, add, weekday, period, daily, contractHours, personal, status };
})();
if (typeof module !== 'undefined') module.exports = Calc;
