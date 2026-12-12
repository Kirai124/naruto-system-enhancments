import {MODULE_ID} from '../settings/register.mjs';
import {sourceOf} from '../casting/feature-rules.mjs';
import {
 weaponEnabled,weaponLevel,weaponFeature,WEAPON_FEATURES as F,SAMURAI as S,flurryDie,focusBonus,criticalRanks,chakraStrikeDice,
 isFocusWeapon,isBukijutsu,isProficientWeapon,taijutsuDC,recoveryPeriod,restRestores,formFeatures,superiorChoices
} from '../casting/weapon-context.mjs';

/*
 * Weapon Specialist runtime. Persistent state lives in actor flags; temporary benefits are own Active Effects
 * flagged with weaponEffect {kind,lifetime,created,armed}. Native rolls stay native: hooks only add parts/thresholds.
 */
const EFFECT='weaponEffect';
export const STATE_FLAG='weaponState';
const queues=new Map();
export function queueActor(actor,task){const key=actor?.uuid??actor?.id;const run=(queues.get(key)??Promise.resolve()).catch(()=>{}).then(task);queues.set(key,run);return run.finally(()=>{if(queues.get(key)===run)queues.delete(key);});}
export const turnKey=game=>{const c=game.combat;return c?.started?`${c.id}:${c.round}:${c.turn}`:'';};
const esc=v=>foundry.utils.escapeHTML(String(v??''));
export const defaultState=()=>({flurryTurn:'',flurryExtra:0,chain:{active:false,mode:'',value:0,chain2:false},iatsu:false,crashingTurn:'',defensiveUses:0,superior:[],nat20Bonus:false});
export const readState=actor=>foundry.utils.mergeObject(defaultState(),actor?.getFlag?.(MODULE_ID,STATE_FLAG)??{},{inplace:false});
export async function writeState(actor,patch){const next=foundry.utils.mergeObject(readState(actor),patch,{inplace:false});await actor.setFlag(MODULE_ID,STATE_FLAG,next);return next;}
const chat=(actor,html)=>ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:`<div class="n5ese-weapon-chat"><strong>${esc(actor.name)} · Weapon Specialist</strong><p>${html}</p></div>`});
async function rollDice(actor,formula,flavor,type){
 const roll=type?new CONFIG.Dice.DamageRoll(formula,actor.getRollData(),{type}):new globalThis.Roll(formula,actor.getRollData());
 await roll.evaluate();await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor,...(type?{flags:{dnd5e:{roll:{type:'damage'}}}}:{})});return roll;
}
const die=actor=>flurryDie(weaponLevel(actor));
const weaponDamageType=actor=>{const w=[...actor.items].find(i=>i.type==='weapon'&&i.system.equipped&&isFocusWeapon(actor,i))??[...actor.items].find(i=>i.type==='weapon'&&isFocusWeapon(actor,i));return w?.system?.damage?.base?.types?.first?.()??[...(w?.system?.damage?.base?.types??[])][0]??w?.system?.damage?.parts?.[0]?.[1]??'slashing';};

