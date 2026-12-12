import {MODULE_ID} from '../settings/register.mjs';
import {registerClassPanel} from './class-window.mjs';
import {
 weaponLevel,weaponFeature,weaponStance,weaponForm,formFeatures,recoveryPeriod,WEAPON_FEATURES as F,SAMURAI as S,SUPERIOR_OPTIONS,
 flurryDie,focusBonus,focusSlots,criticalRanks,chakraStrikeDice,superiorChoices,stylesKnown,weaponKey,isFocusWeapon,taijutsuDC
} from '../casting/weapon-context.mjs';
import {
 readState,writeState,queueActor,turnKey,flurryAvailable,enhancedDeflection,perceptiveAugmentation,chainedReaction,chakraStrike,
 startChain,setChain,endChain,chainRoll,circleOfProtection,aggressiveDraw,bladeDraw,crashingWave,crashingBonus,defensiveDraw,fightingSpirit,
 iatsuDraw,masterOfFocus,useFormFeature,ownEffects,activeDR
} from '../foundry/weapon-specialist.mjs';

const esc=v=>foundry.utils.escapeHTML(String(v??''));
const PERIOD={sr:'kurze Rast',lr:'lange Rast',full:'volle Rast'};
function panel(actor,html,handlers){
 const root=document.createElement('section');root.className='n5ese-weapon-panel';root.innerHTML=html;
 root.addEventListener('click',async event=>{const button=event.target.closest('button[data-action]');if(!button)return;const fn=handlers[button.dataset.action];if(!fn)return;
  if(!actor.isOwner)return ui.notifications.warn('Nur Besitzer können Klassenaktionen ausführen.');
  button.disabled=true;try{await queueActor(actor,()=>fn(button,root));}catch(error){ui.notifications.warn(error.message);console.warn(`[${MODULE_ID}] Weapon Specialist`,error);}finally{button.disabled=false;}});
 root.addEventListener('change',async event=>{const fn=handlers['change:'+event.target.dataset.input];if(!fn||!actor.isOwner)return;try{await queueActor(actor,()=>fn(event.target,root));}catch(error){ui.notifications.warn(error.message);}});
 return root;
}
const btn=(action,label,icon,extra='')=>`<button type="button" data-action="${action}" ${extra}><i class="fa-solid ${icon}"></i> ${label}</button>`;

