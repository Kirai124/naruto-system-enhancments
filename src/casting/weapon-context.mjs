import {MODULE_ID} from '../settings/register.mjs';
import {sourceOf} from './feature-rules.mjs';

/* Weapon Specialist: exact system sources and pure class rules. */
export const WEAPON_CLASS='Compendium.n5eb.class.Item.jBWRb3PE7vc3fiH5';
const id=uuid=>String(uuid??'').split('.').pop();
export const WEAPON_FEATURES=Object.freeze({
 focus:'K0bKAkvwDWznmQcf',flurry:'NS0h2DYqtjBMgWtX',deflection:'TXvKZ8BSmr8rYNvR',chained:'s4BAFx8KGxn1BRoD',strike:'wCRVH8fhPIrhWz4j',
 perceptive:'9QWQL4qJJSW0U3aa',stance:'ou9KaN7DP665XeIt',form:'cnzmbpU189QQ8eBy',extra:'ifHzrkJmAZRpxmT8',adept:'LIyDvSAUa0lorkLK',
 critical:'SD33XwRMifeeJ3hG',readiness:'LRWT827gcaj9dr9N',superiorAttack:'TivLYIRmRAQncHGl',superiorFlurry:'JaJKCEhXa2cQAibm'
});
export const WEAPON_STANCES=Object.freeze({
 AMvBrWq0qL6s7Q7p:'Blade Stance','2LuKuPqGCcX1HJYL':'Dueling Mastery',D24CrxPewaZewbiA:'Great Weapon Stance',Dz92Y5n2jlseZcLI:'Polearm Stance',
 uCS3k0ArxCjpUCjQ:'Power Stance',x7kYSV5XqCUjdlGz:'Sharpshooter Stance',R29kgjsu2x5a752X:'Shield Guardian Stance',yVgftTKO0Zzqfqmp:'Silent Killing',
 nYCzkZ91WRrcwsyp:'Spider Web Stance',W1TUDekIuPnH3ytk:'Throwing Stance',vp8AW8m56exo7I2a:'Trickster Stance',Xh0fGO7pPHOTb7pI:'Two-Weapon Stance'
});
export const SAMURAI=Object.freeze({
 frenetic:'6jH7HCEOPEIqgIBf',riposte:'e3dc3ObsrL7DFjij',circle:'beIyvx2cz8vbflcc',enhanced:'TZ4QeF0WTepaBchv',master:'vbpMfaUEVxeUMnOS',
 aggressive:'Rd5H60bWgyqJpEtq',blade:'xU0krhmhadyxnQPw',crashing:'q040sDqp1XHXYEPF',defensive:'JORW7COz7yeFNNjR',spirit:'4QRNkGK0lK3x49R6',iatsu:'M4oVZ141HHsrElHh'
});
/** Limited-use form features whose system items have no recovery period. Source text decides the period. */
export const FORM_RECOVERY=Object.freeze({
 sr:['J0I2Dm1UGuCahY77','beIyvx2cz8vbflcc','INPvudvKu83ZnSNN','XrWHf5s8zCb0R9ym','e673hAsDHw2Dy7dv','4Nzk1e9T49GO7El8','3IL5TDPJCHFAe43r','0OsirhJTX3GMmuhZ','I2DYFFWkE5I0Alj0'],
 lr:['haLlI9SuWoAJaSiy','sf25tgsAb5j1bnsK','pKLB0hJW3qQASor2','CA7Zo3CFju3QbTVP','ehnd3m8aHTedIBB2','3JgFI8QUx6QOd1o7','EIhoag7twymQlQrF','yF8XkoH0qliXrREO','nYmOIG0mXNjlpLkl','2QZb3SIx7y2iMLnM','3veOywVPkXnHxz6w','KLyDzgeT1d2VhoXi','pQhEK8n9kXkQP897','OLyg47HmeJlQpfpR','k7YvMYrsK5d3COSc','NkyYKyhZgMgd2NAJ','pEjljOBoUFx04mZp','hsRCl8vRrt9BgEbt','VOiAigNiLIRoyhns'],
 full:['J5vHffQAAG67Iy7T']
});
export const SUPERIOR_OPTIONS=Object.freeze({
 deflectionLong:'Enhanced Deflection hält bis zum Beginn deines nächsten Zuges',
 deflectionAc:'Enhanced Deflection: alternativ ein Drittel des maximalen Flurry Die auf die RK',
 perceptiveLong:'Perceptive Augmentation hält bis zum Ende deines nächsten Zuges',
 perceptiveDash:'Perceptive Augmentation gewährt zusätzlich die Dash-Aktion',
 chainedTwo:'Chained Reaction fügt zwei Flurry Dice hinzu'
});