/* ---------- own temporary effects ---------- */
export async function addEffect(game,actor,{name,kind,lifetime='turnEnd',changes=[],dr=0,description=''}){
 const old=actor.effects.filter(e=>e.getFlag(MODULE_ID,EFFECT)?.kind===kind).map(e=>e.id);if(old.length)await actor.deleteEmbeddedDocuments('ActiveEffect',old);
 const [effect]=await actor.createEmbeddedDocuments('ActiveEffect',[{name,img:'icons/skills/melee/weapons-crossed-swords-yellow.webp',changes,description,flags:{[MODULE_ID]:{[EFFECT]:{kind,lifetime,created:turnKey(game),armed:false,dr}}}}]);return effect;
}
export const ownEffects=actor=>[...(actor?.effects??[])].filter(e=>e.getFlag(MODULE_ID,EFFECT));
export function activeDR(actor){return ownEffects(actor).filter(e=>!e.disabled).reduce((n,e)=>n+Number(e.getFlag(MODULE_ID,EFFECT).dr||0),0);}
/** Lifetime rules: turnEnd = next turn change; ownStart = start of own next turn; ownNextEnd = end of own next turn; minute = 10 rounds. */
export function expiredLifetime(meta,{key,ownTurn}){
 if(!key||meta.created===key)return {expired:false};
 if(meta.lifetime==='turnEnd')return {expired:true};
 if(meta.lifetime==='ownStart')return {expired:ownTurn};
 if(meta.lifetime==='ownNextEnd')return meta.armed&&!ownTurn?{expired:true}:{expired:false,arm:ownTurn};
 if(meta.lifetime==='minute'){const [cid,r]=String(meta.created).split(':'),[kid,kr]=key.split(':');return {expired:cid===kid&&Number(kr)-Number(r)>=10};}
 return {expired:false};
}
async function sweepEffects(game,actor){
 const key=turnKey(game),ownTurn=game.combat?.combatant?.actor?.uuid===actor.uuid,remove=[],arm=[];
 for(const effect of ownEffects(actor)){const meta=effect.getFlag(MODULE_ID,EFFECT),result=expiredLifetime(meta,{key,ownTurn});if(result.expired)remove.push(effect.id);else if(result.arm&&!meta.armed)arm.push(effect);}
 for(const effect of arm)await effect.setFlag(MODULE_ID,EFFECT,{...effect.getFlag(MODULE_ID,EFFECT),armed:true});
 if(remove.length)await actor.deleteEmbeddedDocuments('ActiveEffect',remove);
}

