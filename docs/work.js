// "On the job": ten problems analysts meet at work. Open to everyone in Practice, case numbers 4101 to 4110.
// Same format as cases.js, with two additions. extra = what levels.js holds for the other cases. sql = a query to check for the same problem at work.
// metric.head replaces the built headline when nothing rose or fell. Every query runs in tests/check-sql.mjs against a small copy of the problem.
const WORK = [
{
  id: 'two-reports', title: 'Two reports, two numbers', skillGroup: 'data-quality', skill: 'Joins that drop rows',
  story: 'Petalcart sells plants online. Your new sales dashboard goes live today, and its October total is lower than finance’s.',
  metric: { name: 'October sales', head: 'Your new dashboard is 9% short', kind: 'inrL', cols: ['Finance report', 'Your dashboard'], b: 50000000, a: 45500000, hist: null },
  checks: [
    { n: 'Split by customer type', key: true, t: 'split', money: true, rows: [['Signed-in customers', 45500000, 45500000], ['Guests', 4500000, 0]], note: 'Signed-in customers match to the rupee. Guests are missing completely.' },
    { n: 'How the dashboard is built', key: true, t: 'log', hit: 1, rows: [['Step 1', 'Take every paid order from the orders table.'], ['Step 2', 'Join the customers table, to add each buyer’s city.'], ['Step 3', 'Leave out cancelled orders, as finance does.']] },
    { n: 'Split by payment method', t: 'split', money: true, rows: [['UPI', 30000000, 27300000], ['Card', 12000000, 10920000], ['Cash', 8000000, 7280000]], note: 'All three are short by the same 9%.' },
    { n: 'Split by week', t: 'split', money: true, rows: [['Week 1', 12000000, 10920000], ['Week 2', 12000000, 10920000], ['Week 3', 13000000, 11830000], ['Week 4', 13000000, 11830000]], note: 'Every week is short by the same 9%.' },
    { n: 'Refunds and cancellations', t: 'facts', rows: [['Refunds taken off', '₹2.1M', '₹2.1M'], ['Cancelled orders left out', '1,840', '1,840']] },
    { n: 'Orders and average value', t: 'facts', rows: [['Orders counted', '50,000', '45,500'], ['Average order value', '₹1,000', '₹1,000']], note: 'Whole orders are missing. The ones that are left look normal.' }
  ],
  causes: [
    { t: 'The join drops orders that have no customer record', ok: true },
    { t: 'The dashboard takes off refunds, and finance doesn’t', why: 'Both take off the same ₹2.1M.' },
    { t: 'The last few days haven’t loaded yet', why: 'Late data would leave a hole in the last week. All four weeks are 9% short.' },
    { t: 'One payment method is missing', why: 'All three are there, each short by the same 9%.' },
    { t: 'Finance counts some orders twice', why: 'Then signed-in customers would differ too. They match to the rupee.' }
  ],
  answer: 'Guests have no row in the customers table. An inner join keeps only the orders that find a match, so every guest order disappeared without an error.',
  next: 'Use a left join and show guests as their own group. Count rows and money before and after every join.',
  sql: `-- How many orders, and how much money,
-- would the join drop?
select
  count(*) as orders,
  count(*) filter (where c.id is null)
    as orders_dropped,
  sum(o.amount) as sales,
  sum(o.amount) filter (where c.id is null)
    as sales_dropped
from orders o
left join customers c on c.id = o.customer_id
where o.status = 'paid';`,
  extra: { msg: ['Ishaan, finance lead', 'I have ₹50.0M and you have ₹45.5M. Which one goes to the board at 4?'],
    size: ['One city shows ₹9.1M on the dashboard. If guests are 9% of its real sales too, how much is missing there?', ['₹0.8M', '₹0.9M', '₹4.5M'], 1, '₹9.1M is the 91% that is left. ₹9.1M ÷ 0.91 = ₹10.0M, so ₹0.9M is missing. Taking 9% of ₹9.1M is the usual slip.'],
    decide: ['Ishaan says: “The board meets in an hour. Use my number and delete your dashboard.”', [['Use finance’s number today, and say what the dashboard misses and when it will be fixed', 'You know which number is right and exactly why. That keeps people’s trust in both.'], ['Give the board the average of the two', 'One number is right and one is wrong. The average is wrong too.'], ['Use the dashboard, because it is the newer report', 'It leaves out ₹4.5M of real sales.']]] }
},
{
  id: 'free-cod', title: 'More orders, less profit', skillGroup: 'segments', skill: 'Follow an order to the end',
  story: 'Chowkart sells clothes across India. Orders are at a record, but finance says profit is down.',
  metric: { name: 'Parcels sent back undelivered', kind: 'pct', of: 'orders', nb: 12000, db: 100000, na: 26000, da: 130000, hist: [12.1, 11.9, 12.2, 12.0, 11.8, 12.1] },
  checks: [
    { n: 'Split by payment method', key: true, t: 'rate', rows: [['Paid online', 1600, 40000, 1640, 41000], ['Cash on delivery', 10400, 60000, 24360, 89000]], note: 'Online payers are the same as before. Cash orders got worse, and there are far more of them.' },
    { n: 'What changed', key: true, t: 'log', rows: [['The 1st', 'The ₹49 fee for cash on delivery was removed.'], ['The 3rd', 'A new delivery company took over the south.'], ['The 5th', 'The sale banner moved to the top of the app.']] },
    { n: 'Why parcels came back', t: 'split', own: true, rows: [['Refused at the door', 5200, 17900], ['Nobody answered', 4300, 5500], ['Wrong address', 2500, 2600]], note: 'Most of the increase is people saying no at the door.' },
    { n: 'Split by region', t: 'rate', rows: [['North', 4800, 40000, 10400, 52000], ['South', 3600, 30000, 7800, 39000], ['East and west', 3600, 30000, 7800, 39000]], note: 'Every region went from 12% to 20%.' },
    { n: 'New and returning customers', t: 'rate', rows: [['New', 6000, 40000, 15600, 62000], ['Returning', 6000, 60000, 10400, 68000]], note: 'Both rose, new customers by more.' },
    { n: 'Delivery time', t: 'facts', rows: [['Average wait', '4.1 days', '4.2 days']] },
    { n: 'Product complaints', t: 'facts', rows: [['Per 1,000 orders', '14', '14']] }
  ],
  causes: [
    { t: 'Free cash on delivery brought orders people weren’t sure about', ok: true },
    { t: 'The new delivery company is doing a bad job', why: 'It only covers the south. Every region rose by the same amount.' },
    { t: 'Deliveries got slower and people lost patience', why: 'The average wait went from 4.1 to 4.2 days.' },
    { t: 'The clothes don’t look like the photos', why: 'Then online payers would send back more too, and complaints would rise. Neither did.' },
    { t: 'New customers type the wrong address', why: 'Wrong addresses only went from 2,500 to 2,600.' }
  ],
  answer: 'The ₹49 fee made people think before they ordered. Without it, cash orders grew by 29,000, and far more were refused at the door. The shop pays for shipping both ways.',
  next: 'Report orders that were delivered and kept, not orders placed. Then test a small cash fee against a discount for paying online.',
  sql: `-- Orders can go up while profit goes down.
-- Show both, and skip parcels still on the way.
select
  date_trunc('week', ordered_at)::date as week,
  payment_method,
  count(*) as orders,
  round(100.0 * avg((status = 'sent_back')::int), 1)
    as pct_sent_back,
  sum(case when status = 'delivered'
      then margin else -return_cost end) as profit
from orders
where status in ('delivered', 'sent_back')
group by 1, 2
order by 1, 2;`,
  extra: { msg: ['Kunal, growth head', '130,000 orders, our best week ever! I’m keeping cash on delivery free.'],
    size: ['A parcel that comes back costs ₹120 in shipping. They went from 12,000 to 26,000 a week. What is the extra weekly cost?', ['₹1.4M', '₹1.7M', '₹3.1M'], 1, '14,000 extra × ₹120 = ₹1.68M. ₹3.1M is the cost of all 26,000, not the extra.'],
    decide: ['Kunal says: “Orders are my target, and they’re up 30%.”', [['Test a small cash fee against a discount for paying online, and judge both on profit', 'It may keep some of the new customers without paying for so many refusals.'], ['Keep it free, because more orders means more customers', 'More than one in four cash parcels now comes back, and you pay for shipping both ways.'], ['Stop cash on delivery', 'It is two thirds of orders, and most of them are still delivered.']]] }
},
{
  id: 'lucky-city', title: 'The test that won in one city', skillGroup: 'experiments', skill: 'Checking many groups',
  story: 'Dabba Days delivers lunches. Its new menu page made no difference across 20 cities, but the team has found one where it won.',
  metric: { name: 'Orders per visit in Nagpur', kind: 'pct', of: 'visits', cols: ['Old page', 'New page'], nb: 250, db: 5000, na: 300, da: 5000, hist: null },
  checks: [
    { n: 'City by city', key: true, t: 'facts', cols: ['', 'Cities'], rows: [['New page clearly better', '', '1'], ['No clear difference', '', '18'], ['Old page clearly better', '', '1']], note: '“Clearly” means p is under 0.05. One city won, and another lost.' },
    { n: 'Nagpur, tested again', key: true, t: 'rate', own: true, rows: [['Two weeks later', 251, 5000, 252, 5000]], note: 'Same city, same pages, new visitors. The gap is gone.' },
    { n: 'Statistical significance', t: 'facts', cols: ['', 'Nagpur'], rows: [['p-value', '', '0.03'], ['Planned length reached', '', 'Yes']], note: 'If Nagpur were the only city you looked at, this would be good evidence.' },
    { n: 'Nagpur by device', t: 'rate', rows: [['Phone', 200, 4000, 240, 4000], ['Laptop', 50, 1000, 60, 1000]], note: 'Both show the same gap.' },
    { n: 'What changed', t: 'log', rows: [['Week 1', 'A popular local kitchen joined in Nagpur, on both pages.'], ['Week 1', 'The lunch cut-off moved to 11:30 in every city.'], ['Week 2', 'Nagpur had two days of heavy rain.']] },
    { n: 'Size of each group', t: 'facts', rows: [['Visits', '5,000', '5,000'], ['People', '3,480', '3,510']], note: 'The split is even, as planned.' }
  ],
  causes: [
    { t: 'Luck. Look at 20 cities and one can win by chance', ok: true },
    { t: 'People in Nagpur really do prefer the new page', why: 'When the same test ran again in Nagpur, the gap was gone.' },
    { t: 'The new kitchen brought in more orders', why: 'It was on both pages, so it can’t explain a gap between them.' },
    { t: 'The new page works better on phones', why: 'Phones and laptops showed the same gap, and the other cities have phones too.' },
    { t: 'The two groups were not the same size', why: 'Both had 5,000 visits and about 3,500 people.' }
  ],
  answer: 'With p = 0.03, a gap this big turns up about 3 times in 100 when the pages are equally good. Look at 20 cities and at least one false result is likely.',
  next: 'Choose the groups you’ll look at before the test starts. Anything you find later is an idea for the next test, not a result.',
  sql: `-- Every city at once, with a stricter bar
-- because you are looking 20 times.
with c as (
  select
    city,
    count(*) filter (where page = 'old') as n_old,
    count(*) filter (where page = 'new') as n_new,
    avg(ordered::int) filter (where page = 'old')
      as p_old,
    avg(ordered::int) filter (where page = 'new')
      as p_new,
    avg(ordered::int) as p
  from visits
  group by city
), scored as (
  select *,
    (p_new - p_old) / sqrt(
      p * (1 - p) * (1.0 / n_old + 1.0 / n_new)
    ) as z
  from c
)
select
  city,
  round(100 * p_old, 1) as old_pct,
  round(100 * p_new, 1) as new_pct,
  round(z, 2) as z,
  -- p under 0.05
  abs(z) > 1.96 as passes_alone,
  -- p under 0.05 / 20
  abs(z) > 3.02 as passes_20_looks
from scored
order by scored.z desc;`,
  extra: { msg: ['Vivek, product manager', 'Flat overall, but Nagpur is up 20% with p = 0.03! I’m launching it there tonight.'],
    size: ['You check 20 cities. In each one, luck alone gives a false result 5% of the time. What is the chance of at least one false result?', ['5%', '64%', '100%'], 1, '1 − 0.95²⁰ = 64%. At least one false result is more likely than none.'],
    decide: ['Vivek says: “It’s only one city. Where’s the harm in launching it there?”', [['Don’t launch. The second test in Nagpur showed no gap', 'A real effect shows up twice. Two versions of a page are extra work, here for no gain.'], ['Launch it in Nagpur, since it can’t hurt', 'You would maintain a second page for a gain that disappeared when you checked.'], ['Look at more groups until you find a stronger winner', 'Look at enough groups and something always wins. That is how this started.']]] }
},
{
  id: 'missing-sizes', title: 'Plenty in stock, fewer orders', skillGroup: 'funnel', skill: 'An average that hides the gap',
  story: 'Tantu Lane sells kurtas online. Visits are normal and the stock report is green, but fewer people are buying.',
  metric: { name: 'Kurta orders', kind: 'count', b: 24000, a: 19200, hist: [23600, 24100, 23800, 24300, 23900, 24200] },
  checks: [
    { n: 'Order funnel', key: true, t: 'split', own: true, rows: [['Visited', 600000, 603000], ['Opened a product', 240000, 241000], ['Chose a size', 96000, 77600], ['Added to cart', 40000, 32300], ['Ordered', 24000, 19200]], note: 'People still open products. Fewer of them choose a size.' },
    { n: 'Stock by size', key: true, t: 'facts', rows: [['S', '94%', '95%'], ['M', '93%', '41%'], ['L', '92%', '38%'], ['XL', '95%', '96%'], ['XXL', '96%', '96%']], note: 'This is the share of products that have each size. M and L have mostly run out.' },
    { n: 'The stock report', t: 'facts', rows: [['Products in stock', '97%', '97%'], ['Products on the site', '4,200', '4,350']], note: 'A product counts as in stock if any size is left.' },
    { n: 'Split by size', t: 'split', rows: [['S', 3000, 3020], ['M', 8400, 5900], ['L', 7600, 5230], ['XL', 3200, 3230], ['XXL', 1800, 1820]], note: 'S, XL and XXL sell as they did before.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'The size guide moved below the photos.'], ['Tuesday', 'The factory said its next delivery is 3 weeks late.'], ['Thursday', 'A rival started a 30% off sale.']] },
    { n: 'Split by price', t: 'split', rows: [['Under ₹600', 11000, 8800], ['₹600 to ₹1,200', 9000, 7200], ['Over ₹1,200', 4000, 3200]], note: 'Every price band is down by the same 20%.' },
    { n: 'Split by platform', t: 'split', rows: [['Android', 16000, 12800], ['iPhone', 5000, 4000], ['Web', 3000, 2400]], note: 'All three are down by the same 20%.' }
  ],
  causes: [
    { t: 'The sizes most people wear are out of stock', ok: true },
    { t: 'A rival’s sale is pulling people away', why: 'Visits and product views held steady, and S and XL sell as before.' },
    { t: 'Kurtas have become too expensive', why: 'Cheap and expensive kurtas fell by the same 20%.' },
    { t: 'People can’t find the size guide any more', why: 'That would hurt every size. S, XL and XXL sell as before.' },
    { t: 'The app breaks when you choose a size', why: 'Android, iPhone and web fell equally, and only M and L are affected.' }
  ],
  answer: 'M and L are two thirds of sales, and most products have run out of them. The report counts a product as in stock if any size is left, so it stayed green.',
  next: 'Measure stock by what people buy, size by size. Reorder M and L first, and let shoppers ask for an alert on a missing size.',
  sql: `-- Stock the way shoppers feel it:
-- weighted by what sells.
with demand as (
  select product_id, size, count(*) as sold
  from order_items
  where ordered_at >= current_date - 90
  group by 1, 2
), joined as (
  select d.size, d.sold,
    (coalesce(s.units, 0) > 0)::int as has_stock
  from demand d
  left join stock s
    on s.product_id = d.product_id
    and s.size = d.size
)
select
  coalesce(size, 'All sizes') as size,
  sum(sold) as sold_90_days,
  round(100.0 * avg(has_stock), 1)
    as pct_products_in_stock,
  round(100.0 * sum(sold * has_stock)
    / sum(sold), 1) as pct_demand_in_stock
from joined
group by rollup (size)
order by sold_90_days desc;`,
  extra: { msg: ['Tara, category head', 'Stock is at 97% and traffic is fine. So why are orders down 20%?'],
    size: ['M and L lose 4,870 orders a week, at ₹800 each. The next delivery is 3 weeks away. How much is at stake?', ['₹3.9M', '₹11.7M', '₹46.1M'], 1, '4,870 × ₹800 × 3 = ₹11.7M. One week alone is ₹3.9M.'],
    decide: ['Tara says: “Let’s run 20% off this weekend to bring orders back.”', [['Hold the sale. Rush M and L, and let shoppers ask for an alert', 'More visitors can’t buy a size you don’t have.'], ['Run the sale on everything', 'You would cut the price of sizes that sell anyway, and M and L would still be missing.'], ['Wait 3 weeks for the factory', 'That costs about ₹11.7M in orders. Ask what a faster delivery costs first.']]] }
},
{
  id: 'young-trials', title: 'The month that won’t pay', skillGroup: 'cohorts', skill: 'Compare at the same age',
  story: 'Ledgerly sells accounting software with a free trial. Today is 5 November, and October’s joiners look far worse than September’s.',
  metric: { name: 'Trial-to-paid rate', kind: 'pct', of: 'trials', cols: ['Joined in Sept', 'Joined in Oct'], nb: 2160, db: 12000, na: 1344, da: 12800, hist: [18.1, 17.8, 18.2, 18.0, 17.9, 18.1] },
  checks: [
    { n: 'How long people take to pay', key: true, t: 'facts', cols: ['', 'Have paid by then'], rows: [['5 days after joining', '', '20%'], ['10 days', '', '35%'], ['30 days', '', '85%'], ['60 days', '', '100%']], note: 'This is out of everyone who ever pays. Most people take weeks.' },
    { n: 'Both months at the same age', key: true, t: 'facts', rows: [['Paid within 5 days of joining', '3.6%', '3.7%']], note: 'Everyone in both months has had 5 days, so this is a fair comparison.' },
    { n: 'What changed', t: 'log', rows: [['2 October', 'The price went from ₹499 to ₹599 a month.'], ['9 October', 'The trial page got a new design.'], ['15 October', 'Ads started in smaller cities.']] },
    { n: 'Split by city size', t: 'rate', rows: [['Large cities', 1440, 8000, 819, 7800], ['Small cities', 720, 4000, 525, 5000]], note: 'Both are down by the same amount.' },
    { n: 'First week of the trial', t: 'facts', rows: [['Sent an invoice', '41%', '41%'], ['Days active', '3.1', '3.1']], note: 'October’s joiners use the product just as much.' },
    { n: 'Why people say no', t: 'facts', rows: [['Too expensive', '22%', '23%'], ['Missing a feature', '31%', '30%'], ['Chose a rival', '12%', '12%'], ['Other', '35%', '35%']] }
  ],
  causes: [
    { t: 'Many October joiners haven’t had time to pay yet', ok: true },
    { t: 'The price rise put people off', why: 'At the same age, October pays as often as September, even at the new price.' },
    { t: 'Ads in smaller cities brought weaker customers', why: 'Large and small cities fell by the same amount.' },
    { t: 'The new trial page attracts the wrong people', why: 'October’s joiners use the product just as much in their first week.' },
    { t: 'A rival is winning them over', why: 'The share who chose a rival stayed at 12%.' }
  ],
  answer: 'People take up to 60 days to pay, and some October joiners have had only 5. At the same age, the two months match.',
  next: 'Compare months at a fixed age, such as paid within 30 days, and leave out anyone who hasn’t had 30 days yet.',
  sql: `-- Compare join months at the same age, and only
-- count people who have had the full 30 days.
select
  date_trunc('month', joined_at)::date as joined,
  count(*) as trials,
  round(100.0 * count(*) filter (
    where paid_at <= joined_at + interval '30 days'
  ) / count(*), 1) as pct_paid_in_30_days
from trials
where joined_at < current_date - 30
group by 1
order by 1;`,
  extra: { msg: ['Pallavi, pricing', 'I raised the price on the 2nd, and now only 10.5% pay. Do I reverse it today?'],
    size: ['By day 5, 3.6% of September’s joiners had paid. Now it is 18%. October has 3.7% at day 5. Where will it get to on the same path?', ['10.5%', '14.3%', '18.5%'], 2, '18% × 3.7 ÷ 3.6 = 18.5%.'],
    decide: ['Pallavi says: “The chart is red, and the board sees it on Friday.”', [['Show both months at 5 days, and give the date when October can be judged', 'It is a fair comparison today, with a clear date for the full answer.'], ['Reverse the price to be safe', 'You would give up a price rise that shows no harm so far.'], ['Take October off the chart and say nothing', 'They will ask where it went. A fair number is better than a missing one.']]] }
},
{
  id: 'brand-ads', title: 'The ad that sells everything', skillGroup: 'mix', skill: 'Who gets the credit?',
  story: 'Panhandle sells kitchenware online. The ads team had its best week ever and wants a bigger budget.',
  metric: { name: 'Orders from search ads', kind: 'count', b: 4000, a: 7000, hist: [3900, 4050, 3950, 4000, 4100, 3980] },
  checks: [
    { n: 'All orders by source', key: true, t: 'split', own: true, rows: [['Search ads', 4000, 7000], ['Free search results', 9000, 6050], ['Typed our address', 5000, 4980], ['Email', 2000, 1990], ['All orders', 20000, 20020]], note: 'Ads gained 3,000 orders. Free search lost almost the same number.' },
    { n: 'What people typed before the ad', key: true, t: 'split', rows: [['Our name, “panhandle”', 500, 3450], ['Products, “steel kadai”', 3500, 3550]], note: 'Nearly all the growth is from people who typed our name.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'The search ads budget doubled.'], ['Monday', 'New ads went live, with 10% off in the text.'], ['Wednesday', 'The steel range came back into stock.']] },
    { n: 'The ads report', t: 'facts', rows: [['Spend', '₹200,000', '₹400,000'], ['Cost per order', '₹50', '₹57'], ['People who click the ad', '4%', '11%']], note: 'On its own, this looks like a great week.' },
    { n: 'New and returning buyers', t: 'split', rows: [['New', 2200, 2330], ['Returning', 1800, 4670]], note: 'Most of the extra orders are from people who had bought before.' },
    { n: 'Searches for our name', t: 'facts', rows: [['Searches', '41,000', '41,200']] },
    { n: 'Split by device', t: 'split', rows: [['Phone', 2800, 4900], ['Laptop', 1200, 2100]], note: 'Both are up by the same 75%.' }
  ],
  causes: [
    { t: 'The ads take credit for people who were coming anyway', ok: true },
    { t: 'The 10% off ads are winning new customers', why: 'New buyers rose by only 130, and total orders stayed at 20,000.' },
    { t: 'The steel range is selling again', why: 'Ads for product words barely moved, and total orders are flat.' },
    { t: 'More people have heard of the shop', why: 'Searches for its name went from 41,000 to 41,200.' },
    { t: 'People are moving from laptops to phones', why: 'Phone and laptop orders grew by the same 75%.' }
  ],
  answer: 'The ads now show when someone types the shop’s own name. People who used to click the free result click the ad instead, so the shop pays for orders it already had.',
  next: 'Judge ads on extra orders, not on the orders they claim. Turn off ads on your own name in a few cities for two weeks, and compare total orders.',
  sql: `-- Did the channel grow, or did orders only move?
-- The last row is the total.
with w as (
  select
    coalesce(source, 'unknown') as source,
    (date_trunc('week', now())::date
      - date_trunc('week', ordered_at)::date) / 7
      as weeks_ago
  from orders
)
select
  coalesce(source, 'ALL ORDERS') as source,
  count(*) filter (where weeks_ago = 2)
    as week_before,
  count(*) filter (where weeks_ago = 1)
    as last_week
from w
group by rollup (source)
order by grouping(source), last_week desc;`,
  extra: { msg: ['Rhea, ads manager', 'Orders from my ads are up 75%, at only ₹57 each. Can I double the budget again?'],
    size: ['Ad spend rose by ₹200,000. Total orders rose by 20. What did each extra order really cost?', ['₹57', '₹67', '₹10,000'], 2, '₹200,000 ÷ 20 = ₹10,000. The ₹57 divides by orders the shop already had.'],
    decide: ['Rhea says: “If we stop, rivals will take the top spot on our name.”', [['Turn it off in a few cities for two weeks, and compare total orders', 'It checks her worry with evidence, at little cost.'], ['Keep paying, to be safe', '₹200,000 a week is a lot for 20 extra orders and a worry nobody has checked.'], ['Stop all search ads today', 'Product words bring 3,550 orders from people who didn’t ask for you by name. That is a separate question.']]] }
},
{
  id: 'noisy-city', title: 'One bad week in Jaipur', skillGroup: 'data-quality', skill: 'Signal or noise?',
  story: 'Scrubly books home cleaners in 24 cities. On Monday morning, one small city turned red on the dashboard.',
  metric: { name: 'Jaipur’s booking rate', kind: 'pct', of: 'visits', nb: 18, db: 300, na: 12, da: 300, hist: [4.3, 6.7, 5.0, 3.7, 6.3, 4.7] },
  checks: [
    { n: 'Jaipur’s last 8 weeks', key: true, t: 'facts', cols: ['', 'Bookings'], rows: [['7 weeks ago', '', '13'], ['6 weeks ago', '', '20'], ['5 weeks ago', '', '15'], ['4 weeks ago', '', '11'], ['3 weeks ago', '', '19'], ['2 weeks ago', '', '14'], ['Last week', '', '18'], ['This week', '', '12']], note: 'Each week has about 300 visits. Bookings jump between 11 and 20.' },
    { n: 'The other 23 cities', key: true, t: 'facts', rows: [['Booking rate, all together', '5.1%', '5.1%'], ['Cities up by a quarter or more', '5', '4'], ['Cities down by a quarter or more', '4', '5']], note: 'Small cities jump like this every week, in both directions.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'Prices in Jaipur went up by ₹20.'], ['Tuesday', 'A rival put up posters across Jaipur.'], ['Thursday', 'The booking page got a new photo.']] },
    { n: 'Cities with the same price rise', t: 'rate', own: true, rows: [['Lucknow', 17, 300, 18, 300], ['Indore', 15, 310, 16, 305]], note: 'Neither city fell.' },
    { n: 'Jaipur booking funnel', t: 'split', own: true, rows: [['Visited', 300, 300], ['Picked a time', 60, 53], ['Saw the price', 36, 30], ['Booked', 18, 12]], note: 'Each step is a few people lower. No single step broke.' },
    { n: 'Split by service', t: 'rate', rows: [['Home cleaning', 12, 200, 8, 200], ['Sofa cleaning', 6, 100, 4, 100]], note: 'Both fell by a third. Look at how few bookings that is.' },
    { n: 'Cleaners in Jaipur', t: 'facts', rows: [['Free each day', '14', '14']] }
  ],
  causes: [
    { t: 'Nothing. A small city moves this much in a normal month', ok: true },
    { t: 'The ₹20 price rise put people off', why: 'Lucknow and Indore had the same rise, and neither fell.' },
    { t: 'The rival’s posters took customers', why: 'There is no unusual drop to explain. 12 bookings is inside Jaipur’s usual 11 to 20.' },
    { t: 'The booking page broke', why: 'A broken page shows up at one step. Here every step is a few people lower.' },
    { t: 'There weren’t enough cleaners', why: 'The same 14 were free each day.' }
  ],
  answer: 'With about 15 bookings a week, a swing of 5 or 6 is normal. In 24 cities, one of the small ones will look like a crisis almost every Monday.',
  next: 'Draw the usual range on the chart, and raise an alert only when a city leaves it. For small cities, look at 4 weeks together.',
  sql: `-- Is this week outside the city's usual range?
with weekly as (
  select
    date_trunc('week', visited_at)::date as week,
    count(*) filter (where booked) as bookings
  from visits
  where city = 'Jaipur'
  group by 1
), ranged as (
  select week, bookings,
    avg(bookings) over past as usual,
    stddev_samp(bookings) over past as spread
  from weekly
  window past as (
    order by week
    rows between 8 preceding and 1 preceding
  )
)
select
  week,
  bookings,
  round(usual - 2 * spread, 1) as usual_low,
  round(usual + 2 * spread, 1) as usual_high,
  abs(bookings - usual) > 2 * spread
    as worth_a_look
from ranged
order by week desc;`,
  extra: { msg: ['Neel, city manager', 'Bookings fell by a third in one week! Should I cancel the price rise?'],
    size: ['Jaipur averages 15 bookings a week. A rough usual range is the average, plus or minus 2 × its square root. What is it?', ['11 to 19', '7 to 23', '0 to 30'], 1, '√15 is about 3.9, and twice that is about 8. 15 ± 8 gives 7 to 23, so 12 is well inside.'],
    decide: ['Neel says: “I can’t tell my boss it’s nothing. Give me a reason.”', [['Say that 12 is inside the usual range, and agree on the number that would worry you both', 'It is an honest answer he can repeat, with a clear trigger for next time.'], ['Say it was probably the price rise', 'The data doesn’t show that, and someone may cancel a price that works.'], ['Ask for a week to look into it', 'You would spend a week looking for a cause that isn’t there.']]] }
},
{
  id: 'closed-tickets', title: 'The fastest support team ever', skillGroup: 'funnel', skill: 'What does the target reward?',
  story: 'Payrolla makes payroll software. Its support team closed more tickets than ever before.',
  metric: { name: 'Support tickets closed', kind: 'count', b: 5000, a: 7500, hist: [4900, 5050, 4950, 5000, 5100, 4980] },
  checks: [
    { n: 'After a ticket is closed', key: true, t: 'split', own: true, rows: [['Closed', 5000, 7500], ['Customer wrote back in 3 days', 400, 2950], ['Stayed closed', 4600, 4550]], note: 'Nearly all the extra tickets came back. The number that stayed closed went down.' },
    { n: 'What changed', key: true, t: 'log', rows: [['Monday', 'Agents began to get ₹20 for each ticket they close.'], ['Monday', 'A new help centre opened.'], ['Wednesday', 'Two agents joined the team.']] },
    { n: 'New problems reported', t: 'facts', rows: [['Problems', '5,050', '5,080']] },
    { n: 'Work on each ticket', t: 'facts', rows: [['Minutes spent', '14 min', '8 min'], ['Replies before closing', '3.2', '1.4']], note: 'Agents close tickets after fewer replies.' },
    { n: 'Split by team', t: 'split', rows: [['Billing', 2000, 3000], ['Technical', 2000, 3000], ['Accounts', 1000, 1500]], note: 'Every team is up by half.' },
    { n: 'Split by agent', t: 'split', rows: [['Two new agents', 0, 310], ['Everyone else', 5000, 7190]], note: 'The new agents are a small part of it.' },
    { n: 'The help centre', t: 'facts', rows: [['Visits', '9,000', '9,300'], ['Articles read per visit', '1.6', '1.6']] }
  ],
  causes: [
    { t: 'Tickets are closed before the problem is solved', ok: true },
    { t: 'The help centre now answers the easy questions', why: 'Visits barely moved, and it wouldn’t make customers write back more.' },
    { t: 'Two new agents added capacity', why: 'They closed 310 of the 2,500 extra tickets.' },
    { t: 'Customers had more problems this week', why: 'New problems were almost flat, at about 5,000.' },
    { t: 'The team got better at solving problems', why: 'Tickets that stayed closed fell from 4,600 to 4,550.' }
  ],
  answer: 'The bonus pays for closing, so agents close early and customers write back. Each time, the same problem is counted again.',
  next: 'Count a ticket as solved only if the customer doesn’t write back in 3 days. Whenever a number becomes a target, watch a second number that shows the damage.',
  sql: `-- Closed is not solved.
-- Count the tickets that stayed closed.
with c as (
  select
    t.closed_at,
    exists (
      select 1
      from messages m
      where m.ticket_id = t.ticket_id
        and m.sender = 'customer'
        and m.sent_at > t.closed_at
        and m.sent_at
          <= t.closed_at + interval '3 days'
    ) as came_back
  from ticket_closures t
  -- give everyone 3 days to write back
  where t.closed_at < now() - interval '3 days'
)
select
  date_trunc('week', closed_at)::date as week,
  count(*) as closed,
  count(*) filter (where not came_back)
    as stayed_closed,
  round(100.0 * avg(came_back::int), 1)
    as pct_came_back
from c
group by 1
order by 1;`,
  extra: { msg: ['Harsh, support head', '7,500 closed, up 50%! The bonus is working. Can I extend it to the chat team?'],
    size: ['The bonus is ₹20 for each of 7,500 closed tickets, but only 4,550 stayed closed. What did each solved ticket cost in bonuses?', ['₹20', '₹33', '₹51'], 1, '7,500 × ₹20 = ₹150,000. ₹150,000 ÷ 4,550 = ₹33.'],
    decide: ['Harsh says: “The team loves the bonus. I can’t take it away.”', [['Keep a bonus, but pay it for tickets that stay closed for 3 days', 'It rewards the thing you want, and the team keeps its bonus.'], ['Keep it as it is, and ask agents to be careful', 'You would ask for one thing and pay for the opposite.'], ['Limit how many tickets each agent can close', 'Agents would still be paid for closing early, up to the limit.']]] }
},
{
  id: 'wishlist', title: 'The feature that triples sales', skillGroup: 'experiments', skill: 'Cause or coincidence?',
  story: 'Nooksy sells home decor. People who use its wishlist buy far more, so the team wants to push it on everyone.',
  metric: { name: 'Shoppers who bought this month', head: 'Wishlist users buy 3 times as often', kind: 'pct', of: 'shoppers', cols: ['No wishlist', 'Uses wishlist'], nb: 4000, db: 80000, na: 3000, da: 20000, hist: null },
  checks: [
    { n: 'The same people, before the wishlist', key: true, t: 'facts', rows: [['Bought in a month', '5.0%', '14.8%']], note: 'This is from the month before the wishlist launched.' },
    { n: 'A test on random shoppers', key: true, t: 'rate', own: true, cols: ['Not prompted', 'Prompted'], rows: [['Used the wishlist', 4000, 20000, 6800, 20000], ['Bought this month', 1400, 20000, 1406, 20000]], note: 'Half of 40,000 random shoppers were asked to try the wishlist. Many did.' },
    { n: 'Statistical significance', t: 'facts', cols: ['', 'Result'], rows: [['p-value', '', 'Under 0.001'], ['Shoppers compared', '', '100,000']], note: 'The gap is not luck. This doesn’t say what causes it.' },
    { n: 'Split by time as a customer', t: 'rate', rows: [['Joined this year', 1200, 40000, 600, 5000], ['Joined earlier', 2800, 40000, 2400, 15000]], note: 'The gap is there in both groups.' },
    { n: 'What else they do', t: 'facts', rows: [['Visits a month', '2.1', '6.4'], ['Items viewed', '9', '31'], ['Opened a sale email', '11%', '38%']], note: 'Wishlist users do more of everything.' },
    { n: 'What changed', t: 'log', rows: [['March', 'The wishlist launched.'], ['May', 'It began to send price-drop alerts.'], ['June', 'The yearly sale began.']] },
    { n: 'Split by device', t: 'rate', rows: [['App', 3000, 50000, 2500, 16000], ['Website', 1000, 30000, 500, 4000]], note: 'The gap is there on both.' }
  ],
  causes: [
    { t: 'People who already love the shop are the ones who use it', ok: true },
    { t: 'The wishlist makes people buy more', why: 'These people bought just as often before it existed. In the random test, more wishlists brought no more sales.' },
    { t: 'Price-drop alerts bring people back to buy', why: 'Then the prompted shoppers would have bought more. They didn’t.' },
    { t: 'Wishlist users have been customers for longer', why: 'The gap is just as clear among people who joined this year.' },
    { t: 'The gap is only luck', why: 'With 100,000 shoppers and p under 0.001, luck is a very unlikely explanation.' }
  ],
  answer: 'Keen shoppers use the wishlist, and keen shoppers buy a lot. One doesn’t cause the other: random people who were asked to use it bought no more.',
  next: 'Before you say that a feature drives sales, check what its users did before they had it. Then test it on random people.',
  sql: `-- What did today's wishlist users do
-- before the wishlist existed?
-- It launched in March: compare Feb and June.
with months as (
  select
    shopper_id,
    bool_or(ordered_at >= '2026-02-01'
      and ordered_at < '2026-03-01') as feb,
    bool_or(ordered_at >= '2026-06-01'
      and ordered_at < '2026-07-01') as june
  from orders
  group by shopper_id
), people as (
  select
    s.id in (select shopper_id from wishlist_items)
      as uses_wishlist,
    coalesce(m.feb, false)::int as bought_before,
    coalesce(m.june, false)::int as bought_after
  from shoppers s
  left join months m on m.shopper_id = s.id
  -- only people who were there for both months
  where s.joined_at < '2026-02-01'
)
select
  uses_wishlist,
  count(*) as shoppers,
  round(100.0 * avg(bought_before), 1)
    as pct_bought_before,
  round(100.0 * avg(bought_after), 1)
    as pct_bought_after
from people
group by 1
order by 1;`,
  extra: { msg: ['Simran, product manager', 'Wishlist users buy 3 times as often. If everyone used it, we’d triple sales. Agree?'],
    size: ['In the random test, 1,406 of the 20,000 prompted shoppers bought. In the other 20,000 it was 1,400. What was the real lift?', ['0.4%', '3%', '200%'], 0, '1,406 ÷ 1,400 − 1 = 0.4%. The 200% compares keen shoppers with everyone else.'],
    decide: ['Simran says: “The link is huge. I’m putting it at the top of the homepage.”', [['Keep that space for something that passed a random test', 'This idea had its test. More people used the wishlist, and sales didn’t move.'], ['Go ahead, since it can’t hurt', 'It is the best space on the site, and the test says this would earn nothing.'], ['Remove the wishlist, since it doesn’t sell', 'Your keenest shoppers like it. It doesn’t add sales, but taking it away could annoy them.']]] }
},
{
  id: 'bulk-order', title: 'Everyone is spending more', skillGroup: 'segments', skill: 'Average or typical?',
  story: 'Deskmate sells office supplies online. The average order just hit a record, a week after a change to free delivery.',
  metric: { name: 'Average order value', kind: 'inr', of: 'orders', nb: 16000000, db: 20000, na: 20400000, da: 20400, hist: [795, 805, 790, 810, 800, 798] },
  checks: [
    { n: 'Split by order size', key: true, t: 'rate', rows: [['Under ₹500', 2580000, 8600, 2631000, 8770], ['₹500 to ₹2,000', 9180000, 10200, 9360000, 10400], ['Over ₹2,000', 4240000, 1200, 8409000, 1230]], note: 'Small and medium orders are worth the same as before. Only the top group jumped.' },
    { n: 'The five biggest orders', key: true, t: 'facts', cols: ['', 'This week'], rows: [['Brightway Schools', '', '₹1,240,000'], ['Brightway Schools', '', '₹980,000'], ['Brightway Schools', '', '₹760,000'], ['Brightway Schools', '', '₹610,000'], ['Brightway Schools', '', '₹470,000']], note: 'Last week’s biggest order was ₹9,800.' },
    { n: 'The middle order', t: 'facts', rows: [['Half of orders are below', '₹610', '₹612']], note: 'This is the median: the order in the middle when you line them all up.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'Free delivery now starts at ₹799, up from ₹499.'], ['Tuesday', 'The homepage began to offer bundles.'], ['Wednesday', 'Printer ink went up by 4%.']] },
    { n: 'Orders around ₹799', t: 'facts', rows: [['₹700 to ₹798', '1,480', '1,490'], ['₹799 to ₹899', '1,310', '1,325']], note: 'People are not adding items to get free delivery.' },
    { n: 'New and returning customers', t: 'rate', rows: [['New', 4800000, 6000, 8910000, 6105], ['Returning', 11200000, 14000, 11490000, 14295]], note: 'The jump is all in new customers.' },
    { n: 'Bundles', t: 'facts', cols: ['', 'This week'], rows: [['Orders with a bundle', '', '212'], ['Their average value', '', '₹940']] }
  ],
  causes: [
    { t: 'One buyer placed a few huge orders', ok: true },
    { t: 'People add more items to get free delivery', why: 'Orders just above ₹799 barely changed.' },
    { t: 'Bundles are a success', why: 'Only 212 of 20,400 orders had one, at a normal value.' },
    { t: 'Higher prices made every order cost more', why: 'One product rose by 4%. Small and medium orders are worth the same as before.' },
    { t: 'New customers spend more than regulars', why: 'Without the five school orders, new customers spend about ₹795, like everyone else.' }
  ],
  answer: 'One group of schools placed five orders worth ₹4.06M. Without them the average is ₹801, almost the same as last week.',
  next: 'Show the middle order beside the average, and give bulk orders their own line. Then ask sales whether the schools will order again.',
  sql: `-- Average, middle order, and how much of
-- sales comes from the five biggest orders.
with o as (
  select
    date_trunc('week', ordered_at)::date as week,
    amount,
    row_number() over (
      partition by date_trunc('week', ordered_at)
      order by amount desc
    ) as place
  from orders
)
select
  week,
  count(*) as orders,
  round(avg(amount)) as average_order,
  percentile_cont(0.5)
    within group (order by amount) as middle_order,
  round(avg(amount) filter (where place > 5))
    as average_without_top_5,
  round(100.0
    * sum(amount) filter (where place <= 5)
    / sum(amount), 1) as pct_of_sales_from_top_5
from o
group by 1
order by 1;`,
  extra: { msg: ['Zoya, growth lead', '₹1,000 an order! My free delivery change worked. Shall I raise the limit to ₹999?'],
    size: ['Sales were ₹20.4M from 20,400 orders. Five of those orders add up to ₹4.06M. What is the average without them?', ['₹801', '₹1,000', '₹1,200'], 0, '(₹20.4M − ₹4.06M) ÷ 20,395 = ₹801.'],
    decide: ['Zoya says: “It went up the week I changed it. That’s the proof.”', [['Keep ₹799 for now, and judge it on the middle order', 'A delivery limit should move ordinary orders. So far they haven’t moved.'], ['Raise it to ₹999', 'There is no sign that ₹799 worked, and a higher limit could put people off.'], ['Go back to ₹499', 'Nothing got worse either. One week is too soon to undo it.']]] }
}
];
if (typeof module !== 'undefined') module.exports = { WORK };
