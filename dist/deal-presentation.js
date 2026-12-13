// Presentation only. Never call the engine, consume randomness, or modify confirmed state.
// Preserve the actual numerical evidence and settlement text from the authoritative transcript.
const shared=[['listen','Discover priorities','Listen for their actual concern.','eye'],['firm','Hold terms','Maintain the existing proposal; evidence and reputation matter.','intelligence'],['relationship','Build trust','Use the company’s existing reputation to strengthen the relationship.','employees']];
const tactics=(value,data,concede)=>[
 ['value',...value,'products'],shared[0],['data',...data,'chart'],['concede',...concede,'handshake'],shared[1],shared[2]
];
const profiles={
 enterprise:{title:'Enterprise sales',department:'Sales',teamLabel:'Your commercial lead',valueLabel:'annual contract',concessionLabel:'Contract discount',concessionHint:'Reduces the original annual contract value; never compounded.',tactics:tactics(['Product proof','Demonstrate quality and reliability to the buyer.'],['Buyer evidence','Show measurable product quality and reputation.'],['Discount price','Reduce the original contract price.'])},
 investment:{title:'Investment pitch',department:'Finance',teamLabel:'Your finance lead',valueLabel:'investment',concessionLabel:'Valuation discount',concessionHint:'Lowers requested pre-money valuation; the investment amount is unchanged.',tactics:tactics(['Product evidence','Show the quality and reliability behind the business.'],['Financial case','Present revenue, operating results and governance.'],['Lower valuation','Offer a lower pre-money valuation; this can increase dilution.'])},
 partnership:{title:'Strategic partnership',department:'Sales',teamLabel:'Your commercial lead',valueLabel:'integration cost',concessionLabel:'Integration cost reduction',concessionHint:'December rules reduce the integration amount from the original offer; no new obligations are created.',tactics:tactics(['Delivery proof','Show product readiness for the collaboration.'],['Commercial evidence','Use current product quality and reputation.'],['Revise cost','Reduce the proposed integration cost under the current rules.'])},
 acquisition:{title:'Acquisition talks',department:'Sales',teamLabel:'Your commercial lead',valueLabel:'purchase price',concessionLabel:'Purchase premium',concessionHint:'Raises the purchase price from the original offer; integration costs are additional.',tactics:tactics(['Product capability','Show the strength of the operating business.'],['Operating evidence','Present measurable quality and reputation.'],['Increase offer','Raise the original acquisition price.'])}
};
for(const profile of Object.values(profiles)){for(const tactic of profile.tactics)Object.freeze(tactic);Object.freeze(profile.tactics);Object.freeze(profile)}
export const dealPresentation=deal=>profiles[deal?.type]||profiles.enterprise;
const openings={
 distribution:'Before we proceed, we need to agree how distribution will work, what integration will cost and how both businesses benefit.',
 technology:'A shared infrastructure arrangement depends on clear technical responsibilities, reliable delivery and an integration budget that works for both of us.',
 community:'Our community depends on trust. Let us discuss what each side will contribute, how referrals work and what the integration requires.'
};
const listens={
 distribution:'We need clarity on the distribution responsibilities, what your team can deliver and the budget for getting the relationship started.',
 technology:'Delivery reliability is central to this arrangement. We need a realistic integration budget and a clear division of technical responsibilities.',
 community:'We value credible commitments and a reliable working relationship. Let us be specific about responsibilities and the integration budget.'
};
const scripts={
 'Let me demonstrate where the product creates value and how we deliver it.':{
 enterprise:['Let me show how our product creates value for your business and how we deliver it.','I want to bring the conversation back to what our product can actually deliver.'],
 investment:['Let me demonstrate the product behind our business and the quality of its execution.','Let us look at the operating product rather than relying on the pitch alone.'],
 partnership:['Let me show the product capabilities that would support this collaboration.','I want to demonstrate the delivery capability behind our proposed partnership.'],
 acquisition:['Let me show the operating capabilities that would support the combined business.','Let us look at the product and execution capability we bring to this transaction.']},
 'Here are the numbers, the assumptions behind them, and the risks we can measure.':{
 enterprise:['Here is the evidence behind our offer, including its assumptions and measurable risks.','Let us compare the proposal against the facts we can substantiate.'],
 investment:['Let us examine the business numbers, the assumptions and the risks behind our investment case.','I would like to anchor this pitch in the evidence rather than projections alone.'],
 partnership:['Here is the evidence behind the proposed collaboration, including the risks we can measure.','Let us review the commercial evidence behind the arrangement.'],
 acquisition:['Here is the evidence we can bring to this purchase discussion, including measurable risks.','Let us ground the transaction in operating evidence and explicit assumptions.']},
 'The proposal reflects the value and commitments involved. These terms are what we can deliver responsibly.':{
 enterprise:['We are maintaining the contract terms we can deliver responsibly.','We stand by the existing proposal and the commitments behind it.'],
 investment:['We stand by the proposed terms and the business case behind them.','Our requested terms reflect the evidence and commitments we can responsibly support.'],
 partnership:['The integration terms reflect the commitments we believe both businesses can support.','We are holding to the existing partnership proposal.'],
 acquisition:['The current purchase terms reflect our assessment of the transaction.','We are holding the offer at the level we believe we can support responsibly.']},
 'We want a durable working relationship with honest expectations on both sides.':{
 enterprise:['We want this customer relationship to last beyond the contract signature.','Let us set honest expectations for the relationship after the sale.'],
 investment:['We want a long-term investor relationship built on honest expectations.','We value a shareholder relationship founded on clear commitments.'],
 partnership:['We want a collaboration that benefits both businesses and is built on trust.','We want clear, credible expectations on both sides of this relationship.'],
 acquisition:['We want an honest working relationship throughout this transaction and beyond.','We want the seller to understand how we approach the relationship.']},
 'Our team is weighing value, risk, implementation and the terms already proposed.':{
 enterprise:['We are considering the contract value, implementation risk and your existing terms.','Our buying team is still weighing the commercial and delivery trade-offs.'],
 investment:['We are reviewing the investment terms alongside the risks and evidence you have presented.','Our investment team is weighing the proposal against the business case.'],
 partnership:['We are weighing the integration commitment, delivery risks and proposed benefits.','We are reviewing what each business would gain and what it would take to deliver.'],
 acquisition:['We are reviewing the purchase terms and the risks of carrying out this transaction.','Our team is weighing the proposed price against the execution risks.']},
 'That is a concrete change to the terms. It helps, although the remaining execution risks still matter.':{
 enterprise:['The revised contract price is a concrete change. We still have implementation risks to consider.','The revised commercial offer helps; delivery concerns remain.'],
 investment:['The revised valuation helps move the discussion forward. We still need to consider execution risk.','We recognise the adjustment to valuation, but the business risks have not disappeared.'],
 partnership:['The revised integration amount changes the proposal. Delivery responsibilities still matter.','We have noted the cost adjustment; the remaining execution concerns still need attention.'],
 acquisition:['The improved purchase offer helps move discussions forward. Integration risk remains.','We recognise the revised price, but the transaction still carries execution risk.']},
 'Those are the terms already on the table. Repeating them does not change the risk assessment.':{
 enterprise:['We have already reviewed that contract offer. Repeating it does not resolve our risk concerns.'],
 investment:['We have already considered those investment terms. The risk assessment is unchanged.'],
 partnership:['Those are the same integration terms. We still need to consider delivery risk.'],
 acquisition:['That is the purchase offer already under review. The transaction risks remain.']},
 'We have an agreement. Now the work of delivering it begins.':{
 partnership:['We have an agreement. Now both businesses need to deliver the partnership commitments.'],
 acquisition:['We have an agreement. The work of integrating the acquired business begins now.']},
 'We appreciate the conversation, but the risk and value do not align closely enough for us to commit today.':{
 enterprise:['Thank you for the discussion. We cannot commit to the contract on the current risk and value assessment.'],
 investment:['Thank you for the pitch. The investment case and risk assessment are not aligned closely enough today.'],
 partnership:['Thank you for exploring the collaboration. We are not ready to commit to the arrangement today.'],
 acquisition:['Thank you for the discussions. We cannot agree to the acquisition on the current assessment.']}
};
export function presentDealLine(deal,line){
 if(!line||typeof line.text!=='string')return '';
 const original=line.text,type=deal?.type;
 if(type==='partnership'&&line.speaker==='counterparty'){
  if(original==='Let us be clear about the investment, delivery responsibilities and how we both benefit.')return openings[deal.targetId]||original;
  if(original==='Clear responsibilities, a realistic integration budget and reliable delivery matter most.')return listens[deal.targetId]||original;
 }
 const variants=Object.hasOwn(scripts,original)?scripts[original][type]:null;
 if(!variants?.length)return original;
 const log=Array.isArray(deal.log)?deal.log:[],index=log.indexOf(line);
 const previous=index<0?0:log.slice(0,index).filter(x=>x.text===original&&x.speaker===line.speaker).length;
 return variants[previous%variants.length];
}