export const weaponEnabled=game=>game.settings.get(MODULE_ID,'weaponClassAutomation');
export function weaponLevel(actor){const level=[...(actor?.items??[])].find(i=>i.type==='class'&&(sourceOf(i)===WEAPON_CLASS||i.system?.identifier==='weapon-specialist'))?.system.levels;return Number.isInteger(level)&&level>=1&&level<=20?level:0;}
export const hasSource=(item,sourceId)=>item?.type==='feat'&&id(sourceOf(item))===sourceId&&item.dependentOrigin?.active!==false;
export function weaponFeature(actor,sourceId){if(actor?.type!=='character'&&actor?.type!=='npc')return null;if(!weaponLevel(actor))return null;return [...actor.items].find(i=>hasSource(i,sourceId))??null;}
export function weaponStance(actor){if(!weaponLevel(actor))return null;const item=[...actor.items].find(i=>i.type==='feat'&&WEAPON_STANCES[id(sourceOf(i))]);return item?{item,name:WEAPON_STANCES[id(sourceOf(item))]}:null;}
export function weaponForm(actor){return [...(actor?.items??[])].find(i=>i.type==='subclass'&&i.system?.classIdentifier==='weapon-specialist')??null;}
export function formFeatures(actor){const form=weaponForm(actor);if(!form)return [];const known=new Set([...Object.values(SAMURAI),...Object.values(FORM_RECOVERY).flat()]);
 return [...actor.items].filter(i=>i.type==='feat'&&(/\.(t7-)?subclass\.Item\./.test(sourceOf(i)??'')&&(i.system?.uses?.max||known.has(id(sourceOf(i))))));}
export const recoveryPeriod=item=>{const key=id(sourceOf(item));return Object.entries(FORM_RECOVERY).find(([,ids])=>ids.includes(key))?.[0]??null;};
/** Rest types that restore a period: short → sr; long → sr, lr; full → everything. */
export const restRestores=(rest,period)=>rest==='full'||(rest==='long'&&(period==='sr'||period==='lr'))||(rest==='short'&&period==='sr');

export const flurryDie=level=>level>=17?12:level>=13?10:level>=9?8:level>=5?6:level>=1?4:0;
export const focusBonus=level=>level>=15?3:level>=9?2:level>=1?1:0;
export const focusSlots=focusBonus;
export const criticalRanks=level=>level>=17?3:level>=11?2:level>=7?1:0;
export const stylesKnown=level=>level<3?0:1+[6,11,16].filter(l=>level>=l).length;
export const superiorChoices=level=>level>=18?3:level>=14?2:0;
/** Chakra Strike: single target (≤2 attacks or one save target) vs. area/multi. */
export const chakraStrikeDice=(level,multi)=>multi?(level>=11?2:1):(level>=11?5:4);
export const weaponKey=item=>item?.type==='weapon'?(item.system?.type?.baseItem||item.system?.identifier||item.name?.slugify?.()||String(item.name??'').toLowerCase()):'';
export const isFocusWeapon=(actor,item)=>{const keys=actor?.getFlag?.(MODULE_ID,'weaponFocus')??[];return item?.type==='weapon'&&Array.isArray(keys)&&keys.includes(weaponKey(item));};
export const isBukijutsu=item=>item?.type==='spell'&&(item.system?.jutsu?.type==='bukijutsu'||!!item.system?.jutsu?.keywords?.has?.('bukijutsu')||(Array.isArray(item.system?.jutsu?.keywords)&&item.system.jutsu.keywords.includes('bukijutsu')));
export const isProficientWeapon=item=>item?.type==='weapon'&&Number(item.system?.prof?.multiplier??item.system?.proficiencyMultiplier??(item.system?.proficient??1))>0;
/** Taijutsu save DC: 8 + proficiency + Taijutsu modifier (system value, Strength as fallback). */
export function taijutsuDC(actor){const a=actor?.system?.attributes??{};return Number(a.jutsu?.taijutsu?.dc)||8+Number(a.prof??0)+Number(actor?.system?.abilities?.str?.mod??0);}
