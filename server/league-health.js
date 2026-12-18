// Aggregate only. New runs do not require historical checkpoints.
export function scoringHealth(db,version){
 const season=db.season();
 const {total,current}=db.first(`SELECT COUNT(*) total,
  COUNT(CASE WHEN json_valid(metrics) THEN CASE WHEN json_extract(metrics,'$.scoringVersion')=? THEN 1 END END) current
  FROM entries`,version);
 const {checkpoints,invalid}=db.first(`SELECT COUNT(*) checkpoints,
  COUNT(CASE WHEN e.id IS NULL OR c.revision>e.revision THEN 1 END) invalid
  FROM scoring_checkpoints c LEFT JOIN entries e ON e.id=c.entry_id WHERE c.version=?`,version);
 return {version,ready:season?.scoringVersion===version&&current===total&&!invalid,total,current,checkpoints,invalid};
}
export function allowDuringReview(method,path,body){
 return method==='GET'||['logout','recover','link','admin/stats','admin/registrations'].includes(path)
  ||(path==='join'&&typeof body?.code==='string'&&/^[a-f0-9]{64}$/.test(body.code));
}
