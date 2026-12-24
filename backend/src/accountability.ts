import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export type AccountableActor={id:string;name:string;role:string;organizationId:string};
type AuditChange={reason?:string|null;previousStatus?:string|null;nextStatus?:string|null;detail?:string|null};
export function decisionReason(value:unknown):string|null {
  if(value===undefined||value===null)return null;
  if(typeof value!=='string'||value.length>500)throw new BadRequestException('Decision reason must be text of at most 500 characters');
  return value.trim()||null;
}
export function writeAudit(tx:Prisma.TransactionClient, actor:AccountableActor, action:string,target:string,change:AuditChange={}){
  return tx.audit.create({data:{organizationId:actor.organizationId,actor:actor.id,actorName:actor.name,actorRole:actor.role,action,target,...change}});
}
export function reservationArithmetic(quantityBefore:number,quantityAfter:number,quantity:number){
  if(!Number.isSafeInteger(quantityBefore)||!Number.isSafeInteger(quantityAfter)||!Number.isSafeInteger(quantity)||quantity<=0||quantityAfter<0||quantityBefore-quantity!==quantityAfter)
    throw new ConflictException('Stock movement cannot be reconciled');
  return {quantityDelta:-quantity,quantityBefore,quantityAfter};
}
/** All calls must occur inside the same transaction as allocation creation.
 * updateMany holds the inventory row lock until commit; subsequent read reflects this reservation.
 */
export async function reserveInventory(tx:Prisma.TransactionClient,actor:AccountableActor,inventoryId:string,type:string,quantity:number){
  if(!Number.isSafeInteger(quantity)||quantity<=0)throw new ConflictException('Request quantity must be positive');
  const matched=await tx.inventory.updateMany({where:{id:inventoryId,organizationId:actor.organizationId,type,quantity:{gte:quantity}},data:{quantity:{decrement:quantity}}});
  if(matched.count!==1)throw new ConflictException('Insufficient eligible inventory');
  const updated=await tx.inventory.findFirst({where:{id:inventoryId,organizationId:actor.organizationId},select:{id:true,quantity:true}});
  if(!updated)throw new ConflictException('Inventory verification failed');
  return reservationArithmetic(updated.quantity+quantity,updated.quantity,quantity);
}
export async function recordReservation(tx:Prisma.TransactionClient,actor:AccountableActor,inventoryId:string,allocationId:string,quantity:number,stock:ReturnType<typeof reservationArithmetic>){
  const reconciled=reservationArithmetic(stock.quantityBefore,stock.quantityAfter,quantity);
  return tx.stockMovement.create({data:{organizationId:actor.organizationId,inventoryId,allocationId,actor:actor.id,kind:'RESERVATION',...reconciled}});
}
export async function decideRequest(tx:Prisma.TransactionClient,actor:AccountableActor,id:string,status:string,rawReason:unknown){
  const reason=decisionReason(rawReason);
  if(!['APPROVED','REJECTED','PENDING'].includes(status))throw new BadRequestException('Invalid status');
  const current=await tx.request.findFirst({where:{id,organizationId:actor.organizationId,status:{in:['PENDING','APPROVED','REJECTED']}},select:{status:true}});
  if(!current)throw new ConflictException('Request not found or already allocated');
  const updated=await tx.request.updateMany({where:{id,organizationId:actor.organizationId,status:current.status},data:{status,decisionReason:reason}});
  if(updated.count!==1)throw new ConflictException('Request changed during review; refresh and retry');
  await writeAudit(tx,actor,'REQUEST_'+status,id,{reason,previousStatus:current.status,nextStatus:status});
}
export async function decideDuplicate(tx:Prisma.TransactionClient,actor:AccountableActor,id:string,status:string,rawReason:unknown){
  const reason=decisionReason(rawReason);
  if(!['SAME','DIFFERENT','NEEDS_REVIEW'].includes(status))throw new BadRequestException('Invalid decision');
  const current=await tx.duplicate.findFirst({where:{id,organizationId:actor.organizationId},select:{status:true}});
  if(!current)throw new NotFoundException();
  const updated=await tx.duplicate.updateMany({where:{id,organizationId:actor.organizationId,status:current.status},data:{status,reviewer:actor.id,decisionReason:reason}});
  if(updated.count!==1)throw new ConflictException('Duplicate changed during review; refresh and retry');
  await writeAudit(tx,actor,'DUPLICATE_'+status,id,{reason,previousStatus:current.status,nextStatus:status});
}
