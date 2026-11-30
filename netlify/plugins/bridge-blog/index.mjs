import { getStore } from '@netlify/blobs';
import { stageApprovedRecords } from './stage.mjs';
import { siteId,storeName } from '../../../lib/bridge-blg-intake.mjs';
export const onPreBuild = async ({utils})=>{
  if(process.env.CONTEXT!=='production'||process.env.SITE_ID!==siteId||process.env.BRIDGE_BLG_BUILD_IMPORT!=='true') return;
  try{
    const store=getStore({name:storeName,consistency:'strong'});
    const count=await stageApprovedRecords(store,process.cwd());
    console.log('Approved Bridge articles imported:',count);
  }catch{utils.build.failBuild('The approved Bridge article archive could not be verified. The previous deploy remains live.');}
};
