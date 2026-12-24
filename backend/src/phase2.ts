import { BadRequestException } from '@nestjs/common';

export const aidTypes = ['FOOD', 'RATION', 'MEDICAL'] as const;
export type AidType = typeof aidTypes[number];
export type Filter = { type?: AidType; from?: Date; toExclusive?: Date };

function localDay(value: unknown, label: string): Date | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException(label + ' must use YYYY-MM-DD');
  }
  const utc = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(utc.getTime()) || utc.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(label + ' is not a valid calendar date');
  }
  return new Date(utc.getTime() - 5 * 3600000);
}
export function parseFilters(query: Record<string, unknown>): Filter {
  let type: AidType | undefined;
  if (query.type !== undefined && query.type !== '' && query.type !== 'ALL') {
    if (typeof query.type !== 'string' || !aidTypes.includes(query.type as AidType)) {
      throw new BadRequestException('Invalid assistance category');
    }
    type = query.type as AidType;
  }
  const from = localDay(query.from, 'From date');
  const to = localDay(query.to, 'To date');
  if (from && to && from > to) throw new BadRequestException('From date must not be after to date');
  return { type, from, toExclusive: to && new Date(to.getTime() + 86400000) };
}
export function parseBuffer(value: unknown): number {
  if (value === undefined || value === '') return 10;
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value) || +value > 100) {
    throw new BadRequestException('Buffer percentage must be an integer between 0 and 100');
  }
  return +value;
}
type Center = { id: string; name: string; area: string; latitude: number; longitude: number };
type RequestFact = { locationId: string; type: string; status: string; quantity: number; _count: number };
type StockFact = { locationId: string; type: string; quantity: number };
export type CategoryFact = { type: AidType; count: number; requestedQuantity: number; openQuantity: number; stock: number; shortage: number };
export function aggregateCenters(centers: Center[], requests: RequestFact[], inventory: StockFact[], selected?: AidType) {
  return centers.map(center => {
    const byType: CategoryFact[] = aidTypes.filter(type => !selected || selected === type).map(type => {
      const matching = requests.filter(row => row.locationId === center.id && row.type === type);
      const count = matching.reduce((sum, row) => sum + row._count, 0);
      const requestedQuantity = matching.reduce((sum, row) => sum + row.quantity, 0);
      // Already-allocated goods were removed from stock; do not count their demand again.
      const openQuantity = matching.filter(row => row.status === 'PENDING' || row.status === 'APPROVED')
        .reduce((sum, row) => sum + row.quantity, 0);
      const stock = inventory.filter(row => row.locationId === center.id && row.type === type).reduce((sum, row) => sum + row.quantity, 0);
      return { type, count, requestedQuantity, openQuantity, stock, shortage: Math.max(0, openQuantity - stock) };
    });
    const totals = byType.reduce((acc, row) => ({
      count: acc.count + row.count,
      requestedQuantity: acc.requestedQuantity + row.requestedQuantity,
      openQuantity: acc.openQuantity + row.openQuantity,
      stock: acc.stock + row.stock,
      // Sum category deficits, never use ration surplus to offset meals or medical shortages.
      shortage: acc.shortage + row.shortage,
    }), {count: 0, requestedQuantity: 0, openQuantity: 0, stock: 0, shortage: 0});
    return { ...center, ...totals, byType };
  });
}
const allowedActions: Record<string, string> = {
  REQUEST_CREATED: 'PENDING', REQUEST_PENDING: 'PENDING', REQUEST_APPROVED: 'APPROVED',
  REQUEST_REJECTED: 'REJECTED', ALLOCATED: 'ALLOCATED', DELIVERED: 'DELIVERED'
};
export function citizenTimeline(createdAt: Date, status: string, events: Array<{ action: string; createdAt: Date }>) {
  const timeline: Array<{status: string; date: Date | null}> = [{ status: 'PENDING', date: createdAt }];
  for (const event of events) {
    const next = allowedActions[event.action];
    if (next && event.action !== 'REQUEST_CREATED') timeline.push({ status: next, date: event.createdAt });
  }
  // Some seeded/legacy states have no event. Do not invent a historical timestamp.
  if (timeline[timeline.length - 1].status !== status) timeline.push({ status, date: null });
  return timeline;
}
export function csvCell(input: unknown): string {
  let value = String(input ?? '');
  if (/^[\s\uFEFF\u200B]*[=+\-@\t\r]/.test(value)) value = "'" + value;
  return '"' + value.replace(/"/g, '""') + '"';
}
export function copilotIntent(question: unknown): string {
  if (typeof question !== 'string' || question.trim().length < 3 || question.length > 300) {
    throw new BadRequestException('Enter a question of 3–300 characters');
  }
  const q = question.toLowerCase();
  // The user text never leaves the service. Map it locally to a small canonical operational intent.
  if (/\b(forecast|tomorrow|predict|meals?)\b/.test(q)) return 'Summarize tomorrow’s meal forecast and the forecast shortages by center.';
  if (/\b(shortage|shortfalls?|stock|inventory|replenish|resources?|allocate|allocation|ration|medical)\b/.test(q)) return 'Summarize current category stock deficits and recommend non-binding operational priorities.';
  if (/\b(demand|requests?|distribution|centers?|areas?|prioritize|priority|deliveries|delivered|overview|operations?|welfare|aid|urgent|help|summary|insights?)\b/.test(q)) return 'Summarize aggregate demand and delivery operations, highlighting data limitations and priorities.';
  throw new BadRequestException('Ask about welfare center demand, stock shortages, meal forecasts or operational priorities.');
}
export const MAX_VISION_BYTES = 4 * 1024 * 1024;
export function validImage(mime: unknown, base64: unknown): boolean {
  if (typeof base64 !== 'string' || typeof mime !== 'string' ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(mime) ||
      !base64.length || base64.length > Math.ceil(MAX_VISION_BYTES / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return false;
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > MAX_VISION_BYTES || bytes.toString('base64') !== base64) return false;
  if (mime === 'image/png') return bytes.length >= 8 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mime === 'image/jpeg') return bytes.length >= 3 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  return bytes.length >= 12 && bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
}
