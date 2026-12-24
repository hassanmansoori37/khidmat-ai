import test from 'node:test';import assert from 'node:assert/strict';import {similarity,duplicateEvidence,predictMeals} from './main';
test('name similarity normalizes capitalization and punctuation',()=>assert.equal(similarity('Amina Demo','amina-demo'),1));
test('near names and same locality yield transparent evidence',()=>{const e=duplicateEvidence({name:'Amina Demo',phone:'DEMO-01',locality:'Lyari',householdSize:4},{name:'Ameena Demo',phone:'DEMO-01',locality:'Lyari',householdSize:4});assert.ok(e.score>=70);assert.ok(e.reasons.includes('Matching contact'));});
test('same locality alone does not flag distinct household',()=>{const e=duplicateEvidence({name:'Amina Demo',locality:'Lyari',householdSize:3},{name:'Bilal Demo',locality:'Lyari',householdSize:6});assert.ok(e.score<50);});

 test('forecast computes recent average with buffer',()=>assert.equal(predictMeals([120,130,140,150,160,170,180],[],10),165));
 test('forecast uses same weekday when at least two observations',()=>assert.equal(predictMeals([100,100],[200,200],0),130));
 test('forecast reports missing evidence',()=>assert.equal(predictMeals([],[],10),null));