/* ---------- Flurry Techniques ---------- */
export function flurryAvailable(game,actor){const s=readState(actor),key=turnKey(game);return !key||s.flurryTurn!==key||s.flurryExtra>0;}
async function spendFlurry(game,actor,bypass){
 if(!weaponFeature(actor,F.flurry))throw Error('Weapon Flurry fehlt.');
 const s=readState(actor),key=turnKey(game);if(bypass||!key)return;
 if(s.flurryTurn===key){if(s.flurryExtra>0)return writeState(actor,{flurryExtra:s.flurryExtra-1});throw Error('In diesem Zug wurde bereits eine Flurry Technique eingesetzt.');}
 await writeState(actor,{flurryTurn:key,flurryExtra:0});
}
export async function enhancedDeflection(game,actor,{mode='dr',bypass=false}={}){
 if(!weaponFeature(actor,F.deflection))throw Error('Enhanced Deflection fehlt.');await spendFlurry(game,actor,bypass);
 const s=readState(actor),max=die(actor),long=s.superior.includes('deflectionLong');
 if(mode==='ac'){if(!s.superior.includes('deflectionAc'))throw Error('Die RK-Variante benötigt die passende Superior-Weapon-Flurry-Wahl.');
  const ac=Math.floor(max/3);await addEffect(game,actor,{name:`Enhanced Deflection: RK +${ac}`,kind:'deflection',lifetime:long?'ownStart':'turnEnd',changes:[{key:'system.attributes.ac.bonus',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:String(ac)}]});
  return chat(actor,`Enhanced Deflection (Reaktion): RK +${ac}${long?' bis zum Beginn deines nächsten Zuges':' bis zum Ende des Zuges'}.${weaponFeature(actor,S.riposte)?' <strong>Riposte:</strong> zwei Waffenangriffe gegen den Auslöser als Teil der Reaktion.':''}`);}
 await addEffect(game,actor,{name:`Enhanced Deflection: DR ${max}`,kind:'deflection',lifetime:long?'ownStart':'turnEnd',dr:max});
 return chat(actor,`Enhanced Deflection (Reaktion auf Schaden): DR ${max} gegen die auslösende Kreatur${long?' bis zum Beginn deines nächsten Zuges':' bis zum Ende des Zuges'}. Die DR wird automatisch von eingehendem Schaden abgezogen.${weaponFeature(actor,S.riposte)?' <strong>Riposte:</strong> zwei Waffenangriffe gegen den Auslöser als Teil der Reaktion.':''}`);
}
export async function perceptiveAugmentation(game,actor,{bypass=false}={}){
 if(!weaponFeature(actor,F.perceptive))throw Error('Perceptive Augmentation fehlt.');await spendFlurry(game,actor,bypass);
 const s=readState(actor),roll=await rollDice(actor,`1d${die(actor)}`,'Perceptive Augmentation · Flurry Die'),speed=5*roll.total;
 await addEffect(game,actor,{name:`Perceptive Augmentation: +${speed} ft`,kind:'perceptive',lifetime:s.superior.includes('perceptiveLong')?'ownNextEnd':'turnEnd',changes:[{key:'system.attributes.movement.walk',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:String(speed)}]});
 return chat(actor,`Perceptive Augmentation: Bewegungsrate +${speed} ft${s.superior.includes('perceptiveLong')?' bis zum Ende deines nächsten Zuges':' bis zum Ende des Zuges'}.${s.superior.includes('perceptiveDash')?' Zusätzlich die Wirkung der Dash-Aktion.':''}`);
}
export async function chainedReaction(game,actor,{bypass=false}={}){
 if(!weaponFeature(actor,F.chained))throw Error('Chained Reaction fehlt.');await spendFlurry(game,actor,bypass);
 const n=readState(actor).superior.includes('chainedTwo')?2:1;return rollDice(actor,`${n}d${die(actor)}`,`Chained Reaction · ${n} Flurry Die – zum Ergebnis des Reaktions-Bukijutsu (Chain, Nicht-d20-Würfel) addieren`);
}
export async function chakraStrike(game,actor,{multi=false,bypass=false,type}={}){
 if(!weaponFeature(actor,F.strike))throw Error('Chakra Strike fehlt.');await spendFlurry(game,actor,bypass);
 const level=weaponLevel(actor),n=chakraStrikeDice(level,multi),dmgType=type||weaponDamageType(actor);
 const roll=await rollDice(actor,`${n}d${die(actor)}`,`Chakra Strike · ${multi?'mehrere Angriffe/Ziele (je Treffer, höchstens 3×)':'≤ 2 Angriffe oder genau ein Rettungswurf-Ziel (erster Schaden)'}`,dmgType);
 if(weaponFeature(actor,S.frenetic))await chat(actor,`<strong>Frenetic Draw:</strong> Ziel macht einen Stärke-Rettungswurf gegen SG ${taijutsuDC(actor)}. Bei Misserfolg Nachteil auf Angriffe und Fertigkeitswürfe gegen dich bis zum Ende seines nächsten Zuges.`);
 return roll;
}

