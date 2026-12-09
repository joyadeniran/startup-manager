// Derived presentation state: does not mutate the simulation or consume its RNG.
export const CAMPUS_STAGES=Object.freeze([
 {name:'Founders’ studio',extraFloors:0,crewThreshold:0,investmentThreshold:0},
 {name:'Scale-up house',extraFloors:1,crewThreshold:8,investmentThreshold:1},
 {name:'Innovation campus',extraFloors:2,crewThreshold:16,investmentThreshold:4},
 {name:'Enterprise centre',extraFloors:4,crewThreshold:30,investmentThreshold:8},
 {name:'Landmark tower',extraFloors:6,crewThreshold:50,investmentThreshold:12}
]);
export function campusProfile(options={}){
 const raw=Array.isArray(options.employees)?options.employees.length:Number(options.employees??options.staff?.length??0);
 const employees=Number.isFinite(raw)?Math.max(0,Math.trunc(raw)):0;
 const facilities={};
 for(const k of ['engineering','sales','operations','boardroom']){
   const n=Number(options.facilities?.[k]??1);
   facilities[k]=Number.isFinite(n)?Math.min(5,Math.max(1,Math.trunc(n))):1;
 }
 const investment=Object.values(facilities).reduce((s,n)=>s+n-1,0);
 let tier=0;
 for(let i=1;i<CAMPUS_STAGES.length;i++){const t=CAMPUS_STAGES[i];if(employees>=t.crewThreshold||investment>=t.investmentThreshold)tier=i;}
 const stage=CAMPUS_STAGES[tier],next=CAMPUS_STAGES[tier+1]||null;
 return {tier,name:stage.name,extraFloors:stage.extraFloors,floors:3+stage.extraFloors,employees,investment,facilities,annex:tier>=2,next:next?{name:next.name,staff:Math.max(0,next.crewThreshold-employees),upgrades:Math.max(0,next.investmentThreshold-investment)}:null};
}
const districts={
 Lagos:{style:'Marina waterfront',water:true,height:1,palette:[0x78999d,0x517b8d,0xd4b998,0x8bafa6],ground:0xb9b5a1,sky:0xffe7c4,seed:12},
 Accra:{style:'Atlantic garden district',water:true,height:.65,palette:[0xd7bf9a,0xf0dbb4,0x85a4a5,0xbb876c],ground:0xcfb591,sky:0xffead0,seed:24},
 Nairobi:{style:'Highland innovation district',water:false,height:.88,palette:[0xb3c4b1,0x597e85,0xd0bfa7,0x6d9c8d],ground:0xa6ad8a,sky:0xe9edda,seed:36},
 Johannesburg:{style:'Highveld business district',water:false,height:1.15,palette:[0xbea890,0x72858c,0xb8a58f,0x597788],ground:0xb2a68c,sky:0xf2e4c8,seed:48},
 Cairo:{style:'Riverfront district',water:true,height:.8,palette:[0xd8b88b,0xc4a47d,0xe3c79c,0x81989e],ground:0xd0b38a,sky:0xffe5c0,seed:60},
 London:{style:'River & brick district',water:true,height:1.1,palette:[0x9c9f9e,0x648391,0x92776a,0xc6c5bc],ground:0xa3a79f,sky:0xdde8e8,seed:72},
 Dubai:{style:'Desert glass district',water:false,height:1.75,palette:[0xd9c3a0,0x7da6b4,0xb6d1cf,0xe5d3b6],ground:0xd9c39e,sky:0xffe9c8,seed:84},
 'New York':{style:'Metropolitan grid',water:true,height:1.9,palette:[0x7d909b,0x657f8f,0xb8b6b0,0x9a9387],ground:0xa9a8a0,sky:0xe3e9e5,seed:96},
 Singapore:{style:'Garden skyline district',water:true,height:1.45,palette:[0x87b6b6,0x557f99,0xcad8cc,0x90ad96],ground:0x9faf90,sky:0xe7efd7,seed:108},
 'San Francisco':{style:'Bay technology district',water:true,height:1.15,palette:[0xb0c3c6,0x678ba3,0xd0c3b1,0x92aeb6],ground:0xb0b5b0,sky:0xe1edf0,seed:120}
};
export function districtProfile(location='Lagos'){return {name:String(location),...(districts[location]||districts.Nairobi)};}
export const WORKSPACE_SCENES=Object.freeze({
 inbox:['operations','Communications','Your company’s daily rhythm'],
 calendar:['overview','Planning floor','The decisions that shape the next chapter'],
 company:['tower','Company campus','Your company’s physical footprint'],
 employees:['employees','People & culture','Meet the people building your company'],
 talent:['talent','Recruitment lounge','A new conversation could change everything'],
 products:['products','Product studio','Where ideas become real products'],
 sales:['sales','Commercial floor','Relationships, pipeline and revenue'],
 marketing:['marketing','Growth studio','Your company’s voice in the market'],
 operations:['operations','Operations centre','Infrastructure that keeps the business moving'],
 finance:['finance','Finance office','Capital allocation and the health of the business'],
 investors:['investors','Investor suite','Where preparation meets opportunity'],
 board:['investors','Boardroom','The people entrusted with your company’s direction'],
 intelligence:['district','Market observatory','A changing world beyond your windows'],
 competitors:['district','Rival district','See your company in a wider business world'],
 partnerships:['sales','Partnership suite','Build relationships across the ecosystem'],
 expansion:['tower','Global campus','The next market is a new chapter'],
 media:['district','City wire','A world that responds to your decisions'],
 achievements:['tower','Legacy view','The company you have built'],
 career:['tower','Founder’s journey','Look back at the footprint of your decisions'],
 settings:['overview','Control room','Make the experience yours']
});
