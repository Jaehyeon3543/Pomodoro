import { Router } from 'express';
import { requireAuth, csrfProtection } from '../middleware/security.js';
import { preferences, savePreferences } from '../services/preferences.js';
import { profile } from '../services/profile.js';
export function accountRoutes({db,auth,now,config}) {
  const router=Router(), authenticated=requireAuth(auth,now);
  router.get('/account/profile',authenticated,(req,res)=>res.json({data:profile(db,req.user.id)}));
  router.get('/account/preferences',authenticated,(req,res)=>res.json({data:preferences(db,req.user.id)}));
  router.put('/account/preferences',authenticated,csrfProtection(config.origins),(req,res)=>res.json({data:savePreferences(db,req.user.id,req.body,now())}));
  return router;
}