/* ---------- Chaining Adept ---------- */
export async function startChain(actor,mode){if(!weaponFeature(actor,F.adept))throw Error('Chaining Adept fehlt.');await writeState(actor,{chain:{active:true,mode,value:1,chain2:false}});return chat(actor,`Chain Start: ${mode==='offensive'?'Offensive Chain – jedes Bukijutsu +1 Flurry Die Schaden, bis zu Chain-Wert-mal pro Cast':'Defensive Chain – jedes Chain-Bukijutsu: 1 Flurry Die als temporäre HP'}.`);}
export async function setChain(actor,value){const s=readState(actor);if(!s.chain.active)throw Error('Keine aktive Chain.');return writeState(actor,{chain:{...s.chain,value:Math.max(1,Math.min(10,Number(value)||1))}});}
export async function endChain(actor){await writeState(actor,{chain:{active:false,mode:'',value:0,chain2:false}});return chat(actor,'Chain beendet.');}
async function gainTemp(actor,amount,label){const temp=Number(actor.system.attributes.hp.temp??0);if(amount>temp)await actor.update({'system.attributes.hp.temp':amount});return chat(actor,`${label}: ${amount} temporäre HP${amount>temp?'':' (vorhandene temporäre HP sind höher, keine Änderung)'}.`);}
export async function chainRoll(actor,kind,count=1){
 const s=readState(actor),d=die(actor);if(!s.chain.active)throw Error('Keine aktive Chain.');
 if(kind==='offensive'){const n=Math.max(1,Math.min(s.chain.value,Number(count)||1));return rollDice(actor,`${n}d${d}`,`Offensive Chain · ${n} Flurry Die (Chain ${s.chain.value})`,weaponDamageType(actor));}
 if(kind==='defensive'||kind==='chain3'){const roll=await rollDice(actor,`1d${d}`,kind==='chain3'?'Chain 3 · temporäre HP':'Defensive Chain · temporäre HP');return gainTemp(actor,roll.total,kind==='chain3'?'Chain 3':'Defensive Chain');}
 if(kind==='chain2'){if(s.chain.chain2)throw Error('Chain 2 wurde in dieser Chain schon genutzt.');const roll=await rollDice(actor,`1d${d}`,'Chain 2 · Flurry Die');await writeState(actor,{chain:{...s.chain,chain2:true}});return chat(actor,`Chain 2: entweder Angriffswurf +${roll.total} oder Rettungswurf-SG +${Math.floor(roll.total/2)}.`);}
}

/* ---------- Samurai Form ---------- */
async function useItem(item){const u=item.system.uses;if(!u?.max)return;if((u.value??0)<=0)throw Error(`${item.name}: keine Nutzungen übrig.`);await item.update({'system.uses.spent':(u.spent??0)+1});}
async function payChakra(actor,amount){const c=Number(actor.system.attributes.chakra?.value??0);if(c<amount)throw Error(`Nicht genug Chakra (${amount} benötigt).`);await actor.update({'system.attributes.chakra.value':c-amount});}
export async function circleOfProtection(game,actor){
 const item=weaponFeature(actor,S.circle);if(!item)throw Error('Circle of Protection fehlt.');await useItem(item);
 const roll=await rollDice(actor,`1d${die(actor)}`,'Circle of Protection · Flurry Die'),ac=Math.floor(roll.total/2);
 await addEffect(game,actor,{name:`Circle of Protection: RK +${ac}`,kind:'circle-ac',lifetime:'turnEnd',changes:[{key:'system.attributes.ac.bonus',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:String(ac)}]});
 await addEffect(game,actor,{name:`Circle of Protection: DR ${roll.total}`,kind:'circle-dr',lifetime:'ownStart',dr:roll.total});
 return chat(actor,`Circle of Protection (Reaktion): du und Verbündete im Umkreis von 10 ft erhalten RK +${ac} gegen den auslösenden Angriff; trifft er trotzdem, DR ${roll.total} gegen den Auslöser bis zum Beginn deines nächsten Zuges. Für dich selbst automatisch angelegt.`);
}
export async function aggressiveDraw(game,actor){if(!weaponFeature(actor,S.aggressive))throw Error('Aggressive Draw fehlt.');
 await addEffect(game,actor,{name:'Aggressive Draw',kind:'aggressive',lifetime:'turnEnd',changes:[{key:'system.attributes.movement.walk',mode:CONST.ACTIVE_EFFECT_MODES.MULTIPLY,value:'2'}]});
 return chat(actor,'Aggressive Draw (Reaktion im eigenen Zug): Bewegung und Sprungweite verdoppelt, zusätzliche Bonusaktion nur für Dash. Nach Dash/Sprung Vorteil auf den ersten Taijutsu- oder Waffenangriff gegen jede Kreatur in Reichweite am Landepunkt.');}
export async function bladeDraw(game,actor){if(!weaponFeature(actor,S.blade))throw Error('Blade Draw fehlt.');await payChakra(actor,5);
 const level=weaponLevel(actor);await gainTemp(actor,level,'Blade Draw');await writeState(actor,{flurryExtra:readState(actor).flurryExtra+2,flurryTurn:turnKey(game)||readState(actor).flurryTurn});
 return chat(actor,'Blade Draw: Waffenangriff gegen den Auslöser; bei Treffer Nachteil gegen dich für den Rest seines Zuges. Zwei zusätzliche Flurry Techniques sind freigeschaltet.');}
