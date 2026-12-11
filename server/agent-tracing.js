// Prepared for Cloudflare custom harness tracing. No payload attributes.
// Agent is deterministic, so there are no LLM/chat spans.
const operations=new Set(['review_company','request_recommendation','apply_recommendation']);
export function withMiraTrace(tracing,conversationId,operation,work){
 if(!operations.has(operation))throw Error('Unexpected trace operation');
 if(!tracing?.enterSpan)return work();
 return tracing.enterSpan('invoke_agent Mira',span=>{
  span.setAttribute('gen_ai.operation.name','invoke_agent');
  span.setAttribute('gen_ai.agent.name','mira-chief-of-staff');
  span.setAttribute('gen_ai.agent.id','mira-season-01');
  span.setAttribute('gen_ai.conversation.id',conversationId);
  return tracing.enterSpan('execute_tool '+operation,tool=>{
   tool.setAttribute('gen_ai.operation.name','execute_tool');
   tool.setAttribute('gen_ai.tool.name',operation);
   return work();
  });
 });
}
