# Startup Manager 2027 shared implementation contract
Browser-native ES modules, no packages / external services. dist/engine.js, dist/scenes.js, dist/views.js, dist/app.js + styles.css. Buildless static app. All state serializable.

## Engine interface
Exports createGame(config={}), advance(state, days=1, options={interrupt:true}), act(state,type,payload={}), metrics(state), rankings(state,by='revenue'), beginDeal(state,{type,targetId}), dealTurn(state,tactic='observe',concession=0), advisor(state), validate(state), INDUSTRIES, LOCATIONS, ROLES, ACHIEVEMENTS.
State mutates in place; methods return {ok:boolean,message:string,...optional}. UI persists after actions. advance may stop on critical events; returns actualDays. Save seed/rng in state for reproducibility. beginDeal sets state.deal; dealTurn appends progressive dialogue, resolves once; no repeated awards.

## Shared state/UI shape
state={version:1,id,seed,rng,day:0,company:{name,color,industry:'SaaS',location:'Lagos',businessModel,founderOwnership:100,reputation:45,boardConfidence:65,compliance:70,infrastructure:60,marketingBudget:1000,departments:{}},founder:{name,nationality,age,background,attributes:{leadership,sales,negotiation,finance,marketing,technology,networking,vision,risk,operations},xp:0,personalCash:0},employees:[],talent:[],products:[],leads:[],customers:[],competitors:[],messages:[],news:[],history:[],ledger:[],capTable:[],campaigns:[],expansions:[],achievements:[],careerLog:[],events:[],promises:[],deal:null,settings:{sound:false,reduceMotion:false,speed:1},economy:{demand:1,inflation:3.2,interestRate:7.5,sentiment:60,phase:'Steady growth'},ended:false}
Employee={id,name,role,department,age,nationality,location,salary,skill:1..20,potential:1..20,morale:0..100,loyalty:0..100,personality,bio,attributes:{technical,communication,leadership,creativity,discipline,commercial},performance,contractEnd,scouted:boolean,avatar:0..9}
Product={id,name,stage:'development'|'beta'|'live'|'retired',progress:0..100,quality:0..100,reliability:0..100,innovation:0..100,price,customers,complexity,budget,maintenance,description}
Lead={id,name,contact,role,industry,value:annualContract,stage:'Lead'|'Qualified'|'Demo'|'Proposal'|'Negotiation'|'Won'|'Lost',probability:0..100,requirements,personality,decisionDay,competitor,paymentTerms:30|60|90}
Competitor={id,name,ceo,bio,quote,avatar,strategy,location,cash,employees,customers,revenue:monthly,profit:monthly,valuation,quality,price,reputation,morale,growth,previousRank,status:'active'|'acquired'|'bankrupt',history:[]}
Message={id,day,sender,subject,body,category:'Team'|'Sales'|'Finance'|'Product'|'Market'|'Board'|'Crisis',read:false,archived:false,critical:false,choices:[{id,label,hint}],resolved:false,relatedId}
News={id,day,title,body,category,company,impact}
History={day,cash,revenue,profit,customers,valuation}
CapTable=[{name,shares,role}] shares sum 100.
Deal={id,type:'enterprise'|'investment'|'partnership'|'acquisition',targetId,title,counterparty,contact,personality,round:0,maxRounds:6,confidence:0..100,offer,originalOffer,concession:0,log:[{speaker,text,time,tone}],status:'active'|'won'|'lost'|'walked',outcome:null,probability}

metrics(state) -> {cash,revenue,mrr,profit,monthlyExpenses,payroll,burn,runway,valuation,customers,retention,marketShare,morale,ownership,employees,receivables,debt,inventory,assets,liabilities,equity,balanced,monthlyGrowth,cogs,grossProfit,rent,infrastructure,marketing,research,tax,interest,profitMargin}
rankings -> array incl player {id,name,ceo,rank,previousRank,revenue,profit,valuation,marketShare,quality,growth,morale,reputation,isPlayer}
advisor -> {title,text,actionLabel,actionPage,confidence,risk}