export async function crashingWave(game,actor){if(!weaponFeature(actor,S.crashing))throw Error('Crashing Wave fehlt.');const s=readState(actor),key=turnKey(game);if(key&&s.crashingTurn===key)throw Error('Crashing Wave wurde in diesem Zug schon genutzt.');
 await payChakra(actor,5);await writeState(actor,{crashingTurn:key});
 await addEffect(game,actor,{name:'Crashing Wave',kind:'crashing',lifetime:'turnEnd',changes:[{key:'flags.n5eb.halflingLucky',mode:CONST.ACTIVE_EFFECT_MODES.OVERRIDE,value:'crashing'}]});
 return chat(actor,'Crashing Wave: bis zum Ende des Zuges werden 1er und 2er bei Angriffs-, Fertigkeits- und Rettungswürfen automatisch neu gewürfelt. Bei einer natürlichen 20 verursacht der nächste schadende Angriff +3 Flurry Dice (Knopf im Fenster).');}
export async function defensiveDraw(game,actor){if(!weaponFeature(actor,S.defensive))throw Error('Defensive Draw fehlt.');const s=readState(actor);if(s.defensiveUses>=2)throw Error('Defensive Draw benötigt erst eine kurze Rast.');
 await writeState(actor,{defensiveUses:s.defensiveUses+1});await addEffect(game,actor,{name:'Defensive Draw (2 Reaktionen)',kind:'defensive',lifetime:'ownStart'});
 return chat(actor,`Defensive Draw (Bonusaktion, ${s.defensiveUses+1}/2 bis zur kurzen Rast): bis zum Beginn deines nächsten Zuges insgesamt zwei Reaktionen Defensive Offense (Waffenangriff gegen Nahkampfangreifer) oder Defensive Break (Waffenangriff; übertrifft er den Fernangriff, wird dieser negiert).`);}
export async function fightingSpirit(game,actor){if(!weaponFeature(actor,S.spirit))throw Error('Fighting Spirit fehlt.');
 const cls=[...actor.items].find(i=>i.type==='class'&&(i.system.hd?.value??0)>0);if(!cls)throw Error('Kein Trefferwürfel verfügbar.');await cls.update({'system.hd.spent':cls.system.hd.spent+1});
 const level=weaponLevel(actor),n=level>=20?3:level>=10?2:1;await gainTemp(actor,10*n,'Fighting Spirit');
 return chat(actor,`Fighting Spirit (Bonusaktion, 1 Trefferwürfel): Vorteil auf ${n} Waffenangriff${n>1?'e':''} bis zum Ende des Zuges.`);}
export async function iatsuDraw(game,actor){if(!weaponFeature(actor,S.iatsu))throw Error('Iatsu Draw fehlt.');await writeState(actor,{iatsu:true});
 return chat(actor,`Iatsu Draw (Bonusaktion + Reaktion): der nächste Nahkampf-Waffen- oder Taijutsu-Angriff eines Bukijutsu in diesem Zug erhält +${weaponLevel(actor)} auf Angriff und Schaden (automatisch).`);}
export async function crashingBonus(game,actor){return rollDice(actor,`3d${die(actor)}`,'Crashing Wave · natürliche 20: +3 Flurry Dice',weaponDamageType(actor));}
export async function masterOfFocus(game,actor,type='slashing'){if(!weaponFeature(actor,S.master))throw Error('Master of Focus fehlt.');
 const cls=[...actor.items].find(i=>i.type==='class'&&(i.system.cd?.value??0)>=3);if(!cls)throw Error('Nicht genug Chakra Dice (3).');await cls.update({'system.cd.spent':(cls.system.cd.spent??0)+3});
 await addEffect(game,actor,{name:`Master of Focus (${type})`,kind:'master',lifetime:'minute',changes:[{key:'system.traits.dr.value',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:type}]});
 return chat(actor,`Master of Focus (Aktion, 3 Chakra Dice, 1 Minute): Resistenz gegen ${type}; Verbündete im Umkreis von 30 ft erhalten beim Angriff einen Zusatzangriff; deine Angriffe können keinen Nachteil haben; Nahkampftreffer gegen dich: Angreifer erleidet halben Schaden als Force; Enhanced Strikes gilt für Bukijutsu.`);}
