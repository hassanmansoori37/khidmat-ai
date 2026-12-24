import {TLSSocket,checkServerIdentity} from 'node:tls';
import type {PrismaClient} from '@prisma/client';
/** Only this independently approved, dedicated direct endpoint may authorize
 * Neon proxy termination. Never accept a generic hostname or pooler. */
export const APPROVED_NEON_DIRECT_HOST='ep-icy-queen-bsjdf5ya.c-7.ap-southeast-1.aws.neon.tech';

export function approvedProxyConfig(db:URL){
 if(process.env.KHIDMAT_NEON_PROXY_TLS!=='true'||process.env.NODE_ENV!=='production'||process.env.KHIDMAT_PUBLIC_DEMO!=='true'
 ||process.env.KHIDMAT_DEMO_DB_HOST!==APPROVED_NEON_DIRECT_HOST||db.hostname!==APPROVED_NEON_DIRECT_HOST
 ||!['postgres:','postgresql:'].includes(db.protocol)||db.pathname!=='/khidmat_public_demo'
 ||db.port&&db.port!=='5432'||!db.username||!db.password||db.hash
 ||db.searchParams.get('sslmode')!=='require'||db.searchParams.get('sslaccept')!=='strict'
 ||db.searchParams.has('sslrootcert')||db.searchParams.has('sslcert')||db.searchParams.has('host')
 ||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('Explicit dedicated Neon proxy TLS configuration required');
 return {host:db.hostname,port:5432,database:'khidmat_public_demo',user:decodeURIComponent(db.username),
 password:decodeURIComponent(db.password),ssl:{rejectUnauthorized:true,servername:db.hostname,minVersion:'TLSv1.2'},
 enableChannelBinding:true,connectionTimeoutMillis:8000,query_timeout:8000,statement_timeout:8000};
}
type Session={ssl:boolean;database:string;role:string};
export function assertDirectProof(stream:unknown,rows:Session[],expected:{database:string;user:string}){
 const socket=stream as {encrypted?:boolean;authorized?:boolean};
 if(socket?.encrypted!==true||socket.authorized!==true||rows.length!==1
 ||typeof rows[0].ssl!=='boolean'||rows[0].database!==expected.database||rows[0].role!==expected.user)
 throw new Error('Authenticated certificate-verified PostgreSQL transport required');
}

/** Prisma's strict certificate validation remains mandatory for its own connection.
 * Ordinary DBs must prove server-side TLS. Only the allowlisted Neon direct
 * proxy can use the additional, independently verified same-identity client proof.
 * No retry/downgrade on certificate, transport, authorization or query failures. */
export async function assertVerifiedPostgresTLS(db:PrismaClient){
 const rows=await db.$queryRaw<Session[]>`SELECT ssl,current_database() AS database,current_user AS role FROM pg_stat_ssl WHERE pid=pg_backend_pid()`;
 const u=new URL(process.env.DATABASE_URL||'');
 const expected={database:decodeURIComponent(u.pathname.slice(1)),user:decodeURIComponent(u.username)};
 if(rows.length!==1||rows[0].database!==expected.database||rows[0].role!==expected.user||typeof rows[0].ssl!=='boolean')throw new Error('Verified PostgreSQL session identity required');
 if(rows[0].ssl===true)return;
 const cfg=approvedProxyConfig(u);
 // pg is explicitly locked. Require dynamically only for approved proxy mode.
 // Use config object, not connectionString, so query options cannot override SSL.
 const {Client}=require('pg') as {Client:new (config:typeof cfg)=>any};
 const client=new Client(cfg);
 try{
  await client.connect();
  const proof=await client.query('SELECT ssl,current_database() AS database,current_user AS role FROM pg_stat_ssl WHERE pid=pg_backend_pid()');
  const socket=client.connection?.stream;
  if(!(socket instanceof TLSSocket)||checkServerIdentity(cfg.host,socket.getPeerCertificate()))throw new Error('Verified Neon peer certificate required');
  assertDirectProof(socket,proof.rows,expected);
 }catch{throw new Error('Verified Neon direct TLS session required')}
 finally{await client.end().catch(()=>{throw new Error('Verified Neon transport close failed')})}
}
