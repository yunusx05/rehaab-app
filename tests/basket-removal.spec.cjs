const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const baseline={module:{exports:{}},require};
vm.runInNewContext(execFileSync('git',['show','4258f38:personal-engine.js'],{encoding:'utf8'}),baseline);
const previous=baseline.module.exports;
require('../program-data.js');

test('catalogue sans basket et ancien focus compatible',()=>{
  expect(PT.catalog).toHaveLength(551); // +17 : protocole hanche (lot 62) ; +9 : cardio à la maison en petit espace (lot 60) ; +30 : profil vitesse et échauffement Louis Bourlier, hanche-genou (lot 49) ; +2 : circuit training (lot 42) ; +15 : isométrie et explosivité Joey Bergles (lot 43)
  // Avant : // +23 : abdos, sable, course sur place, navettes (lot 31) ; +6 : planche d’équilibre (lot 30) ; +5 : hanches chargées (lot 29) ; +27 : renfo GBG (lot 27) ; +14 : hanches et pieds (lot 26) ; +3 : variantes de corde à sauter (lot 23) ; +47 : étirements, rouleau et électrostimulation (lot 18) ; +63 : bibliothèque basket (lot 13) ; +9 : pistolet de massage (lot 12) ; +28 : gilet lesté, disques slide, Quick Rehab et Warm Up ; +19 : étirements chargés, chevilles, durabilité
  expect(PT.catalog.some(e=>e.kind==='basket')).toBe(false);
  const state=PT.initialState();state.checkIn.focus='basket';
  expect(PT.validateState(state).checkIn.focus).toBe('mixed');
  const result=PT.generate(state);
  expect(result.exercises.some(e=>e.kind==='basket')).toBe(false);
});

test('programme original identique sur 144 configurations',()=>{
  // Les consignes ont été réécrites en phrases courtes : on compare tout le reste (mouvements, doses, ordre).
  const clean=result=>{const {id,createdAt,...rest}=result;return {...rest,exercises:(rest.exercises||[]).map(({instructions,...e})=>e)};};
  for(let week=1;week<=12;week++){
    for(const letter of Object.keys(global.RehaabProgram.blocks[Math.floor((week-1)/4)])){
      for(const owned of [['bodyweight'],PT.equipment.map(e=>e.id),['bodyweight','court']]){
        const state=PT.initialState();
        state.profile.experience='regular';state.profile.impactReady=true;state.profile.safeties=true;
        state.owned=owned;state.checkIn.equipment=owned;
        expect(clean(PT.fromProgram(global.RehaabProgram,week,letter,state))).toEqual(clean(previous.fromProgram(global.RehaabProgram,week,letter,state)));
      }
    }
  }
});
