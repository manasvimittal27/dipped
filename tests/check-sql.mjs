// npm i --no-save @electric-sql/pglite && npm run test:sql
// Runs the query at the end of each on-the-job case in Postgres, on a small copy of the problem, and checks that it finds it.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const at = process.env.PGLITE || createRequire(import.meta.url).resolve('@electric-sql/pglite');
const { PGlite } = await import(pathToFileURL(at).href);
const { WORK } = new Function(readFileSync(new URL('../docs/work.js', import.meta.url), 'utf8').replace(/if \(typeof module[\s\S]*$/, '') + ';return { WORK }')();
let bad = 0; const ok = (c, m, x) => { bad += !c; console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : JSON.stringify(x)); };
const g = (n, m = 1) => `generate_series(${m}, ${n}) i`, last = "date_trunc('week', now()) - interval '1 week'", before = "date_trunc('week', now()) - interval '2 weeks'";
const SEED = {
  'two-reports': [`create table customers(id int primary key, city text); insert into customers select i, 'Pune' from ${g(50)};
    create table orders(id int, customer_id int, amount numeric, status text);
    insert into orders select i, case when i <= 91 then 1 + i % 50 end, 1000, 'paid' from ${g(100)}; insert into orders values (101, 1, 1000, 'cancelled')`,
    r => +r[0].orders === 100 && +r[0].orders_dropped === 9 && +r[0].sales === 100000 && +r[0].sales_dropped === 9000],
  'free-cod': [`create table orders(ordered_at timestamp, payment_method text, status text, margin numeric, return_cost numeric);
    insert into orders select '2026-11-03', 'online', case when i <= 4 then 'sent_back' else 'delivered' end, 60, 120 from ${g(100)};
    insert into orders select '2026-11-03', 'cash', case when i <= 17 then 'sent_back' else 'delivered' end, 60, 120 from ${g(100)};
    insert into orders select '2026-11-10', 'online', case when i <= 4 then 'sent_back' else 'delivered' end, 60, 120 from ${g(100)};
    insert into orders select '2026-11-10', 'cash', case when i <= 40 then 'sent_back' else 'delivered' end, 60, 120 from ${g(148)};
    insert into orders values ('2026-11-10', 'cash', 'on_the_way', 60, 120)`,
    r => { const c = r.filter(x => x.payment_method === 'cash'); return r.length === 4 && +c[1].orders === 148 && +c[0].pct_sent_back === 17 && +c[1].pct_sent_back === 27 && +c[1].orders > +c[0].orders && +c[1].profit < +c[0].profit; }],
  'lucky-city': [`create table visits(city text, page text, ordered boolean);
    insert into visits select 'City ' || c, p, i <= 250 from generate_series(1, 19) c, (values ('old'), ('new')) v(p), ${g(5000)};
    insert into visits select 'Nagpur', 'old', i <= 250 from ${g(5000)}; insert into visits select 'Nagpur', 'new', i <= 300 from ${g(5000)}`,
    r => r.length === 20 && r[0].city === 'Nagpur' && r[0].passes_alone === true && r[0].passes_20_looks === false && r.slice(1).every(x => !x.passes_alone) && Math.abs(r[0].z - 2.19) < .02],
  'missing-sizes': [`create table order_items(product_id int, size text, ordered_at timestamp); create table stock(product_id int, size text, units int);
    insert into order_items select p, s, now() - interval '5 days' from generate_series(1, 20) p, (values ('S', 2), ('M', 7), ('L', 6), ('XL', 3)) v(s, n), generate_series(1, n);
    insert into stock select p, s, case when s in ('S', 'XL') then 5 else 0 end from generate_series(1, 20) p, (values ('S'), ('M'), ('XL')) v(s);
    insert into stock select p, 'L', 3 from generate_series(1, 8) p`,
    r => { const m = Object.fromEntries(r.map(x => [x.size, x])); return r[0].size === 'All sizes' && +m.M.pct_products_in_stock === 0 && +m.L.pct_products_in_stock === 40 && +m.S.pct_demand_in_stock === 100 && +r[0].pct_demand_in_stock === 41.1; }],
  'young-trials': [`create table trials(joined_at timestamp, paid_at timestamp);
    insert into trials select date_trunc('month', now()) - interval '3 months' + interval '1 day', case when i <= 18 then date_trunc('month', now()) - interval '3 months' + interval '20 days' end from ${g(100)};
    insert into trials select date_trunc('month', now()) - interval '2 months' + interval '1 day', case when i <= 18 then date_trunc('month', now()) - interval '2 months' + interval '20 days' end from ${g(100)};
    insert into trials select now() - interval '6 days', case when i <= 4 then now() - interval '2 days' end from ${g(100)}`,
    r => r.length === 2 && r.every(x => +x.pct_paid_in_30_days === 18)],
  'brand-ads': [`create table orders(source text, ordered_at timestamptz);
    insert into orders select 'search ads', ${before} + interval '1 day' from ${g(40)}; insert into orders select 'free search', ${before} + interval '1 day' from ${g(90)}; insert into orders select null, ${before} + interval '1 day' from ${g(10)};
    insert into orders select 'search ads', ${last} + interval '1 day' from ${g(70)}; insert into orders select 'free search', ${last} + interval '1 day' from ${g(60)}; insert into orders select null, ${last} + interval '1 day' from ${g(10)}`,
    r => { const t = r.at(-1), a = r.find(x => x.source === 'search ads'); return r.length === 4 && t.source === 'ALL ORDERS' && +t.week_before === 140 && +t.last_week === 140 && +a.week_before === 40 && +a.last_week === 70; }],
  'noisy-city': [`create table visits(city text, visited_at timestamp, booked boolean);
    insert into visits select 'Jaipur', timestamp '2026-08-31' + w * interval '7 days', i <= (array[13,20,15,11,19,14,18,12,2])[w] from generate_series(1, 9) w, ${g(300)}; insert into visits values ('Delhi', '2026-09-08', true)`,
    r => { const w = r.find(x => +x.bookings === 12), x = r.find(x => +x.bookings === 2); return r.length === 9 && w.worth_a_look === false && +w.usual_low < 12 && +w.usual_high > 18 && x.worth_a_look === true; }],
  'closed-tickets': [`create table ticket_closures(ticket_id int, closed_at timestamptz); create table messages(ticket_id int, sender text, sent_at timestamptz);
    insert into ticket_closures select i, timestamptz '2026-11-03 10:00Z' from ${g(50)}; insert into ticket_closures select i, timestamptz '2026-11-10 10:00Z' from ${g(175, 101)}; insert into ticket_closures values (900, now());
    insert into messages select i, 'customer', timestamptz '2026-11-04 10:00Z' from ${g(4)}; insert into messages select i, 'customer', timestamptz '2026-11-11 10:00Z' from ${g(129, 101)};
    insert into messages values (150, 'agent', '2026-11-11 10:00Z'), (151, 'customer', '2026-11-20 10:00Z'), (152, 'customer', '2026-11-09 10:00Z')`,
    r => r.length === 2 && +r[0].closed === 50 && +r[0].stayed_closed === 46 && +r[1].closed === 75 && +r[1].stayed_closed === 46],
  wishlist: [`create table shoppers(id int, joined_at date); create table wishlist_items(shopper_id int); create table orders(shopper_id int, ordered_at timestamp);
    insert into shoppers select i, '2025-06-01' from ${g(1000)}; insert into shoppers values (2000, '2026-05-01'); insert into wishlist_items select i from ${g(200)};
    insert into orders select i, '2026-02-10' from ${g(30)}; insert into orders select i, '2026-02-10' from ${g(240, 201)}; insert into orders select i, '2026-06-10' from ${g(30)}; insert into orders select i, '2026-06-10' from ${g(240, 201)}`,
    r => r.length === 2 && +r[0].shoppers === 800 && +r[0].pct_bought_before === 5 && +r[1].pct_bought_before === 15 && +r[1].pct_bought_after === 15],
  'bulk-order': [`create table orders(ordered_at timestamp, amount numeric);
    insert into orders select '2026-11-03', 600 + 400 * (i % 2) from ${g(200)}; insert into orders select '2026-11-10', 600 + 400 * (i % 2) from ${g(200)}; insert into orders select '2026-11-11', 10000 from ${g(5)}`,
    r => r.length === 2 && +r[0].average_order === 800 && +r[1].average_order > 1000 && +r[1].average_without_top_5 === 800 && +r[1].middle_order <= 1000 && +r[1].pct_of_sales_from_top_5 > 20]
};
for (const c of WORK) {
  const db = new PGlite(), [seed, test] = SEED[c.id];
  try { await db.exec(seed); const { rows } = await db.query(c.sql); ok(test(rows), c.id, rows.slice(0, 5)); } catch (e) { ok(false, c.id, e.message); }
  await db.close();
}
console.log(bad ? `${bad} problem(s)` : `OK: all ${WORK.length} queries find their problem`); process.exit(bad ? 1 : 0);
