import { createHash } from 'node:crypto';
import { OFFICIAL } from './official-routes.ts';

export interface Protocol { slug:string; name:string; category:string|null; chains:string[]; tvl_usd:number; change_7d:number|null; mcap_usd:number|null; listed_at:string|null; gecko_id:string|null; symbol:string|null }
export interface Snapshot { as_of:string; source:string; floor_usd:number; protocols:Protocol[]; watchlist:string[] }
export interface PeerModel { multiple:number; peers:number; source:'category'|'global'; group:string }
export interface Row extends Protocol { rank:number; tier:'WATCHLIST'|'EXPANSION'; confidence:'High'|'Low'; age_days:number|null; implied_value_usd:number; peer:PeerModel; weekly_factor:number; maturity_factor:number; farm_mode:'farm'|'monitor-only'; official_url:string|null; official_checked:string|null; farm_steps:string[] }
export interface Radar { as_of:string; floor_usd:number; watchlist_size:number; expansion_size:number; row_count:number; peer_global_multiple:number; peer_global_count:number; min_category_peers:number; rows:Row[] }

const MIN_PEERS=5, EXPANSION=158, AS_OF='2026-11-14';
const excludedCategory=new Set(['Bridge','Canonical Bridge','Liquid Staking','Liquid Restaking','Restaked BTC','CEX']);
const versioned=/\s(?:v\d+(?:\.\d+)?|\d+\.\d+)$/i;
const exchange=/^(?:Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const derived=/\b(?:wrapped|staked|staking)\b/i;

// Group the snapshot's own categories into practical peer cohorts; unknown categories remain explicit.
export function peerGroup(category:string|null):string {
 const c=(category||'').toLowerCase();
 if (/\b(rwa|real world|stablecoin|stablecoins|tokenized|algo-stables)\b/.test(c)) return 'RWA/Stablecoin';
 if (/\b(game|gaming|games|social|nft|metaverse)\b/.test(c)) return 'Game/Social';
 if (/\b(layer 1|layer 2|rollup|appchain|sidechain|chain)\b/.test(c)) return 'L1/L2';
 if (/\b(oracle|infrastructure|services|wallet|identity|data availability|messaging|launchpad|payments|crypto card|ai agents|decentralized ai)\b/.test(c)) return 'Infrastructure';
 if (/\b(defi|dexs?|lending|yield|risk curators?|onchain capital allocator|basis trading|derivatives?|perpetuals?|cdp|staking pool|bridge|options?|insurance|farm|liquidity manager|synthetics?|indexes|vault|cede?fi|privacy|anchor btc|decentralized btc|token locker|otc marketplace|collateral|prediction market|governance incentives?|restaking|cex)\b/.test(c)) return 'DeFi';
 return category ? `Other · ${category}` : 'Other · uncategorized';
}
const median=(a:number[])=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?s.length%2?s[(n-1)/2]!:(s[n/2-1]!+s[n/2]!)/2:1};
const quantile=(s:number[],q:number)=>s[Math.min(s.length-1,Math.max(0,Math.ceil(q*s.length)-1))]!;
const ageDays=(asOf:string,date:string|null)=>date?Math.max(0,Math.floor((Date.parse(asOf+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000)):null;
const peerKey=(p:Protocol)=>p.gecko_id!==null||p.symbol!==null;

function steps(p:Protocol,mode:'farm'|'monitor-only',url:string|null):string[] {
 const chain=p.chains[0]||'the listed chain';
 if(mode==='monitor-only') return [
  `${p.name}: keep this candidate on a watch-only wallet list; its snapshot row records no token, but no official app destination was independently verified for this build. Do not connect a wallet or send funds. Cost: $0. Time: 3 minutes.`,
  `Check ${p.name}'s public status from a search result you verify against its own documentation and social account; reject sponsored lookalike links. No official URL is bundled for this row. Cost: $0. Time: 10 minutes monthly.`,
  `Revisit ${p.name} only after its official docs identify a live product and chain matching ${chain}; record the page, date and change before considering a test action. Cost: $0. Time: 5 minutes monthly.`,
  `If an official campaign appears, verify its terms and contract from two first-party pages, then use a separate wallet with a small capped balance; skip it if terms or contracts are unclear. Cost: $0 until verified. Time: 15 minutes to review.`
 ];
 const action=p.category==='Lending'||p.category==='CDP'?'Review collateral and withdrawal terms, then test only a small stable-asset supply':p.category==='Dexs'||p.category==='Yield'||p.category==='Yield Aggregator'?'Review pool assets and withdrawal terms, then test only a small swap or LP position':p.category==='RWA'?'Read eligibility, jurisdiction and redemption terms before considering any subscription':`Review ${p.name}'s documented low-risk action and exit route before considering a capped test`;
 return [
  `Open ${p.name}'s verified official destination (${url}) and confirm its documentation lists ${chain}; never use a search ad or a third-party claim link. Cost: $0. Time: 5 minutes.`,
  `${action} on ${chain}. Cost: at most $${p.tvl_usd>=1e9?100:50} plus the displayed network fee. Time: 15 minutes.`,
  `Save the transaction hash and dated page in a private activity log; do not repeat actions for points unless the official campaign terms say they qualify. Cost: $0. Time: 3 minutes.`,
  `Recheck the same official docs monthly; withdraw through the documented route if terms change, and claim only from a first-party page. Cost: network fee shown before signing. Time: 10 minutes monthly.`
 ];
}

export function buildRadar(s:Snapshot):Radar {
 const ratios=s.protocols.filter(p=>peerKey(p)&&p.mcap_usd!==null&&p.tvl_usd>0).map(p=>({p,r:p.mcap_usd!/p.tvl_usd}));
 const sorted=ratios.map(x=>x.r).sort((a,b)=>a-b); const lo=quantile(sorted,.05),hi=quantile(sorted,.95);
 const clipped=ratios.map(x=>({...x,r:Math.max(lo,Math.min(hi,x.r))}));
 const global=median(clipped.map(x=>x.r));
 const cohort=new Map<string,number[]>();
 for(const x of clipped){const k=peerGroup(x.p.category),a=cohort.get(k)||[];a.push(x.r);cohort.set(k,a)}
 const watch=new Set(s.watchlist),bySlug=new Map(s.protocols.map(p=>[p.slug,p]));
 const core=s.watchlist.map(slug=>bySlug.get(slug)).filter((p):p is Protocol=>!!p);
 const eligible=s.protocols.filter(p=>!watch.has(p.slug)&&p.gecko_id===null&&p.symbol===null&&!excludedCategory.has(p.category||'')&&!derived.test(p.name)&&!versioned.test(p.name)&&!exchange.test(p.name));
 // Expansion objective: TVL × bounded 7d momentum; tracked age breaks ties. All inputs are snapshot fields.
 const objective=(p:Protocol)=>p.tvl_usd*Math.max(.5,Math.min(1.5,1+(p.change_7d??0)/100));
 const expansion=eligible.sort((a,b)=>objective(b)-objective(a)||(ageDays(s.as_of,b.listed_at)??-1)-(ageDays(s.as_of,a.listed_at)??-1)||a.slug.localeCompare(b.slug)).slice(0,EXPANSION);
 const selected=[...core.map(p=>({p,tier:'WATCHLIST' as const})),...expansion.map(p=>({p,tier:'EXPANSION' as const}))];
 const rows=selected.map(({p,tier})=>{
  const group=peerGroup(p.category),same=cohort.get(group)||[],use=same.length>=MIN_PEERS?same:null,multiple=use?median(use):global;
  const age=ageDays(s.as_of,p.listed_at),weekly=Math.max(.5,Math.min(1.5,1+(p.change_7d??0)/100)),maturity=1+.1*Math.min((age??0)/365,3);
  const implied=Math.max(1,Math.min(100_000_000_000_000,Math.round(p.tvl_usd*multiple*weekly*maturity)));
  const official=OFFICIAL[p.slug]; const mode=official?'farm':'monitor-only';
  return {...p,tier,confidence:tier==='WATCHLIST'?'High' as const:'Low' as const,age_days:age,implied_value_usd:implied,peer:{multiple,peers:use?same.length:clipped.length,source:use?'category' as const:'global' as const,group},weekly_factor:weekly,maturity_factor:maturity,farm_mode:mode,official_url:official?.url||null,official_checked:official?.checked||null,farm_steps:steps(p,mode,official?.url||null)};
 });
 rows.sort((a,b)=>b.implied_value_usd-a.implied_value_usd||a.slug.localeCompare(b.slug)); rows.forEach((r,i)=>r.rank=i+1);
 return {as_of:s.as_of,floor_usd:s.floor_usd,watchlist_size:core.length,expansion_size:expansion.length,row_count:rows.length,peer_global_multiple:global,peer_global_count:clipped.length,min_category_peers:MIN_PEERS,rows};
}

export function dataScript(data:Radar){return `window.RADAR=${JSON.stringify(data)};\n`}
export function checkBoard(data:Radar,s:Snapshot):string|null {
 if(data.rows.length<100||data.rows.length>198)return `row count ${data.rows.length} is outside 100..198`;
 if(data.watchlist_size!==s.watchlist.length)return 'watchlist count differs from snapshot';
 const protocols=new Map(s.protocols.map(p=>[p.slug,p]));
 const seen=new Set<string>();
 const ranks=new Set<number>();
 for(let i=0;i<data.rows.length;i++){
  const r=data.rows[i]!;
  const source=protocols.get(r.slug);
  if(!source)return `unknown snapshot slug ${r.slug}`;
  if(seen.has(r.slug))return `duplicate ${r.slug}`;
  seen.add(r.slug);
  if(r.name!==source.name)return `name changed for ${r.slug}`;
  if(!Number.isSafeInteger(r.rank)||r.rank<1||r.rank>data.rows.length||ranks.has(r.rank))return `invalid or duplicate rank for ${r.slug}`;
  ranks.add(r.rank);
  if(!Number.isSafeInteger(r.implied_value_usd)||r.implied_value_usd<1||r.implied_value_usd>100_000_000_000_000)return `invalid value for ${r.slug}`;
  if(i&&r.implied_value_usd>data.rows[i-1]!.implied_value_usd)return `order mismatch ${r.slug}`;
  if((r.tier==='WATCHLIST')!==s.watchlist.includes(r.slug))return `tier does not match watchlist for ${r.slug}`;
  if(r.peer.multiple<=0||r.peer.peers<1)return `invalid peer basis for ${r.slug}`;
  if(r.peer.source==='category'&&r.peer.peers<MIN_PEERS)return `thin category used for ${r.slug}`;
  if(r.peer.source==='global'&&r.peer.peers!==data.peer_global_count)return `global fallback count differs for ${r.slug}`;
  if(r.farm_mode==='monitor-only'&&r.official_url!==null)return `unverified farm URL for ${r.slug}`;
  if(r.farm_mode==='farm'&&!OFFICIAL[r.slug])return `farm URL is not in the static map for ${r.slug}`;
  if(r.farm_steps.length<3||r.farm_steps.length>12)return `farm step count for ${r.slug}`;
  if(r.farm_steps.some(x=>x.trim().length<20||x.trim().length>600))return `farm step length for ${r.slug}`;
 }
 for(let rank=1;rank<=data.rows.length;rank++)if(!ranks.has(rank))return `rank sequence misses ${rank}`;
 const missing=s.watchlist.filter(slug=>!seen.has(slug));
 if(missing.length)return `missing watchlist ${missing.join(', ')}`;
 const values=new Set(data.rows.map(r=>r.implied_value_usd));
 if(values.size<2)return 'all rows share one implied value';
 return null;
}
export function snapshotHash(s:string){return createHash('sha256').update(s).digest('hex')}
