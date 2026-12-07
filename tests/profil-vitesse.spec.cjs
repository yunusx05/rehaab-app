// Lot 49 : profil vitesse (Louis Bourlier) et raideur fessier → côté du genou droit au réveil.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const JP=require('../player-profile.js');
const RW=require('../rehab-warmup.js');
const BP=require('../basket-pathway.js');
const fs=require('fs'),path=require('path'),vm=require('vm');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','exercise-media.js'),'utf8'),sandbox);
const full=['bodyweight','dumbbells','kettlebell','barbell','bench','bands','box','court','hoop','foamroller','massagegun','landmine','cable','pullup'];
function player(){
  const s=PT.initialState();s.calendar={courtNear:true};
  s.profile.onboarded=true;s.profile.experience='regular';s.profile.impactReady=true;
  s.owned=full;s.checkIn.equipment=full;
  s.player=JP.validatePlayer({position:'meneur',archetypes:['slasher'],layoff:'none'});
  s.pathway=BP.create({startStep:3});
  return s;
}
const NEW=['approach-jump-1','calf-iso-oc-long','split-iso-oc-long','split-iso-ballistic','seated-calf-iso-ballistic','sl-hop-vertical','pogo-split','tempo-bulgarian','pelvic-drop','side-plank-clam','lb-90-90','lb-lunge-open','lb-accel-decel'];

test('nouveaux exercices : fiche complète et démo vidéo',()=>{
  const M=sandbox.window.RehaabMedia;
  NEW.forEach(id=>{
    const e=PT.catalog.find(x=>x.id===id);
    expect(e,id).toBeTruthy();
    expect(e.instructions.length,id).toBeGreaterThan(0);
    expect(M[id]&&M[id].video,id).toMatch(/\.mp4$/);
    expect(fs.existsSync(path.join(__dirname,'..',M[id].video)),id).toBe(true);
  });
});

test('parcours : poussées contre barre bloquée, sauts à une jambe avec élan, force gardée',()=>{
  const s=player();delete s.pathway;
  const ids=(step,day)=>BP.sessionPlan(PT,JP,s,BP.create({startStep:step}),day).exercises.map(e=>e.id);
  const a3=ids(3,'A');
  expect(a3).toEqual(expect.arrayContaining(['db-squat','split-iso-oc-long','tempo-bulgarian','sl-hop-vertical','copenhagen-long']));
  expect(ids(4,'A')).toContain('split-iso-ballistic');
});

test('détente profil vitesse : 30 à 40 sauts au plus, rappelés dans la séance',()=>{
  const p=BP.quickPlan(PT,JP,player(),'detente-vitesse');
  expect(p.error).toBeUndefined();
  expect(p.exercises.map(e=>e.id)).toEqual(expect.arrayContaining(['sprint-20','approach-jump-1','sl-hop-vertical','pogo-split','split-iso-ballistic','calf-iso-oc-long']));
  expect(p.reasons.join(' ')).toMatch(/30 à 40 sauts/);
});

test('hanche & genou au réveil : protocole complet, jamais de rouleau sur le genou, quand consulter',()=>{
  const p=BP.quickPlan(PT,JP,player(),'reveil-hanche');
  expect(p.error).toBeUndefined();
  expect(p.exercises).toHaveLength(6);
  expect(p.exercises.every(e=>e.sets===1)).toBe(true);
  expect(p.exercises[0].id).toBe('gun-glutes');
  expect(p.reasons.join(' ')).toMatch(/jamais sur le côté du genou/);
  expect(p.reasons.join(' ')).toMatch(/kiné/);
  const proto=RW.protocols.find(x=>x.id==='hip-knee-lateral');
  expect(proto.levels).toHaveLength(3);
  expect(RW.where.knee[0][0]).toBe('hip-knee-lateral');
});
