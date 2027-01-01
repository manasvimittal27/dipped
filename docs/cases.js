// Every case is invented. Numbers are checked by tests/check-cases.mjs, so splits always add up to the headline.
// Check types: split [label, before, after] · rate [label, numBefore, denBefore, numAfter, denAfter] · facts [label, before, after] (text) · log (text)
// own: true  = the rows measure something other than the headline, so they are not summed against it.
// skillGroup = the skill it counts towards in the report (see skills.js).
// key: true  = on the shortest logical path. Par is the number of key checks.
const CASES = [
{
  id: 'upi-picker', title: 'The missing orders', skillGroup: 'funnel', skill: 'Segment first, then find the step',
  story: 'Tiffin Tap delivers food in 40 cities. The ops head wants an answer before lunch.',
  metric: { name: 'Weekly orders', kind: 'count', b: 200000, a: 184000, hist: [193000, 196000, 195000, 198000, 199000, 201000] },
  checks: [
    { n: 'Split by platform', key: true, t: 'split', rows: [['Android', 130000, 114400], ['iPhone', 54000, 53700], ['Web', 16000, 15900]], note: 'Almost the whole drop is on Android.' },
    { n: 'Android order funnel', key: true, t: 'split', own: true, rows: [['Opened app', 1000000, 1002000], ['Opened a menu', 620000, 621000], ['Added to cart', 260000, 260500], ['Started payment', 156000, 156300], ['Order placed', 130000, 114400]], note: 'People still reach payment. Fewer of them get through it.' },
    { n: 'What changed', key: true, t: 'log', rows: [['Monday', 'Android 8.2 reached everyone, with a new screen for choosing a UPI app.'], ['Tuesday', 'A rival app started a 50% discount.'], ['Wednesday', 'The spring ad campaign ended.']] },
    { n: 'Split by payment method', t: 'split', rows: [['UPI', 120000, 104600], ['Card', 40000, 39800], ['Cash', 40000, 39600]], note: 'UPI carries nearly all of the loss.' },
    { n: 'Split by city size', t: 'split', rows: [['Large cities', 110000, 101200], ['Mid-size cities', 60000, 55200], ['Small cities', 30000, 27600]], note: 'Every group is down by the same 8%.' },
    { n: 'New and returning customers', t: 'split', rows: [['New', 40000, 36800], ['Returning', 160000, 147200]], note: 'Both are down by the same 8%.' },
    { n: 'Restaurant supply', t: 'facts', rows: [['Restaurants online', '12,400', '12,450'], ['Average delivery time', '34 min', '34 min']] }
  ],
  causes: [
    { t: 'The new Android release broke UPI payments', ok: true },
    { t: 'A rival app ran a big discount', why: 'A discount would pull people away on iPhone too, and before they reached payment.' },
    { t: 'Fewer restaurants were online', why: 'Restaurants online went up slightly, and menu opens held steady.' },
    { t: 'Weaker marketing brought in fewer new customers', why: 'New and returning customers fell by the same 8%, and app opens did not fall.' },
    { t: 'A normal seasonal dip', why: 'A seasonal dip would hit every platform. iPhone and web barely moved.' }
  ],
  answer: 'Android 8.2 shipped a new UPI app picker that failed for some customers. They reached payment and could not finish.',
  next: 'Roll back the picker, then compare payment success on 8.2 and 8.1 to confirm. Add an alert on payment success by app version.'
},
{
  id: 'leaky-serum', title: 'Twice the refunds', skillGroup: 'segments', skill: 'Cross two dimensions',
  story: 'Dewdrop sells skincare online. Finance has noticed the refund line and wants to know who to call.',
  metric: { name: 'Refund rate', kind: 'pct', of: 'orders', nb: 1800, db: 60000, na: 3782, da: 62000, hist: [3.1, 2.9, 3.0, 3.1, 2.9, 3.0] },
  checks: [
    { n: 'Split by product', key: true, t: 'rate', rows: [['Cleanser', 700, 25000, 714, 25500], ['Serum', 640, 20000, 2592, 20800], ['Cream', 460, 15000, 476, 15700]], note: 'Only the serum moved.' },
    { n: 'Split by warehouse', key: true, t: 'rate', rows: [['Delhi', 1050, 35000, 1084, 36000], ['Bengaluru', 750, 25000, 2698, 26000]], note: 'Delhi ships the same serum and its refunds are normal.' },
    { n: 'Split by refund reason', key: true, t: 'split', own: true, rows: [['Leaked or damaged', 500, 2480], ['Changed my mind', 700, 710], ['Wrong item', 600, 592]], note: 'The increase is all leaks and damage.' },
    { n: 'What changed', t: 'log', rows: [['The 3rd', 'Bengaluru began using pump bottles from a new supplier.'], ['The 4th', 'The refund form was cut to one page.'], ['The 5th', 'Both warehouses received serum with an updated formula.']] },
    { n: 'Delivery speed', t: 'facts', rows: [['Delhi orders', '2.9 days', '2.9 days'], ['Bengaluru orders', '2.7 days', '2.7 days']] },
    { n: 'New and returning customers', t: 'rate', rows: [['New', 900, 30000, 1910, 31300], ['Returning', 900, 30000, 1872, 30700]], note: 'Both groups doubled.' }
  ],
  causes: [
    { t: 'Leaking bottles from one warehouse', ok: true },
    { t: 'The serum is irritating people’s skin', why: 'Delhi ships the same serum with normal refunds, and the stated reason is leaks.' },
    { t: 'Slower delivery is annoying customers', why: 'Delivery times did not change from either warehouse.' },
    { t: 'Customers are abusing the refund policy', why: 'Abuse would not pick one product from one warehouse.' },
    { t: 'The warehouse is shipping the wrong items', why: '“Wrong item” refunds were flat, at about 600.' }
  ],
  answer: 'Serum shipped from Bengaluru is leaking. The warehouse moved to a new supplier’s pump bottles on the 3rd.',
  next: 'Pull the new bottles, ship serum from Delhi meanwhile, and ask the supplier for a leak test on the batch.'
},
{
  id: 'mix-shift', title: 'Everything improved, except the total', skillGroup: 'mix', skill: 'Mix shift',
  story: 'Loom & Lane sells home textiles. The founder thinks last week’s site redesign hurt sales.',
  metric: { name: 'Visit-to-order conversion', kind: 'pct', of: 'visits', nb: 4000, db: 100000, na: 4892, da: 140000, hist: [3.9, 4.0, 4.1, 4.0, 3.9, 4.0] },
  checks: [
    { n: 'Split by traffic source', key: true, t: 'rate', rows: [['Search', 2500, 50000, 2652, 52000], ['Direct', 1200, 30000, 1271, 31000], ['Instagram ads', 300, 20000, 969, 57000]], note: 'Every source converts better than before. Look at how many visits each one brings.' },
    { n: 'What changed', key: true, t: 'log', hit: 1, rows: [['Monday', 'The site redesign went live.'], ['Monday', 'The Instagram ad budget was tripled.'], ['Wednesday', 'Checkout moved to a new payment company.']] },
    { n: 'Split by device', t: 'rate', rows: [['Mobile', 2450, 70000, 3120, 104000], ['Desktop', 1550, 30000, 1772, 36000]], note: 'Both are down, mobile by more.' },
    { n: 'New and returning visitors', t: 'rate', rows: [['New', 1500, 60000, 2352, 98000], ['Returning', 2500, 40000, 2540, 42000]], note: 'Both are slightly down. New visitors grew a lot.' },
    { n: 'Checkout completion', t: 'rate', own: true, unit: 'checkouts', rows: [['Finished checkout', 4000, 6000, 4892, 7350]], note: 'Checkout works as well as before.' },
    { n: 'Prices and stock', t: 'facts', rows: [['Average item price', '₹1,240', '₹1,240'], ['Items in stock', '96%', '96%']] }
  ],
  causes: [
    { t: 'A flood of ad visitors who rarely buy', ok: true },
    { t: 'The redesign made the site harder to use', why: 'A worse site would hurt every source. All three convert slightly better.' },
    { t: 'Checkout is failing for some people', why: 'Two thirds of checkouts finished in both weeks.' },
    { t: 'Prices went up', why: 'The average price did not change.' },
    { t: 'Search visitors are losing interest', why: 'Search conversion rose from 5.0% to 5.1%.' }
  ],
  answer: 'Instagram visits nearly tripled, and those visitors convert at under 2%. They pull the average down even though every source improved. Orders rose 22%.',
  next: 'Report conversion by source, not as one number. Then judge the ads on cost per order.'
},
{
  id: 'thursday', title: 'A quiet week at the office', skillGroup: 'segments', skill: 'Check the calendar',
  story: 'Deskbox delivers lunch to offices, Monday to Friday. A new manager is worried about the weekly report.',
  metric: { name: 'Meals delivered', kind: 'count', b: 50000, a: 41000, hist: [49200, 49500, 49800, 49600, 50100, 49900] },
  checks: [
    { n: 'Split by day', key: true, t: 'split', rows: [['Monday', 10000, 10050], ['Tuesday', 10200, 10150], ['Wednesday', 10100, 10100], ['Thursday', 9900, 900], ['Friday', 9800, 9800]], note: 'One day explains everything.' },
    { n: 'Same two weeks last year', key: true, t: 'split', own: true, rows: [['Meals delivered', 42500, 34900]], note: 'Last year shows the same fall of about 18%.' },
    { n: 'Split by client size', t: 'split', rows: [['Under 50 staff', 10000, 8200], ['50 to 500 staff', 25000, 20500], ['Over 500 staff', 15000, 12300]], note: 'Every size is down 18%.' },
    { n: 'Client contracts', t: 'facts', rows: [['Active clients', '312', '314'], ['Cancelled this week', '1', '0']] },
    { n: 'Thursday deliveries', t: 'facts', rows: [['Delivered on time', '98%', '99%'], ['Failed deliveries', '41', '3']], note: 'The orders that came in were delivered.' },
    { n: 'Meal ratings', t: 'facts', rows: [['Average rating', '4.4', '4.4'], ['Menu changes', 'None', 'None']] }
  ],
  causes: [
    { t: 'A public holiday closed offices on Thursday', ok: true },
    { t: 'A large client left', why: 'No client cancelled, and every client size fell by the same 18%.' },
    { t: 'A delivery breakdown on Thursday', why: '99% of Thursday’s orders arrived on time. There were just very few orders.' },
    { t: 'People are tired of the menu', why: 'Ratings held at 4.4, and the other four days were normal.' },
    { t: 'Demand is starting a long decline', why: 'Friday was completely normal, and last year had the same dip.' }
  ],
  answer: 'Thursday was a public holiday. It fell in the same week last year and caused the same dip.',
  next: 'Compare meals per working day, and mark holidays on the dashboard so that nobody raises this again.'
},
{
  id: 'evening-drivers', title: 'More riders, fewer rides', skillGroup: 'funnel', skill: 'Supply or demand?',
  story: 'Zipcab runs in one big city. Marketing says demand is strong. The rides chart says otherwise.',
  metric: { name: 'Completed rides', kind: 'count', b: 500000, a: 450000, hist: [486000, 490000, 493000, 495000, 498000, 499000] },
  checks: [
    { n: 'Ride funnel', key: true, t: 'split', own: true, rows: [['Ride requested', 700000, 742000], ['Driver found', 600000, 534000], ['Ride completed', 500000, 450000]], note: 'Requests went up. The loss is in finding a driver.' },
    { n: 'Split by time of day', key: true, t: 'split', rows: [['Morning', 150000, 149000], ['Afternoon', 130000, 129500], ['Evening', 160000, 112000], ['Night', 60000, 59500]], note: 'Nearly all of the drop is in the evening.' },
    { n: 'Driver hours online', key: true, t: 'split', own: true, rows: [['Morning', 82000, 82500], ['Afternoon', 74000, 73600], ['Evening', 90000, 61000], ['Night', 36000, 35800]], note: 'A third of evening driver hours disappeared.' },
    { n: 'What changed', t: 'log', rows: [['The 1st', 'The evening bonus for drivers ended.'], ['The 2nd', 'A rival opened in the North zone.'], ['The 3rd', 'A new system for matching riders and drivers went live.']] },
    { n: 'Average fare', t: 'facts', rows: [['Morning', '₹176', '₹177'], ['Evening', '₹198', '₹251']], note: 'Evening fares rose because of surge pricing.' },
    { n: 'Split by zone', t: 'split', rows: [['Centre', 200000, 180000], ['North', 150000, 135000], ['South', 150000, 135000]], note: 'Every zone is down 10%.' },
    { n: 'App health', t: 'facts', rows: [['Crash-free sessions', '99.6%', '99.6%'], ['Rider app rating', '4.3', '4.3']] }
  ],
  causes: [
    { t: 'Drivers stopped working evenings after a bonus ended', ok: true },
    { t: 'Riders left because fares went up', why: 'Ride requests rose 6%. Higher evening fares are a result of too few drivers, not the cause.' },
    { t: 'The new matching system is failing', why: 'Morning, afternoon and night rides held steady on the same system.' },
    { t: 'A rival took riders in the North zone', why: 'Every zone fell by the same 10%, and requests rose.' },
    { t: 'Riders are cancelling more often', why: 'Of rides with a driver, 83% were completed before and 84% now.' }
  ],
  answer: 'The evening driver bonus ended, a third of evening driver hours went with it, and riders could not find a cab.',
  next: 'Bring back the bonus in one zone as a test, and compare its cost with the rides it recovers.'
},
{
  id: 'silent-signups', title: 'Sign-ups fell off a cliff', skillGroup: 'data-quality', skill: 'Is the data real?',
  story: 'Strider is a running app. Sign-ups on the dashboard dropped by a third and the growth team is panicking.',
  metric: { name: 'Sign-ups on the dashboard', kind: 'count', b: 9000, a: 5850, hist: [8700, 8850, 8800, 8900, 9050, 8950] },
  checks: [
    { n: 'Split by platform', key: true, t: 'split', rows: [['iPhone', 3000, 3010], ['Android', 2800, 2790], ['Web', 3200, 50]], note: 'Web went to almost zero. The apps are fine.' },
    { n: 'Accounts in the database', key: true, t: 'split', own: true, rows: [['New accounts, all platforms', 9050, 9020]], note: 'The database counts accounts directly, not through the tracking tool.' },
    { n: 'First runs by new users', t: 'split', own: true, rows: [['New users who logged a run', 5400, 5380]], note: 'New users are as active as ever.' },
    { n: 'Website visits', t: 'split', own: true, rows: [['Visits', 80000, 81000]], note: 'Traffic is steady.' },
    { n: 'Split by country', t: 'split', rows: [['India', 5400, 3520], ['United States', 2100, 1360], ['Other', 1500, 970]], note: 'All down by about 35%.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'A rival app launched in India.'], ['Tuesday', 'The website got a new cookie banner.'], ['Wednesday', 'The web sign-up page was redesigned.']] },
    { n: 'Ad spending', t: 'facts', rows: [['Daily budget', '$1,200', '$1,200'], ['Cost per click', '$0.41', '$0.40']] }
  ],
  causes: [
    { t: 'Website tracking stopped recording sign-ups', ok: true },
    { t: 'The web sign-up form is broken', why: 'The database shows about as many new accounts as before, so people are still signing up.' },
    { t: 'The ad budget was cut', why: 'Budget and cost per click did not change.' },
    { t: 'The website lost its search ranking', why: 'Website visits rose slightly.' },
    { t: 'A rival app launched in India', why: 'Every country fell by the same share, and sign-ups in the phone apps did not move.' }
  ],
  answer: 'Nothing happened to sign-ups. A new cookie banner stopped the tracking code on the website, so the dashboard missed them.',
  next: 'Fix the tag, backfill from the database, and add a daily check that compares the two counts.'
},
{
  id: 'vanishing-variant', title: 'The test that won too easily', skillGroup: 'experiments', skill: 'Sample ratio mismatch',
  story: 'Cartwheel tested a new checkout page. Half of users were meant to see it. The team wants to ship today.',
  metric: { name: 'Checkout conversion', kind: 'pct', of: 'users', cols: ['Old page', 'New page'], nb: 5000, db: 50000, na: 4410, da: 42000, hist: null },
  checks: [
    { n: 'Users counted in each group', key: true, t: 'split', own: true, rows: [['Users', 50000, 42000]], note: 'The split was set to 50/50.' },
    { n: 'Split by phone age', key: true, t: 'rate', rows: [['Newer phones', 3600, 30000, 3600, 30000], ['Older phones', 1400, 20000, 810, 12000]], note: 'Newer phones: no difference at all. Older phones: thousands of users are missing from the new page.' },
    { n: 'Statistical significance', t: 'facts', rows: [['p-value', '', '0.01'], ['Planned sample reached', '', 'Yes']], note: 'The gap is unlikely to be chance.' },
    { n: 'Test setup', t: 'log', rows: [['Who is counted', 'A user joins the test when the checkout page finishes loading.'], ['What is new', 'The new page adds large photos and a product video.'], ['Length', '14 days, as planned.']] },
    { n: 'Results by week', t: 'facts', rows: [['Week 1', '10.0%', '10.5%'], ['Week 2', '10.0%', '10.5%']], note: 'The gap is the same in both weeks.' },
    { n: 'Average order value', t: 'facts', rows: [['Order value', '$42', '$42']] }
  ],
  causes: [
    { t: 'People on slow phones left before they were counted', ok: true },
    { t: 'The new page really does convert better', why: 'On newer phones, where nobody went missing, both pages convert at exactly 12%.' },
    { t: 'Users liked it only because it was new', why: 'A novelty effect fades. The gap was the same in week 2.' },
    { t: 'The test was stopped too early', why: 'The planned sample was reached.' },
    { t: 'The result is random noise', why: 'With p = 0.01, chance is an unlikely explanation. The groups themselves are different.' }
  ],
  answer: 'The new page is heavy, so many people on older phones left before it loaded and were never counted. The new page looks better only because weaker buyers are missing from it.',
  next: 'Do not ship. Count users when they are assigned, not when the page loads, and run the test again.'
},
{
  id: 'offer-ended', title: 'Subscribers heading for the door', skillGroup: 'cohorts', skill: 'Look at cohorts',
  story: 'Reel House is a streaming service. Churn has jumped and the content team is being blamed.',
  metric: { name: 'Monthly churn', kind: 'pct', of: 'subscribers', cols: ['Last month', 'This month'], nb: 20000, db: 500000, na: 31200, da: 520000, hist: [4.1, 3.9, 4.0, 4.0, 4.1, 3.9] },
  checks: [
    { n: 'Split by plan', key: true, t: 'rate', rows: [['Monthly', 16000, 380000, 16200, 384000], ['Yearly', 900, 90000, 910, 91000], ['Festival offer', 3100, 30000, 14090, 45000]], note: 'Regular plans are steady. Festival offer churn tripled.' },
    { n: 'What changed', key: true, t: 'log', rows: [['The 1st', 'The first large group on the 3-month ₹49 festival offer moved to the normal ₹299 price.'], ['The 5th', 'A new version of the TV app came out.'], ['The 12th', 'A rival service cut its price by 20%.']] },
    { n: 'Hours watched', t: 'facts', rows: [['Per subscriber, per week', '6.1', '6.1'], ['New titles added', '38', '41']] },
    { n: 'Failed payments', t: 'facts', rows: [['Subscribers lost to failed cards', '1.1%', '1.1%']] },
    { n: 'Split by device', t: 'rate', rows: [['TV', 8000, 200000, 12480, 208000], ['Phone', 12000, 300000, 18720, 312000]], note: 'Both went from 4% to 6%.' },
    { n: 'Why people say they leave', t: 'facts', rows: [['Too expensive', '31%', '58%'], ['Moving to a rival', '14%', '9%'], ['Nothing to watch', '27%', '16%']] }
  ],
  causes: [
    { t: 'A cheap offer ended and those customers left', ok: true },
    { t: 'The new shows are weaker', why: 'Hours watched held at 6.1, and regular plans churned no more than usual.' },
    { t: 'More card payments are failing', why: 'Losses from failed cards held at 1.1%.' },
    { t: 'A bug in the TV app', why: 'TV and phone churn rose by the same amount.' },
    { t: 'A rival service cut its price', why: 'It did, but monthly subscribers left no faster than before.' }
  ],
  answer: 'The 3-month festival offer ran out. The price went from ₹49 to ₹299 and offer customers left. Everyone else stayed.',
  next: 'Judge the offer on how many people stay after month 3. Test a gentler step, such as ₹149, for the next group.'
},
{
  id: 'small-baskets', title: 'Bigger baskets, good news?', skillGroup: 'mix', skill: 'Who left the average?',
  story: 'Basketful delivers groceries. The average order just jumped, and someone has already ordered a cake.',
  metric: { name: 'Average order value', kind: 'inr', of: 'orders', nb: 50000000, db: 100000, na: 45730000, da: 80000, hist: [496, 498, 501, 499, 502, 500], upIsBad: true },
  checks: [
    { n: 'Split by order size', key: true, t: 'rate', rows: [['Under ₹300', 7200000, 40000, 3780000, 21000], ['₹300 to ₹800', 21000000, 42000, 20750000, 41500], ['Over ₹800', 21800000, 18000, 21200000, 17500]], note: 'The average inside each group did not move. Half of the small orders are gone.' },
    { n: 'What changed', key: true, t: 'log', rows: [['Monday', 'The minimum for free delivery went from ₹199 to ₹399. Smaller orders now pay ₹45.'], ['Tuesday', 'A festival sale began on large packs.'], ['Thursday', 'Suppliers raised the price of milk and oil.']] },
    { n: 'Total sales', t: 'facts', rows: [['Orders', '100,000', '80,000'], ['Sales', '₹50.0M', '₹45.7M']], note: 'Sales fell by about 9%.' },
    { n: 'Price per item', t: 'facts', rows: [['Average price', '₹62.0', '₹62.2']] },
    { n: 'Items per order, regular shoppers', t: 'facts', rows: [['Orders of ₹300 to ₹800', '8.1', '8.0'], ['Orders over ₹800', '19.5', '19.5']], note: 'Nobody is adding more to the basket.' },
    { n: 'New and returning customers', t: 'rate', rows: [['New', 9500000, 20000, 8690000, 16000], ['Returning', 40500000, 80000, 37040000, 64000]], note: 'Both rose by about 14%.' }
  ],
  causes: [
    { t: 'Small orders vanished after a delivery fee change', ok: true },
    { t: 'Customers are adding more items per order', why: 'Items per order did not rise in either of the larger groups.' },
    { t: 'Prices went up', why: 'The average item costs 0.3% more. The jump was 14%.' },
    { t: 'New, wealthier customers joined', why: 'There are fewer new customers, and returning customers show the same rise.' },
    { t: 'People stocked up for a festival', why: 'Stocking up would add large orders. Orders over ₹800 fell slightly.' }
  ],
  answer: 'The free delivery minimum doubled, so people stopped placing small orders. The average went up because small orders left it. Sales fell 9%.',
  next: 'Cancel the cake. Report orders and sales beside the average, and compare the delivery cost saved with the sales lost.'
},
{
  id: 'closed-store', title: 'Cancelled before it arrives', skillGroup: 'segments', skill: 'Follow the operation',
  story: 'Blinko delivers snacks in 15 minutes. Cancellations are up and the app team is checking for bugs.',
  metric: { name: 'Cancellation rate', kind: 'pct', of: 'orders', nb: 4500, db: 90000, na: 7280, da: 91000, hist: [5.1, 4.9, 5.0, 5.0, 4.9, 5.1] },
  checks: [
    { n: 'Split by zone', key: true, t: 'rate', rows: [['North', 1500, 30000, 1520, 30400], ['South', 1500, 30000, 1510, 30200], ['East', 1500, 30000, 4250, 30400]], note: 'Only East changed.' },
    { n: 'Delivery wait', key: true, t: 'facts', rows: [['North', '14 min', '14 min'], ['South', '13 min', '14 min'], ['East', '14 min', '31 min']], note: 'East customers now wait more than twice as long.' },
    { n: 'What changed', key: true, t: 'log', rows: [['Sunday', 'One of East’s two stores closed for repairs.'], ['Monday', 'A new version of the app came out.'], ['Tuesday', 'It rained heavily across the city.']] },
    { n: 'Who cancelled', t: 'split', own: true, rows: [['Customer', 3600, 6370], ['Store', 900, 910]], note: 'Customers are cancelling, not stores.' },
    { n: 'Items out of stock', t: 'facts', rows: [['North', '4%', '4%'], ['South', '4%', '4%'], ['East', '4%', '5%']] },
    { n: 'New and returning customers', t: 'rate', rows: [['New', 1200, 20000, 1890, 20200], ['Returning', 3300, 70000, 5390, 70800]], note: 'Both rose by a similar share.' },
    { n: 'App errors', t: 'facts', rows: [['Sessions with an error', '0.3%', '0.3%']] }
  ],
  causes: [
    { t: 'A store closed, so deliveries in one zone take too long', ok: true },
    { t: 'An app bug is cancelling orders', why: 'Errors did not rise, and North and South use the same app without trouble.' },
    { t: 'Items are running out of stock', why: 'Stock in East barely changed, and stores are not the ones cancelling.' },
    { t: 'New customers are less patient', why: 'Returning customers cancel more too.' },
    { t: 'Rain slowed riders across the city', why: 'North and South still deliver in 14 minutes.' }
  ],
  answer: 'One of East’s two stores closed for repairs. Waits doubled to 31 minutes and customers cancelled.',
  next: 'Show an honest delivery time in East, move riders there, and limit orders at peak until the store reopens.'
},
{
  id: 'bonus-farm', title: 'Growth that looks too good', skillGroup: 'cohorts', skill: 'Quality, not just volume',
  story: 'Pocketly is a payments app. New accounts nearly tripled in a week. The founder has drafted a post about it.',
  metric: { name: 'New accounts', kind: 'count', b: 12000, a: 33000, hist: [11400, 11700, 11600, 11900, 12100, 11900], upIsBad: true },
  checks: [
    { n: 'Split by source', key: true, t: 'split', rows: [['Friend invites', 3000, 24100], ['Ads', 5000, 4950], ['Search and direct', 4000, 3950]], note: 'All of the growth came through invites.' },
    { n: 'Invited users who pay a second time', key: true, t: 'facts', rows: [['Within 7 days', '62%', '4%']], note: 'Almost none of the new invited users come back.' },
    { n: 'Accounts per phone', key: true, t: 'facts', rows: [['Invited accounts', '1.0', '6.8'], ['Other accounts', '1.0', '1.0']], note: 'The same phones are opening account after account.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'The invite bonus went from ₹50 to ₹200, paid as soon as the account opens.'], ['Wednesday', 'A film star mentioned Pocketly in a video.'], ['Friday', 'A new set of ads started.']] },
    { n: 'Social mentions', t: 'facts', rows: [['Posts about Pocketly', '210', '260']] },
    { n: 'Accounts in the database', t: 'split', own: true, rows: [['New accounts', 12000, 33000]], note: 'It matches the dashboard exactly.' }
  ],
  causes: [
    { t: 'People are opening fake accounts to collect the bonus', ok: true },
    { t: 'The bigger bonus made invites a real hit', why: 'Real friends would use the app. Only 4% paid a second time, down from 62%.' },
    { t: 'A post about the app went viral', why: 'Mentions rose only a little, and search and direct sign-ups were flat.' },
    { t: 'The new ads are working', why: 'Accounts from ads fell slightly.' },
    { t: 'The dashboard is counting accounts twice', why: 'The database shows the same number.' }
  ],
  answer: 'The invite bonus went up to ₹200 and is paid as soon as an account opens. People are opening about 7 accounts per phone to collect it.',
  next: 'Pause payouts, limit accounts per phone, and pay the bonus only after a second real payment.'
},
{
  id: 'happy-survey', title: 'Suddenly, everyone is happy', skillGroup: 'data-quality', skill: 'Who got asked?',
  story: 'Helpwell runs customer support. Satisfaction is at a record high, one week after new staff training.',
  metric: { name: 'Satisfied customers', kind: 'pct', of: 'replies', nb: 3600, db: 5000, na: 2728, da: 3100, hist: [71, 72, 73, 72, 71, 72], upIsBad: true },
  checks: [
    { n: 'Split by ticket result', key: true, t: 'rate', rows: [['Solved', 3080, 3500, 2728, 3100], ['Not solved', 520, 1500, 0, 0]], note: 'Customers with solved tickets are as happy as before. The others are missing.' },
    { n: 'What changed', key: true, t: 'log', rows: [['Monday', 'The survey now goes out when a ticket is marked “Solved”.'], ['Monday', 'Half of the staff finished their training.'], ['Wednesday', 'A product update fixed the most common complaint.']] },
    { n: 'Trained and untrained staff', t: 'rate', rows: [['Trained', 1800, 2500, 1364, 1550], ['Not trained yet', 1800, 2500, 1364, 1550]], note: 'Both groups went from 72% to 88%.' },
    { n: 'Reply speed', t: 'facts', rows: [['First reply', '9 hours', '9 hours']] },
    { n: 'Customers who had to write again', t: 'facts', rows: [['Within 7 days', '21%', '22%']], note: 'Problems are not being solved any better.' },
    { n: 'Tickets received', t: 'facts', rows: [['Total', '20,000', '20,300'], ['Marked hard', '18%', '18%']] }
  ],
  causes: [
    { t: 'Unhappy customers stopped getting the survey', ok: true },
    { t: 'The staff training worked', why: 'Staff who have not been trained yet show exactly the same jump.' },
    { t: 'Replies got faster', why: 'The first reply still takes 9 hours.' },
    { t: 'There were fewer hard tickets', why: 'Hard tickets held at 18%.' },
    { t: 'The product itself got better', why: 'Ticket numbers and repeat contacts did not improve, even after the update.' }
  ],
  answer: 'The survey now goes only to customers whose ticket was solved. The unhappy ones are no longer asked.',
  next: 'Send the survey to every closed ticket again, and mark this week on the chart as not comparable.'
},
{
  id: 'cheaper-plan', title: 'A popular plan that lost money', skillGroup: 'mix', skill: 'Cannibalisation',
  story: 'Humm is a music app. It launched a cheap plan, 48,000 people bought it, and revenue went down.',
  metric: { name: 'Monthly revenue', kind: 'inrL', b: 59720000, a: 57507000, cols: ['Last month', 'This month'], hist: [58900000, 59100000, 59300000, 59400000, 59600000, 59700000] },
  checks: [
    { n: 'Split revenue by plan', key: true, t: 'split', money: true, rows: [['Mini, ₹99 (new)', 0, 4752000], ['Standard, ₹199', 47760000, 40795000], ['Family, ₹299', 11960000, 11960000]], note: 'Standard lost more than Mini brought in.' },
    { n: 'Where Mini buyers came from', key: true, t: 'facts', cols: ['', 'Buyers'], rows: [['Moved from Standard', '', '34,000 (71%)'], ['Were on the free plan', '', '12,000 (25%)'], ['Had cancelled before', '', '2,000 (4%)']], note: '7 in 10 were already paying double.' },
    { n: 'Subscribers who cancelled everything', t: 'facts', rows: [['Share of paying users', '3.1%', '3.1%']] },
    { n: 'Split revenue by device', t: 'split', money: true, rows: [['Android', 41804000, 40255000], ['iPhone', 17916000, 17252000]], note: 'Both are down by about 4%.' },
    { n: 'Failed payments', t: 'facts', rows: [['Share of renewals', '2.0%', '2.0%']] },
    { n: 'What changed', t: 'log', rows: [['The 1st', 'Mini launched to all users, including people on Standard.'], ['The 3rd', 'Family began to allow 6 people instead of 5.'], ['The 10th', 'Card payments moved to a new company.']] }
  ],
  causes: [
    { t: 'Paying customers moved down to the cheaper plan', ok: true },
    { t: 'Too few people bought the new plan', why: 'It sold 48,000. The trouble is who bought it.' },
    { t: 'More people cancelled completely', why: 'Full cancellations held at 3.1%.' },
    { t: 'Families are sharing one account', why: 'Family plan revenue did not change.' },
    { t: 'More renewals are failing', why: 'Failed renewals held at 2.0%.' }
  ],
  answer: '34,000 customers moved from the ₹199 plan to the ₹99 plan. The 14,000 new payers did not make up for it.',
  next: 'Show Mini only to free users and people about to cancel, and measure revenue per user instead of plan sales.'
},
{
  id: 'half-a-day', title: 'Yesterday was a disaster', skillGroup: 'data-quality', skill: 'Is the data complete?',
  story: 'Nightcap sells hotel rooms. It is 9 am and yesterday’s bookings are down 30%. The CEO is typing.',
  metric: { name: 'Bookings', kind: 'count', b: 10000, a: 7000, cols: ['Day before', 'Yesterday'], hist: [9900, 10100, 9950, 10050, 9900, 10020] },
  checks: [
    { n: 'Split by hour', key: true, t: 'split', rows: [['Midnight to 6 am', 1000, 1005], ['6 am to noon', 3000, 2990], ['Noon to 6 pm', 3500, 3005], ['6 pm to midnight', 2500, 0]], note: 'Normal until late afternoon, then nothing at all.' },
    { n: 'Payment provider’s own report', key: true, t: 'split', own: true, rows: [['Payments received', 9980, 10040]], note: 'This report comes from the payment company, not our dashboard.' },
    { n: 'Website uptime', t: 'facts', rows: [['Uptime', '100%', '100%'], ['Error rate', '0.2%', '0.2%']] },
    { n: 'Split by country', t: 'split', rows: [['India', 6000, 4200], ['Thailand', 2500, 1750], ['Other', 1500, 1050]], note: 'Every country is down 30%.' },
    { n: 'What changed', t: 'log', rows: [['3 pm', 'The booking page was updated.'], ['5 pm', 'The data team moved the evening data load to a new server.'], ['6 pm', 'A rival started a flash sale.']] },
    { n: 'Rooms available', t: 'facts', rows: [['Hotels with rooms', '8,210', '8,240'], ['Average price', '$71', '$71']] }
  ],
  causes: [
    { t: 'The dashboard is missing the last hours of data', ok: true },
    { t: 'The site went down in the evening', why: 'Uptime was 100%, and the payment company took a normal number of payments.' },
    { t: 'Payments failed after 6 pm', why: 'The payment company received 10,040 payments, slightly more than the day before.' },
    { t: 'Hotels ran out of rooms', why: 'More hotels had rooms than the day before.' },
    { t: 'A rival ran an evening flash sale', why: 'A sale might cut bookings. It would not take them to exactly zero.' }
  ],
  answer: 'Yesterday was fine. The evening data load had not run, so the dashboard stopped at about 5 pm.',
  next: 'Tell the CEO before the message is sent. Then show “data up to” on the dashboard and alert when a load is late.'
}
];
// Starters: five cases that a new visitor plays back to back. One skill each, easiest first. Numbered 4001-4005.
const STARTERS = [
{
  id: 'late-codes', title: 'The class nobody finished booking', skillGroup: 'funnel', skill: 'Funnels',
  story: 'Bendwell sells yoga classes through its app. New customers confirm their phone with a code. Regulars stay signed in.',
  metric: { name: 'Classes booked', kind: 'count', b: 25000, a: 22000, hist: [24100, 24400, 24600, 24500, 24900, 24800] },
  checks: [
    { n: 'Booking funnel', key: true, t: 'split', own: true, rows: [['Opened the app', 100000, 100400], ['Picked a class', 60000, 60300], ['Picked a time', 40000, 40200], ['Confirmed phone', 30000, 26500], ['Paid', 25000, 22000]], note: 'Everything is normal until people have to confirm their phone.' },
    { n: 'Phone codes', key: true, t: 'facts', rows: [['Arrived within a minute', '97%', '71%'], ['Typed correctly', '98%', '98%']], note: 'More than a quarter of codes now arrive late or not at all.' },
    { n: 'New and returning customers', t: 'split', rows: [['New', 10000, 7050], ['Returning', 15000, 14950]], note: 'Almost all of the lost bookings are from new customers.' },
    { n: 'Split by phone type', t: 'split', rows: [['Android', 15000, 13200], ['iPhone', 10000, 8800]], note: 'Both are down by the same 12%.' },
    { n: 'Classes on offer', t: 'facts', rows: [['Classes this week', '1,180', '1,195'], ['Classes sold out', '9%', '9%']] },
    { n: 'What changed', t: 'log', rows: [['Monday', 'Phone codes moved to a new SMS company.'], ['Tuesday', 'Prices went up for three popular classes.'], ['Wednesday', 'A new version of the Android app came out.']] }
  ],
  causes: [
    { t: 'Phone codes are arriving too late', ok: true },
    { t: 'Higher prices put people off', why: 'As many people picked a class and a time as before. They left at the phone step, before paying.' },
    { t: 'Card payments are failing', why: 'Of the people who confirmed their phone, 83% paid in both weeks.' },
    { t: 'There were fewer classes to book', why: 'There were slightly more classes, and no more of them sold out.' },
    { t: 'The new Android app has a bug', why: 'iPhone bookings fell by the same 12%.' }
  ],
  answer: 'A new SMS company delivers codes late. New customers need a code to book, so many gave up at that step.',
  next: 'Go back to the old SMS company, then watch the share of codes that arrive within a minute. Set an alert for when it drops.'
},
{
  id: 'village-routes', title: 'Faster everywhere, later overall', skillGroup: 'mix', skill: 'Mix shift',
  story: 'Parcelo delivers parcels for online shops. The on-time number is on a screen in the office, and it has just turned red.',
  metric: { name: 'On-time delivery', kind: 'pct', of: 'parcels', nb: 92000, db: 100000, na: 125290, da: 140000, hist: [91.8, 92.1, 92.0, 91.9, 92.2, 92.0] },
  checks: [
    { n: 'Split by area', key: true, t: 'rate', rows: [['City', 76000, 80000, 78310, 82000], ['Villages', 16000, 20000, 46980, 58000]], note: 'Both areas got slightly better. Look at how many parcels each one has.' },
    { n: 'Who sends the parcels', key: true, t: 'split', own: true, rows: [['Existing clients', 100000, 101000], ['FarmKart (new)', 0, 39000]], note: 'Nearly all of the extra parcels come from one new client.' },
    { n: 'Split by parcel size', t: 'rate', rows: [['Small', 55800, 60000, 75900, 84000], ['Large', 36200, 40000, 49390, 56000]], note: 'Both sizes fell by a similar amount.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'FarmKart, which sells to farms and villages, joined as a client.'], ['Tuesday', 'Drivers got a new app for planning routes.'], ['Thursday', 'It rained heavily.']] },
    { n: 'Vans', t: 'facts', rows: [['Vans on the road', '410', '575'], ['Broke down', '1.2%', '1.2%']] },
    { n: 'Parcels per driver', t: 'facts', rows: [['Each day', '49', '49']] }
  ],
  causes: [
    { t: 'Far more parcels now go to villages, where delivery is harder', ok: true },
    { t: 'The new route app is slowing drivers down', why: 'City and village deliveries were both on time slightly more often with the new app.' },
    { t: 'More vans are breaking down', why: 'Breakdowns held at 1.2%.' },
    { t: 'Drivers have too many parcels', why: 'Each driver still carries 49 a day, because more vans were added.' },
    { t: 'Heavy rain delayed everyone', why: 'Rain would hurt both areas. Both got slightly better.' }
  ],
  answer: 'Village parcels were always on time less often. A new client nearly tripled them, which pulled the total down while both areas improved.',
  next: 'Show city and village on-time rates separately, and agree a realistic village delivery time with FarmKart.'
},
{
  id: 'double-count', title: 'The best week that never happened', skillGroup: 'data-quality', skill: 'Data quality',
  story: 'Beanfolk runs 60 coffee shops and an ordering app. The dashboard shows a record week, right after a new offer.',
  metric: { name: 'Orders on the dashboard', kind: 'count', b: 50000, a: 62000, hist: [49100, 49400, 49800, 49600, 50200, 49900], upIsBad: true },
  checks: [
    { n: 'Split by where people order', key: true, t: 'split', rows: [['In the shop', 38000, 38100], ['In the app', 12000, 23900]], note: 'The app almost doubled. The shops did not move.' },
    { n: 'App orders by order number', key: true, t: 'split', own: true, rows: [['Different order numbers', 12000, 11950]], note: 'Every order has its own number. There are no more of them than last week.' },
    { n: 'Money in the bank', t: 'facts', rows: [['Paid in by customers', '$410,000', '$411,000']], note: 'Takings barely moved.' },
    { n: 'Split by region', t: 'split', rows: [['North', 30000, 37200], ['South', 20000, 24800]], note: 'Both are up by the same 24%.' },
    { n: 'What changed', t: 'log', rows: [['Monday', 'The app began to give double points on every order.'], ['Tuesday', 'App orders moved to a new data system.'], ['Thursday', 'A rival closed two shops nearby.']] },
    { n: 'App users', t: 'facts', rows: [['Opened the app', '31,000', '31,200'], ['New downloads', '2,100', '2,150']] }
  ],
  causes: [
    { t: 'App orders are being counted twice', ok: true },
    { t: 'The double points offer is a hit', why: 'The number of different app orders did not rise, and neither did the money.' },
    { t: 'The rival’s customers came over', why: 'Shop orders rose by 0.3%, and takings were flat.' },
    { t: 'The app became popular with new people', why: 'Downloads and app users rose by about 2% and 1%. App orders appear to double.' },
    { t: 'A few offices placed very large orders', why: 'Large orders would bring in more money. Takings were flat.' }
  ],
  answer: 'The new data system saves every app order twice. There were 11,950 real app orders, and the dashboard shows 23,900.',
  next: 'Count each order number once, correct the week, and compare dashboard orders with bank takings every day.'
},
{
  id: 'badge-fades', title: 'The badge everyone loved, for a while', skillGroup: 'experiments', skill: 'Experiments',
  story: 'Lingolark teaches languages. Half of its learners got a daily badge for 4 weeks. The team wants to celebrate.',
  metric: { name: 'Visits with a finished lesson', kind: 'pct', of: 'visits', cols: ['No badge', 'Badge'], nb: 12000, db: 40000, na: 12960, da: 40000, hist: null },
  checks: [
    { n: 'Split by week', key: true, t: 'rate', rows: [['Week 1', 3000, 10000, 3600, 10000], ['Week 2', 3000, 10000, 3300, 10000], ['Week 3', 3000, 10000, 3050, 10000], ['Week 4', 3000, 10000, 3010, 10000]], note: 'The gap is large in week 1 and almost gone by week 4.' },
    { n: 'New and existing learners', key: true, t: 'rate', rows: [['New', 4800, 16000, 4830, 16000], ['Existing', 7200, 24000, 8130, 24000]], note: 'Only people who knew the app before the badge reacted to it.' },
    { n: 'Statistical significance', t: 'facts', rows: [['p-value', '', 'Under 0.001'], ['Planned length reached', '', 'Yes, 4 weeks']], note: 'The average gap is very unlikely to be luck.' },
    { n: 'Size of each group', t: 'facts', rows: [['Visits', '40,000', '40,000'], ['Learners', '9,980', '10,020']], note: 'The split is even, as planned.' },
    { n: 'Split by device', t: 'rate', rows: [['Phone', 8400, 28000, 9070, 28000], ['Tablet', 3600, 12000, 3890, 12000]], note: 'Both show the same gap.' },
    { n: 'What changed', t: 'log', rows: [['Week 1', 'The badge appeared, with a pop-up to announce it.'], ['Week 2', 'School holidays began.'], ['Week 3', 'The lesson list was reordered for everyone.']] }
  ],
  causes: [
    { t: 'People tried the badge because it was new, then lost interest', ok: true },
    { t: 'The badge builds a lasting habit', why: 'A habit would last. By week 4 the gap was 0.1 points.' },
    { t: 'School holidays gave people more time', why: 'Both groups had holidays, and the group without a badge stayed at 30% every week.' },
    { t: 'The two groups were not comparable', why: 'They were the same size, and new learners behaved the same in both.' },
    { t: 'It was just luck', why: 'With a p-value under 0.001, luck is a very unlikely explanation for the average gap.' }
  ],
  answer: 'This is a novelty effect. Existing learners noticed something new and tried it, and the effect was almost gone by week 4.',
  next: 'Always plot a test result week by week. Judge this badge on weeks 3 and 4, not on the 4-week average.'
},
{
  id: 'skipped-step', title: 'More sign-ups, fewer who stay', skillGroup: 'cohorts', skill: 'Cohorts',
  story: 'Tallybook helps people plan a budget. The team groups users by the month they joined and checks who is still active 30 days later.',
  metric: { name: 'Still active after 30 days', kind: 'pct', of: 'joiners', cols: ['Joined Oct', 'Joined Nov'], nb: 9000, db: 20000, na: 9109, da: 25000, hist: [45.2, 44.8, 45.1, 44.9, 45.3, 45.0] },
  checks: [
    { n: 'Still active, by days since joining', key: true, t: 'rate', own: true, rows: [['Day 1', 14000, 20000, 17500, 25000], ['Day 7', 10400, 20000, 10750, 25000], ['Day 14', 9600, 20000, 9900, 25000], ['Day 30', 9000, 20000, 9109, 25000]], note: 'Day 1 is the same. The gap opens in the first week, then hardly grows.' },
    { n: 'First budget made in week 1', key: true, t: 'rate', rows: [['Yes', 8000, 12500, 7296, 11400], ['No', 1000, 7500, 1813, 13600]], note: 'People who make a budget stay as often as before. Far fewer joiners make one.' },
    { n: 'What changed', key: true, t: 'log', rows: [['1 Nov', 'Sign-up got shorter. The “make your first budget” step was removed.'], ['5 Nov', 'New ads started in two cities.'], ['12 Nov', 'The paid plan went up by $1.']] },
    { n: 'People who joined before October', t: 'facts', cols: ['October', 'November'], rows: [['Active in the month', '61%', '61%'], ['Cancelled the paid plan', '2.1%', '2.1%']], note: 'Older users behave as they always did.' },
    { n: 'Split by how they found us', t: 'rate', rows: [['Ads', 4000, 10000, 4050, 12500], ['Friends and search', 5000, 10000, 5059, 12500]], note: 'Both fell by about a fifth.' },
    { n: 'App health', t: 'facts', cols: ['October', 'November'], rows: [['Sessions without a crash', '99.7%', '99.7%'], ['Time to open', '1.4 s', '1.4 s']] }
  ],
  causes: [
    { t: 'The shorter sign-up lets people skip making a budget', ok: true },
    { t: 'The new ads bring people who are less interested', why: 'People who came from friends and search fell by the same share.' },
    { t: 'The higher price pushed people out', why: 'Cancellations of the paid plan held at 2.1%.' },
    { t: 'The app became slower or less stable', why: 'Crashes and opening time did not change, and older users stayed as active as before.' },
    { t: 'People budget less towards the end of the year', why: 'People who joined earlier were just as active in November.' }
  ],
  answer: 'The new sign-up removed the first-budget step. More people joined, but most never made a budget, and those people rarely stay.',
  next: 'Keep sign-up short, ask for a first budget right after it, and track the share of each month’s joiners who make one in week 1.'
}
];
if (typeof module !== 'undefined') module.exports = { CASES, STARTERS };