/** Generic form feature use: spend one use and post its text. */
export async function useFormFeature(actor,item){await useItem(item);return ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:`<div class="n5ese-weapon-chat"><strong>${esc(item.name)}</strong>${item.system.uses?.max?` <small>(${Math.max(0,(item.system.uses.value??1))}/${item.system.uses.max} übrig)</small>`:''}${item.system.description?.value??''}</div>`});}

/** Master of Focus (20): Strength and Constitution +2, maximum +2 – kept as one own passive effect. */
export async function syncPassives(game,actor){
 if(!actor?.isOwner||!weaponLevel(actor))return;const want=weaponEnabled(game)&&!!weaponFeature(actor,S.master),have=ownEffects(actor).filter(e=>e.getFlag(MODULE_ID,EFFECT).kind==='master-passive');
 if(want&&!have.length){const ADD=CONST.ACTIVE_EFFECT_MODES.ADD;await actor.createEmbeddedDocuments('ActiveEffect',[{name:'Master of Focus: STR/CON +2',img:'icons/skills/melee/weapons-crossed-swords-yellow.webp',changes:['str','con'].flatMap(k=>[{key:`system.abilities.${k}.max`,mode:ADD,value:'2'},{key:`system.abilities.${k}.value`,mode:ADD,value:'2'}]),flags:{[MODULE_ID]:{[EFFECT]:{kind:'master-passive',lifetime:'permanent',created:'',armed:false,dr:0}}}}]);}
 if(!want&&have.length)await actor.deleteEmbeddedDocuments('ActiveEffect',have.map(e=>e.id));
}

