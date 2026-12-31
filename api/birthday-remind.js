const {timingSafeEqual}=require('node:crypto');
/* 매일 자정(한국 시간 0시대) 생일 알림. 같은 날 두 번 보내지 않도록 서버에서 기록해요. */
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).end();
 const secret=process.env.CRON_SECRET,got=Buffer.from(req.headers.authorization||''),want=Buffer.from('Bearer '+(secret||''));
 if(!secret||got.length!==want.length||!timingSafeEqual(got,want))return res.status(401).json({error:'Unauthorized'});
 try{const rt=require('../lib/community-runtime.cjs').getRuntime(),out=await rt.run({system:true},{action:'bdayRemind'});
  /* 아침에도 참석 응답 마감 명단 확인 (일정은 마감 다음 날 아침에 보냄 · 이미 보냈으면 건너뜀) */
  let report=null;try{report=await rt.run({system:true},{action:'rsvpReport'});}catch(e){console.error('[rsvp-report]',e.code||e.name||e.message);report={error:true};}
  /* 자정 크론: 0시에 보내기로 한 인사 알림도 바로 확인 (5분마다 도는 예약 알림보다 먼저 닿을 수 있게 · 두 번 보내지 않음) */
  let due=null;try{due=await rt.run({system:true},{action:'pushDue'});}catch(e){console.error('[push-due]',e.code||e.name||e.message);due={error:true};}
  return res.json({...out,report,due});}
 catch(e){console.error('[birthday-remind]',e.code||e.name||e.message);return res.status(500).json({error:'Birthday reminder failed'});}
};