## Actions required (act type, payload)
hire {id,salary,equity}; scout {id}; train {id}; promote {id}; dismiss {id}; assign {id,department}; promise {id}; renew {id}; buildProduct {name,price,budget,complexity}; launch {id}; improveProduct {id}; retireProduct {id}; setPrice {id,price}; advanceLead {id}; campaign {channel,budget,duration}; setBudget {key,value}; infrastructure {}; compliance {}; research {}; borrow {amount}; repay {amount}; resolveMessage {id,choice}; postponeMessage {id}; archiveMessage {id}; readMessage {id}; expand {location}; partnership {id}; acquire {id}; boardStrategy {strategy}; press {style}; dividend {amount}; foundCompany {name}; scenario {type}; upgradeFacility {facility}; restart optional.
Every action must validate affordability, uniqueness and requirements. Failed actions return message. Not every optional late-game action required, disclose unavailable rather than no-op. Support 12 named industries incl SaaS (detail SaaS, Fintech, E-commerce), ten cities, four difficulty levels. Config accepts {founderName,companyName,industry,location,difficulty,capital,seed,attributes,color,cofounders,nationality,age,background,warRoom?}. Initial startup 3 employees, live product, small starting customer base and 6 leads. Default capital 180000, name Aster Labs, founder Joy Adeniran.

## Views module interface
Views owned by agent. Export renderPage(page,state,ui,helpers) returns HTML string OR null for root-handled pages home/campus/deal/setup/title. helpers={esc,money,num,pct,date,icon,avatar,button,tag,metric,chart,progress}. Use data-action="..." and data-id / data-value / data-page for event delegation; action names match engine where possible. Root handles nav via data-page, actions via data-action. Export renderModal(type,state,id,helpers) optional. Provide app integration documentation listing extra action names/forms. Use existing class conventions or create views.css for own styles. DO NOT edit app.js, index.html, styles.css, engine.js, scenes.js.

## Scene module interface
Export mountCampus(canvas,options={employees,quality,onSelect,reduceMotion}), mountBoardroom(canvas,options={confidence,speaker,reduceMotion}), portrait(avatarIndex,size=40) (HTML string), each mount returns {destroy(),setFocus(location),update(options)}. Canvas2D/CSS rich isometric stylized original artwork with moving staff, plants, architecture, tables, light reflections, atmospheric detail. No external assets required. Scenes mounted by root. Agent owns scenes.js and scenes.css only.

## Additions in 2.2.0-beta.4
- `state.endKind`: `''` while playing, `'liquidity'` (recoverable cash pause), `'removed'` (final board removal) or `'bankrupt'` (final wind-down). `state.ended` keeps its meaning. Older saves are normalized on first use.
- `advance(state, days, {interrupt:true})` refuses while an unresolved, unpostponed critical decision with choices exists: `{ok:false, reason:'decision', messageId}`. It also refuses with `reason:'meeting'` during an active deal and `reason:<endKind>` when ended. Successful results add `reason` (`'decision'` or an end kind or `null`) and `messageId`, and `interrupted` is true when a new critical message arrived, even on the final day. `{interrupt:false}` keeps the previous behavior for simulations.
- `act()` refuses every action except `readMessage`, `archiveMessage` and `requestAdvice` while a deal is active or after a final end state.
- New actions, valid only while `endKind==='liquidity'`: `rescueRound {}` and `windDown {}`.
- `validate()` additionally checks the shape of every nested record that screens read (employees, talent, products, leads, customers, competitors, messages and their choices, news, history, ledger, cap table, campaigns, expansions, achievements, career log, events, promises, receivables, loans, scheduled items, investors, partners) and `endKind`.
- Storage API (`dist/persistence.js`) is asynchronous and revision-checked: `openStore`, `saveActive(state, baseRevision)`, `replaceActive(state, archiveName)`, `saveSlot(state, name, {kind})`, `deleteSlot`, `loadSlot`; see SPEC.md §5.
- Player cloud API: `status` and `download` summaries include `careerId`; `save` accepts up to 8,000,000 bytes.
