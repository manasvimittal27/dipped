// The short scene above the score. Solved: the swimmer leaps out with a splash, and wears a medal at par or better.
// Not solved: he goes under for a moment, then someone throws him a lifebuoy. It plays once, when a case ends.
// The drawing itself is the last frame, so people who switch off motion, and anyone who comes back later, see that.
function resultScene(solved, medal) {
  const ink = '#052c39', skin = '#f2b48c', cap = '#e2372b';
  const arm = d => `<path d="${d}" fill="none" stroke="${skin}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  const head = mouth => `<circle cy="-38" r="16" fill="${skin}"/><path d="M-17-40a17 17 0 0 1 34 0z" fill="${cap}"/><path d="M-16-36h32" stroke="${ink}" stroke-width="3"/><ellipse cx="-7" cy="-36" rx="6" ry="4.5" fill="${ink}"/><ellipse cx="7" cy="-36" rx="6" ry="4.5" fill="${ink}"/>${mouth && `<path d="${mouth}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`}`;
  const body = `<path d="M-17-10q0-9 9-10h16q9 1 9 10v46h-34z" fill="${skin}"/>`;
  const ring = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="13"/><path d="${d}" fill="none" stroke="${cap}" stroke-width="13" stroke-dasharray="17 17" stroke-dashoffset="8"/>`;
  const drops = [[-74, -46, 5], [-52, -70, 4], [-30, -52, 6], [-92, -22, 4], [30, -56, 5], [54, -72, 4], [76, -44, 6], [94, -20, 4]];
  const swimmer = solved
    ? `<g class="swimmer">${arm('M-14-12L-27-34L-25-62')}${arm('M14-12L27-34L25-62')}${body}${medal ? `<path d="M-9-20L0-1L9-20" fill="none" stroke="#fff" stroke-width="4"/><circle cy="5" r="9" fill="#ffcf24" stroke="${ink}" stroke-width="2"/>` : ''}${head('M-6-29q6 6 12 0')}</g>`
    : `<g class="ring">${ring('M-42 2a42 12 0 0 1 84 0')}</g><g class="swimmer">${body}${arm('M-14-12L-27-2')}${arm('M14-12L27-2')}${head('')}<circle class="oh" cy="-27" r="3" fill="${ink}"/><path class="calm" d="M-5-28q5 4 10 0" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/></g>`;
  const extra = solved ? drops.map(([x, y, r]) => `<circle class="drop" r="${r}" cy="88" style="--x:${x}px;--y:${y}px"/>`).join('')
    : [[-12, 4], [5, 6], [16, 3], [-4, 5], [10, 4]].map(([x, r], i) => `<circle class="bubble" cx="${x}" cy="118" r="${r}" style="--d:${i * .12}s"/>`).join('');
  // Loose beads from the lane rope, thrown up by the splash.
  const colours = ['#ffcf24', '#e2372b', '#0b7391', '#5bd2df'], n = medal ? 34 : 18;
  const beads = solved ? [...Array(n)].map((_, i) => { const t = i / (n - 1) * 2 - 1, k = (i * 37 % 17) / 17; return `<i style="--x:${Math.round(t * (120 + k * 90))}px;--y:${-Math.round(25 + k * 45 + (1 - Math.abs(t)) * 25)}px;--r:${Math.round(t * 500 + k * 200)}deg;--d:${(k * .18).toFixed(2)}s;--c:${colours[i % 4]}"><b></b></i>`; }).join('') : '';
  return `<div class="scene ${solved ? 'won' : 'lost'}" aria-hidden="true"><div class="pool-box"><svg viewBox="-400 0 800 130" width="800" height="130"><g transform="translate(0 ${solved ? 74 : 90})">${swimmer}</g><rect class="front" x="-400" y="90" width="800" height="40"/><path class="wave" d="M-440 90${'q10-6 20 0t20 0'.repeat(22)}"/><ellipse class="ripple" cy="91" rx="46" ry="6"/>${extra}${solved ? '' : `<g transform="translate(0 90)"><g class="ring">${ring('M42 2a42 12 0 0 1-84 0')}</g></g>`}</svg></div>${beads && `<div class="confetti">${beads}</div>`}</div>`;
}
// Starts once the scene is on screen, because the page scrolls to it first.
function playScene(el) {
  if (!el || !matchMedia('(prefers-reduced-motion:no-preference)').matches) return;
  el.classList.add('play');
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { el.classList.add('run'); o.disconnect(); } }, { threshold: .7 }).observe(el);
}
