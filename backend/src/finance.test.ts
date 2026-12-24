import test from 'node:test';
import assert from 'node:assert/strict';
import {Prisma} from '@prisma/client';
import {parseMoney,summarize} from './finance';
const D=Prisma.Decimal;
const e=(kind:string,direction:string,channel:string,amount:string|null,reversalOf?:{kind:string})=>({kind,direction,channel,amount:amount===null?null:new D(amount),reversalOf});
test('money accepts exact PKR string, rejects float/NaN/exponents/more than 2 decimals and zero postings',()=>{
 assert.equal(parseMoney('123.45').toFixed(2),'123.45');assert.equal(parseMoney('0',true).toFixed(2),'0.00');
 for(const value of [1.2,'1e3','0.01e1','1.001','-1','0','NaN','Infinity','10000000000000000',''])assert.throws(()=>parseMoney(value));
});
test('summary exact cents, cash/bank, in-kind no monetary mutation, reversals offset correct kind',()=>{
 const result=summarize([
 e('DONATION','CREDIT','CASH','100.10'),e('DONATION','CREDIT','BANK','10.01'),
 e('EXPENSE','DEBIT','CASH','30.05'),e('REVERSAL','CREDIT','CASH','30.05',{kind:'EXPENSE'}),
 e('REVERSAL','DEBIT','BANK','10.01',{kind:'DONATION'}),
 e('DONATION','CREDIT','IN_KIND',null),e('DONATION','CREDIT','IN_KIND',null),e('REVERSAL','DEBIT','IN_KIND',null,{kind:'DONATION'})
 ]);
 assert.deepEqual(result,{donations:'100.10',expenses:'0.00',balance:'100.10',cash:'100.10',bank:'0.00',inKindCount:1});
});
test('aggregate precision survives sums above Decimal(18,2) row range',()=>{
 const row=e('DONATION','CREDIT','BANK','9999999999999999.99');
 const result=summarize(Array.from({length:1001},()=>row));
 assert.equal(result.balance,'10009999999999999989.99');
});
test('reversal month records net negative contribution without falsifying prior month',()=>{
 assert.equal(summarize([e('DONATION','CREDIT','BANK','8.00')]).donations,'8.00');
 assert.equal(summarize([e('REVERSAL','DEBIT','BANK','8.00',{kind:'DONATION'})]).donations,'-8.00');
});
