import { Router } from 'express';
import { requireAuth, csrfProtection } from '../middleware/security.js';
import { fields, id } from '../services/errors.js';
import { startBreak, currentBreak } from '../services/break-start.js';
import { decideBreak } from '../services/break-decision.js';
export function breakRoutes({db,auth,now,config}) {
  const router=Router(),authenticated=requireAuth(auth,now),csrf=csrfProtection(config.origins);
  router.get('/breaks/current',authenticated,(req,res)=>res.json({data:currentBreak(db,req.user.id,now())}));
  router.post('/focus-sessions/:sessionId/break',authenticated,csrf,(req,res)=>{
    fields(req.body??{},[],[]);
    res.status(200).json({data:startBreak(db,req.user.id,id(req.params.sessionId),now())});
  });
  for(const action of ['continue','stop']) router.post(`/breaks/:breakId/${action}`,authenticated,csrf,(req,res)=>{
    fields(req.body??{},[],[]);
    res.json({data:decideBreak(db,req.user.id,id(req.params.breakId),action,now())});
  });
  return router;
}