export function installWeaponSpecialistUI(game){
 registerClassPanel(game,'weapon','overview','Übersicht',actor=>{
  const level=weaponLevel(actor),d=flurryDie(level),stance=weaponStance(actor),form=weaponForm(actor),dr=activeDR(actor);
  return panel(actor,`<div class="n5ese-weapon-grid">
   <div><span>Flurry Die</span><strong>d${d}</strong></div><div><span>Weapon Focus</span><strong>+${focusBonus(level)}</strong></div>
   <div><span>Critical Focus</span><strong>${criticalRanks(level)?'+'+criticalRanks(level)+' Rang':'—'}</strong></div><div><span>Angriffe</span><strong>${level>=11?3:level>=5?2:1}</strong></div>
   <div><span>Taijutsu-SG</span><strong>${taijutsuDC(actor)}</strong></div><div><span>Aktive DR</span><strong>${dr||'—'}</strong></div></div>
   <p class="n5ese-weapon-note">${stance?`Stance: <strong>${esc(stance.name)}</strong> · `:''}${form?`Form: <strong>${esc(form.name)}</strong> · Styles: ${stylesKnown(level)}`:'Noch keine Weapon Form'}${level>=10&&weaponFeature(actor,F.readiness)?' · Battle Readiness: Vorteil auf Initiative (automatisch)':''}</p>
   ${stance?btn('stance','Stance-Text in den Chat','fa-message'):''}`,{
   stance:async()=>stance.item.displayCard?.()??ChatMessage.create({content:stance.item.system.description.value})
  });
 });
 registerClassPanel(game,'weapon','focus','Weapon Focus',actor=>{
  if(!weaponFeature(actor,F.focus))return null;
  const level=weaponLevel(actor),slots=focusSlots(level),keys=actor.getFlag(MODULE_ID,'weaponFocus')??[],weapons=[...actor.items].filter(i=>i.type==='weapon'),seen=new Set();
  const rows=weapons.filter(w=>{const k=weaponKey(w);if(seen.has(k))return false;seen.add(k);return true;}).map(w=>{const k=weaponKey(w),on=keys.includes(k),locked=on&&!game.user.isGM;
   return `<label class="n5ese-weapon-row"><input type="checkbox" data-input="focus" data-key="${esc(k)}" ${on?'checked':''} ${locked||(!on&&keys.length>=slots)?'disabled':''}> <strong>${esc(w.name)}</strong> <small>${esc(k)}</small></label>`;}).join('');
  return panel(actor,`<p>Waffentypen: ${keys.length}/${slots}. Waffen dieses Typs erhalten <strong>+${focusBonus(level)}</strong> auf Angriff und Schaden (automatisch beim Würfeln). Die Wahl ist danach gesperrt (der GM kann korrigieren).</p>${rows||'<p>Keine Waffen im Inventar.</p>'}
   <p class="n5ese-weapon-note">Zusatz-Trait und Bukijutsu mit dieser Waffe bitte weiterhin am Item bzw. im Castdialog berücksichtigen.</p>`,{
   'change:focus':async input=>{const current=new Set(actor.getFlag(MODULE_ID,'weaponFocus')??[]);if(input.checked){if(current.size>=slots)throw Error(`Nur ${slots} Weapon Focus auf dieser Stufe.`);current.add(input.dataset.key);}else{if(!game.user.isGM)throw Error('Nur der GM kann eine Weapon-Focus-Wahl ändern.');current.delete(input.dataset.key);}await actor.setFlag(MODULE_ID,'weaponFocus',[...current]);}
  });
 });
 registerClassPanel(game,'weapon','flurry','Flurry Techniques',actor=>{
  if(!weaponFeature(actor,F.flurry))return null;
  const level=weaponLevel(actor),s=readState(actor),free=flurryAvailable(game,actor),key=turnKey(game),sup=s.superior;
  return panel(actor,`<p>${key?(free?'In diesem Zug verfügbar.':'In diesem Zug bereits benutzt.'):'Außerhalb des Kampfes: keine Zuggrenze.'}${s.flurryExtra?` Zusätzliche Techniken: ${s.flurryExtra}.`:''} Flurry Die d${flurryDie(level)}.</p>
   <label class="n5ese-weapon-row"><input type="checkbox" data-input="bypass"> Zusätzliche Technik (ein Feature erlaubt sie; Zuggrenze ignorieren)</label>
   <div class="n5ese-weapon-actions">
    ${weaponFeature(actor,F.deflection)?btn('deflection',`Enhanced Deflection (DR ${flurryDie(level)})`,'fa-shield'):''}
    ${weaponFeature(actor,F.deflection)&&sup.includes('deflectionAc')?btn('deflection-ac',`Deflection: RK +${Math.floor(flurryDie(level)/3)}`,'fa-shield-halved'):''}
    ${weaponFeature(actor,F.perceptive)?btn('perceptive','Perceptive Augmentation','fa-person-running'):''}
    ${weaponFeature(actor,F.chained)?btn('chained',`Chained Reaction (${sup.includes('chainedTwo')?2:1} Die)`,'fa-link'):''}
    ${weaponFeature(actor,F.strike)?btn('strike-single',`Chakra Strike +${chakraStrikeDice(level,false)}d${flurryDie(level)}`,'fa-burst')+btn('strike-multi',`Chakra Strike (mehrere) +${chakraStrikeDice(level,true)}d${flurryDie(level)}`,'fa-burst'):''}
   </div>`,{
   deflection:(b,root)=>enhancedDeflection(game,actor,{bypass:root.querySelector('[data-input=bypass]').checked}),
   'deflection-ac':(b,root)=>enhancedDeflection(game,actor,{mode:'ac',bypass:root.querySelector('[data-input=bypass]').checked}),
   perceptive:(b,root)=>perceptiveAugmentation(game,actor,{bypass:root.querySelector('[data-input=bypass]').checked}),
   chained:(b,root)=>chainedReaction(game,actor,{bypass:root.querySelector('[data-input=bypass]').checked}),
   'strike-single':(b,root)=>chakraStrike(game,actor,{bypass:root.querySelector('[data-input=bypass]').checked}),
   'strike-multi':(b,root)=>chakraStrike(game,actor,{multi:true,bypass:root.querySelector('[data-input=bypass]').checked})
  });
 });
 registerClassPanel(game,'weapon','chain','Chaining Adept',actor=>{
  if(!weaponFeature(actor,F.adept))return null;const s=readState(actor),c=s.chain;
  return panel(actor,c.active?`<p><strong>${c.mode==='offensive'?'Offensive':'Defensive'} Chain</strong> · Chain-Wert <input type="number" min="1" max="10" data-input="chain" value="${c.value}" style="width:56px"></p>
   <div class="n5ese-weapon-actions">${c.mode==='offensive'?btn('offensive',`Offensive: +Flurry Dice (bis ${c.value})`,'fa-dice'):btn('defensive','Defensive: Flurry Die als temp. HP','fa-heart')}
    ${c.value>=2?btn('chain2','Chain 2: Flurry Die',c.chain2?'fa-check':'fa-dice-d6',c.chain2?'disabled':''):''}${c.value>=3?btn('chain3','Chain 3: temp. HP','fa-heart-pulse'):''}${btn('end','Chain beenden','fa-xmark')}</div>`
   :`<p>Beim ersten Bukijutsu, das eine Chain startet, eine Variante wählen.</p><div class="n5ese-weapon-actions">${btn('start-off','Offensive Chain','fa-bolt')}${btn('start-def','Defensive Chain','fa-shield-heart')}</div>`,{
   'start-off':()=>startChain(actor,'offensive'),'start-def':()=>startChain(actor,'defensive'),end:()=>endChain(actor),
   offensive:async()=>{const n=Number(await foundry.applications.api.DialogV2.prompt({window:{title:'Offensive Chain'},content:`<p>Wie oft in diesem Cast? (höchstens ${c.value})</p><input type="number" name="n" min="1" max="${c.value}" value="1">`,ok:{callback:(e,b)=>b.form.elements.n.value},rejectClose:false}));if(n)return chainRoll(actor,'offensive',n);},
   defensive:()=>chainRoll(actor,'defensive'),chain2:()=>chainRoll(actor,'chain2'),chain3:()=>chainRoll(actor,'chain3'),
   'change:chain':input=>setChain(actor,input.value)
  });
 });
 registerClassPanel(game,'weapon','superior','Superior Weapon Flurry',actor=>{
  const level=weaponLevel(actor),max=superiorChoices(level);if(!weaponFeature(actor,F.superiorFlurry)||!max)return null;const chosen=readState(actor).superior;
  return panel(actor,`<p>${chosen.length}/${max} Vorteile gewählt (wirken automatisch).</p>${Object.entries(SUPERIOR_OPTIONS).map(([k,label])=>`<label class="n5ese-weapon-row"><input type="checkbox" data-input="superior" data-key="${k}" ${chosen.includes(k)?'checked':''} ${(chosen.includes(k)&&!game.user.isGM)||(!chosen.includes(k)&&chosen.length>=max)?'disabled':''}> ${esc(label)}</label>`).join('')}`,{
   'change:superior':async input=>{const s=readState(actor),set=new Set(s.superior);if(input.checked){if(set.size>=max)throw Error(`Nur ${max} Wahlen.`);set.add(input.dataset.key);}else{if(!game.user.isGM)throw Error('Nur der GM kann eine Wahl ändern.');set.delete(input.dataset.key);}await writeState(actor,{superior:[...set]});}
  });
 });
 registerClassPanel(game,'weapon','samurai','Samurai Form',actor=>{
  const form=weaponForm(actor);if(form?.system?.identifier!=='samurai-form')return null;const s=readState(actor),circle=weaponFeature(actor,S.circle),level=weaponLevel(actor);
  const row=(id,action,label,icon,extra='')=>weaponFeature(actor,id)?btn(action,label,icon,extra):'';
  return panel(actor,`<p>Frenetic Draw und Riposte erscheinen automatisch bei Chakra Strike bzw. Enhanced Deflection.${weaponFeature(actor,S.enhanced)?` Enhanced Strikes: +1d${flurryDie(level)} auf Treffer mit Focus-Waffen (automatisch).`:''}</p>
   <div class="n5ese-weapon-actions">
    ${circle?btn('circle',`Circle of Protection (${circle.system.uses?.value??0}/${circle.system.uses?.max??2})`,'fa-circle-notch',(circle.system.uses?.value??0)<=0?'disabled':''):''}
    ${row(S.aggressive,'aggressive','Aggressive Draw','fa-forward')}
    ${row(S.blade,'blade','Blade Draw (5 Chakra)','fa-khanda')}
    ${row(S.crashing,'crashing','Crashing Wave (5 Chakra)','fa-water')}${row(S.crashing,'crashing-bonus','Nat 20: +3 Flurry Dice','fa-dice-d20')}
    ${row(S.defensive,'defensive',`Defensive Draw (${2-s.defensiveUses}/2)`,'fa-shield',s.defensiveUses>=2?'disabled':'')}
    ${row(S.spirit,'spirit','Fighting Spirit (1 Trefferwürfel)','fa-fire')}
    ${row(S.iatsu,'iatsu',s.iatsu?'Iatsu Draw bereit':'Iatsu Draw','fa-bolt',s.iatsu?'disabled':'')}
    ${row(S.master,'master','Master of Focus (3 Chakra Dice)','fa-crown')}
   </div>`,{
   circle:()=>circleOfProtection(game,actor),aggressive:()=>aggressiveDraw(game,actor),blade:()=>bladeDraw(game,actor),crashing:()=>crashingWave(game,actor),
   'crashing-bonus':()=>crashingBonus(game,actor),defensive:()=>defensiveDraw(game,actor),spirit:()=>fightingSpirit(game,actor),iatsu:()=>iatsuDraw(game,actor),
   master:async()=>{const type=await foundry.applications.api.DialogV2.wait({window:{title:'Master of Focus'},content:'<p>Resistenz gegen:</p>',buttons:['slashing','bludgeoning','piercing'].map(t=>({action:t,label:t}))});if(type)return masterOfFocus(game,actor,type);}
  });
 });
 registerClassPanel(game,'weapon','form','Formfähigkeiten',actor=>{
  const form=weaponForm(actor);if(!form)return null;const items=formFeatures(actor).filter(i=>i.system.uses?.max);if(!items.length)return null;
  return panel(actor,`<p>Begrenzte Fähigkeiten von <strong>${esc(form.name)}</strong>. Nutzen zieht eine Nutzung ab und postet den Regeltext; Rasten stellen sie laut Regeltext automatisch wieder her.</p>
   ${items.map(i=>{const u=i.system.uses,p=recoveryPeriod(i);return `<div class="n5ese-weapon-row"><strong>${esc(i.name)}</strong> <small>${u.value}/${u.max}${p?' · '+PERIOD[p]:' · Erholung manuell'}</small> ${btn('use',`Nutzen`,'fa-play',`data-item="${i.id}" ${(u.value??0)<=0?'disabled':''}`)}</div>`;}).join('')}`,{
   use:button=>useFormFeature(actor,actor.items.get(button.dataset.item))
  });
 });
 registerClassPanel(game,'weapon','effects','Aktive Wirkungen',actor=>{
  const effects=ownEffects(actor).filter(e=>e.getFlag(MODULE_ID,'weaponEffect').lifetime!=='permanent');if(!effects.length)return null;
  const LIFE={turnEnd:'bis Zugende',ownStart:'bis zu deinem nächsten Zugbeginn',ownNextEnd:'bis Ende deines nächsten Zuges',minute:'1 Minute'};
  return panel(actor,effects.map(e=>`<div class="n5ese-weapon-row"><strong>${esc(e.name)}</strong> <small>${LIFE[e.getFlag(MODULE_ID,'weaponEffect').lifetime]??''}</small> ${btn('end','Beenden','fa-xmark',`data-effect="${e.id}"`)}</div>`).join(''),{
   end:button=>actor.deleteEmbeddedDocuments('ActiveEffect',[button.dataset.effect])
  });
 });
 void isFocusWeapon;
}
