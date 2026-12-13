// The twelve fish of the lantern tide, each with its own depth, temper and price.
export const SPECIES = [
  { id:'minnow', name:'Lantern Minnow', kg:[0.1,0.4], price:3, depth:0.25, fight:0.2, hue:'#ffd97a', spot:'pier', bait:'crumb' },
  { id:'sardine', name:'Silver Sardine', kg:[0.2,0.6], price:5, depth:0.35, fight:0.3, hue:'#cfe8ff', spot:'pier', bait:'crumb' },
  { id:'mullet', name:'Mud Mullet', kg:[0.5,1.4], price:9, depth:0.55, fight:0.45, hue:'#9fd8b4', spot:'mangrove', bait:'worm' },
  { id:'catfish', name:'Whisker Catfish', kg:[0.8,2.6], price:14, depth:0.85, fight:0.6, hue:'#8ea6c8', spot:'mangrove', bait:'worm' },
  { id:'snapper', name:'Ember Snapper', kg:[0.7,2.2], price:18, depth:0.6, fight:0.65, hue:'#ff9a6b', spot:'reef', bait:'shrimp' },
  { id:'grouper', name:'Stone Grouper', kg:[1.5,4.5], price:26, depth:0.9, fight:0.8, hue:'#b08d6f', spot:'reef', bait:'shrimp' },
  { id:'trevally', name:'Moon Trevally', kg:[1.0,3.2], price:24, depth:0.45, fight:0.85, hue:'#e8f4ff', spot:'pier', bait:'shrimp' },
  { id:'eel', name:'Glass Eel', kg:[0.4,1.1], price:21, depth:0.75, fight:0.7, hue:'#aef2e2', spot:'mangrove', bait:'glow' },
  { id:'koi', name:'Paper Koi', kg:[0.6,1.8], price:34, depth:0.3, fight:0.55, hue:'#fff3e0', spot:'pier', bait:'glow' },
  { id:'ray', name:'Velvet Ray', kg:[2.0,6.0], price:42, depth:0.95, fight:0.9, hue:'#7a86c8', spot:'reef', bait:'glow' },
  { id:'tuna', name:'Dawn Tuna', kg:[3.0,8.0], price:58, depth:0.5, fight:1.0, hue:'#5f9fd8', spot:'reef', bait:'shrimp' },
  { id:'gold', name:'Golden Tidefish', kg:[0.9,2.4], price:120, depth:0.4, fight:0.95, hue:'#ffe45e', spot:'any', bait:'glow' },
];
export const SPOTS = [
  { id:'pier', name:'Lantern Pier', note:'minnows and trevally under the lamps' },
  { id:'mangrove', name:'Mangrove Roots', note:'catfish and glass eels in the dark' },
  { id:'reef', name:'Ember Reef', note:'snapper, grouper and dawn tuna' },
];
export const BAITS = [
  { id:'crumb', name:'Rice Crumb', cost:0, note:'small fish, sure bites' },
  { id:'worm', name:'Mud Worm', cost:4, note:'mangrove fish love it' },
  { id:'shrimp', name:'Ember Shrimp', cost:9, note:'reef predators strike' },
  { id:'glow', name:'Glow Plankton', cost:16, note:'rare fish rise to the light' },
];
export function pickSpecies(spot, bait, depth, roll) {
  const pool = SPECIES.filter(s => (s.spot === spot || s.spot === 'any') && Math.abs(s.depth - depth) < 0.45);
  const weighted = pool.map(s => ({ s, w: (s.bait === bait ? 3 : 0.6) * (s.id === 'gold' ? 0.12 : 1) }));
  let total = weighted.reduce((a, x) => a + x.w, 0), r = roll * total;
  for (const x of weighted) { r -= x.w; if (r <= 0) return x.s; }
  return weighted[weighted.length - 1].s;
}