/* ---------- installation: passive automation ---------- */
const itemOf=config=>config?.subject?.item??config?.subject?.parent?.item??null;
export function installWeaponSpecialist(game,CharacterModel){
 // Weapon Focus, Critical Focus, Iatsu Draw on attacks.
 Hooks.on('dnd5e.preRollAttackV2',config=>{
  if(!weaponEnabled(game))return;const item=itemOf(config),actor=item?.actor;if(!actor||!weaponLevel(actor))return;const level=weaponLevel(actor),roll=config.rolls?.[0];if(!roll)return;roll.parts??=[];
  if(weaponFeature(actor,F.focus)&&isFocusWeapon(actor,item))roll.parts.push(String(focusBonus(level)));
  const ranks=weaponFeature(actor,F.critical)?criticalRanks(level):0;
  if(ranks&&(isProficientWeapon(item)||isBukijutsu(item))){roll.options??={};roll.options.criticalSuccess=Math.max(2,Number(roll.options.criticalSuccess??config.subject?.criticalThreshold??20)-ranks);}
  if(readState(actor).iatsu&&isBukijutsu(item))roll.parts.push(String(level));
 });
 Hooks.on('dnd5e.preRollDamageV2',config=>{
  if(!weaponEnabled(game))return;const item=itemOf(config),actor=item?.actor;if(!actor||!weaponLevel(actor))return;const level=weaponLevel(actor),roll=config.rolls?.[0];if(!roll)return;roll.parts??=[];
  const focus=isFocusWeapon(actor,item);
  if(weaponFeature(actor,F.focus)&&focus)roll.parts.push(String(focusBonus(level)));
  const masterActive=ownEffects(actor).some(e=>e.getFlag(MODULE_ID,EFFECT).kind==='master');
  if(weaponFeature(actor,S.enhanced)&&(focus||(masterActive&&isBukijutsu(item))))roll.parts.push(`1d${flurryDie(level)}`);
  if(readState(actor).iatsu&&isBukijutsu(item)){roll.parts.push(String(level));queueActor(actor,()=>writeState(actor,{iatsu:false}));}
 });
 // Damage reduction from own effects (Enhanced Deflection, Circle of Protection).
 Hooks.on('dnd5e.calculateDamage',(actor,damages,options)=>{
  if(!weaponEnabled(game)||!weaponLevel(actor)||options?.ignore===true)return;let dr=activeDR(actor);if(dr<=0)return;
  for(const damage of damages){if(dr<=0)break;if(!(damage.value>0)||['healing','temphp'].includes(damage.type))continue;const cut=Math.min(dr,damage.value);damage.value-=cut;dr-=cut;damage.active??={};damage.active.n5eseWeaponDR=(damage.active.n5eseWeaponDR??0)+cut;}
 });
 // Battle Readiness: advantage on initiative.
 const fields=game.n5eb?.dataModels?.actor?.AttributesFields,initiative=fields?.prepareInitiative;
 if(initiative)fields.prepareInitiative=function(...args){const result=initiative.apply(this,args),actor=this.parent;if(weaponEnabled(game)&&weaponFeature(actor,F.readiness)){const init=this.attributes.init;init.roll??={};init.roll.mode=Math.min(1,Number(init.roll.mode??0)+1);}return result;};
 // Crashing Wave: reroll 1s and 2s on d20 tests.
 const D20=CONFIG.Dice.D20Roll?.prototype,configure=D20?.configureModifiers;
 if(configure)D20.configureModifiers=function(...args){const result=configure.apply(this,args);if(this.options?.halflingLucky==='crashing'&&this.d20&&!this.d20.modifiers.includes('r<3'))this.d20.modifiers.push('r<3');return result;};
 // Rests: form feature recovery and Defensive Draw.
 Hooks.on('dnd5e.restCompleted',async(actor,result,config)=>{
  if(!weaponEnabled(game)||!actor?.isOwner||!weaponLevel(actor))return;const type=config?.type??result?.type;if(!['short','long','full'].includes(type))return;
  if(result?.userId&&result.userId!==game.user.id)return;
  for(const item of formFeatures(actor)){const period=recoveryPeriod(item);if(period&&restRestores(type,period)&&(item.system.uses?.spent??0)>0)await item.update({'system.uses.spent':0});}
  await writeState(actor,{defensiveUses:0,chain:{active:false,mode:'',value:0,chain2:false},iatsu:false});
 });
 // Effect lifetimes.
 Hooks.on('updateCombat',(combat,changes)=>{
  if(!('turn' in changes||'round' in changes)||!weaponEnabled(game))return;const gm=game.users.activeGM;
  for(const combatant of combat.combatants){const actor=combatant.actor;if(!actor||!weaponLevel(actor))continue;const owner=gm?game.user===gm:actor.isOwner;if(owner&&ownEffects(actor).length)queueActor(actor,()=>sweepEffects(game,actor));}
 });
 Hooks.on('deleteCombat',combat=>{if(!game.user.isGM)return;for(const combatant of combat.combatants){const actor=combatant.actor;const ids=ownEffects(actor).filter(e=>e.getFlag(MODULE_ID,EFFECT).lifetime!=='minute').map(e=>e.id);if(ids.length)actor.deleteEmbeddedDocuments('ActiveEffect',ids);}});
 for(const hook of ['createItem','deleteItem'])Hooks.on(hook,(item,_o,userId)=>{if(userId===game.user.id&&item.parent?.documentName==='Actor')queueActor(item.parent,()=>syncPassives(game,item.parent));});
 for(const actor of game.actors??[])if(actor.isOwner&&weaponLevel(actor))queueActor(actor,()=>syncPassives(game,actor));
 void CharacterModel;void superiorChoices;void sourceOf;
}
