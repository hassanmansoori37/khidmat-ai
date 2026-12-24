'use strict';
// Explicit one-time bootstrap of a NEW dedicated synthetic database only. Not included in runtime image.
// No existing database import, no real records or local Admin password, no TLS downgrade, no secret output.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const BACKEND=path.resolve(__dirname,'..'),DB='khidmat_public_demo',RUNTIME='khidmat_judge_runtime';
const fail=message=>{throw new Error(message)};
function parseBootstrap(value,host){
 if(typeof host!=='string'||!host||host!==host.toLowerCase()||!/[a-z0-9]/.test(host)||/[\s/:@?#]/.test(host))fail('Set exact approved direct database hostname');
 let u;try{u=new URL(value)}catch{fail('Set private bootstrap database URL')}
 if(!['postgres:','postgresql:'].includes(u.protocol)||u.hostname!==host||u.pathname!=='/'+DB||!u.username||!u.password||u.hash)fail('Bootstrap target must be the dedicated fictional database and approved direct host');
 if(decodeURIComponent(u.username)===RUNTIME)fail('Bootstrap role must differ from the dedicated runtime role');
 const supported=new Set(['sslmode','sslaccept','schema','connection_limit','connect_timeout','pool_timeout']);const seen=new Set();
 for(const [key,v] of u.searchParams){if(!supported.has(key)||seen.has(key)||key==='schema'&&v!=='public')fail('Unsupported or ambiguous bootstrap URL parameters');seen.add(key)}
 if(u.searchParams.get('sslmode')!=='require'||u.searchParams.get('sslaccept')!=='strict')fail('Bootstrap Prisma TLS settings must be sslmode=require and sslaccept=strict');
 return {uri:u.toString(),host,port:u.port||'5432',user:decodeURIComponent(u.username),password:decodeURIComponent(u.password)};
}
function exactOrigin(value){let u;try{u=new URL(value)}catch{fail('Set the exact approved HTTPS frontend origin')};if(u.protocol!=='https:'||u.origin!==value||u.username||u.password)fail('Set exact HTTPS frontend origin, without path or slash');return u.origin;}
function runtimePassword(value){if(typeof value!=='string'||!/^([a-f0-9]{64})$/i.test(value)||new Set(value).size<12)fail('Set a fresh 64-character random hexadecimal runtime password privately');return value;}
// PostgreSQL SCRAM-SHA-256 verifier. Send a verifier rather than a literal password in SQL.
function scramVerifier(password,salt=crypto.randomBytes(16),iterations=4096){
 const salted=crypto.pbkdf2Sync(password,salt,iterations,32,'sha256');
 const client=crypto.createHmac('sha256',salted).update('Client Key').digest();
 const stored=crypto.createHash('sha256').update(client).digest('base64');
 const server=crypto.createHmac('sha256',salted).update('Server Key').digest('base64');
 salted.fill(0);client.fill(0);
 return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${stored}:${server}`;
}
function childEnv(extra){const env={...process.env};for(const key of Object.keys(env))if(/^(PG.*|DATABASE_URL|DIRECT_URL|JWT_SECRET|DEMO_PASSWORD|GEMINI.*|KHIDMAT_.*|NODE_ENV)$/i.test(key))delete env[key];return {...env,...extra};}
function runPsql(command,config,ca,args,input,label){
 const result=cp.spawnSync(command,['--no-psqlrc','--no-password','--set','ON_ERROR_STOP=1',...args],{cwd:BACKEND,env:childEnv({PGHOST:config.host,PGPORT:config.port,PGDATABASE:DB,PGUSER:config.user,PGPASSWORD:config.password,PGSSLMODE:'verify-full',PGSSLROOTCERT:ca,PGCONNECT_TIMEOUT:'10'}),input,encoding:'utf8',stdio:['pipe','pipe','pipe'],timeout:180000,maxBuffer:4*1024*1024,windowsHide:true});
 if(result.status!==0||result.error)fail(`Bootstrap stage failed: ${label}. No raw database error or credential displayed; review the new isolated database before retrying.`);
 return result.stdout.trim();
}
function main(){
 if(process.argv.length!==2||process.env.KHIDMAT_CONFIRM_NEW_DEMO_DB!=='khidmat_public_demo:empty-fictional-only')fail('Explicit confirmation of a NEW fictional database is required; see deployment instructions');
 for(const filename of ['.env','.env.gemini'])if(fs.existsSync(path.join(BACKEND,filename)))fail('Run this from the independent clean release, never a project containing local private environment files');
 const config=parseBootstrap(process.env.KHIDMAT_BOOTSTRAP_DATABASE_URL,process.env.KHIDMAT_DEMO_DB_HOST);
 const origin=exactOrigin(process.env.KHIDMAT_PUBLIC_ORIGIN),password=runtimePassword(process.env.KHIDMAT_DEMO_RUNTIME_PASSWORD);
 const ca=process.env.KHIDMAT_PG_CA_FILE||(process.platform==='linux'?'/etc/ssl/certs/ca-certificates.crt':'');
 if(!ca||!fs.existsSync(ca)||!fs.statSync(ca).isFile())fail('Provide the trusted CA bundle path in KHIDMAT_PG_CA_FILE; psql must verify the remote certificate and hostname');
 const command=process.env.KHIDMAT_PSQL_PATH||'psql';
 const seed=path.join(BACKEND,'dist','judge-seed.js');if(!fs.existsSync(seed))fail('Build the reviewed backend before bootstrap; compiled judge seed is missing');
 const files=['prisma/phase3-baseline.sql','prisma/migrations/phase4b_accountability/migration.sql','prisma/migrations/phase5_finance/migration.sql'].map(file=>path.join(BACKEND,file));for(const file of files)if(!fs.existsSync(file))fail('Missing reviewed migration artifact');
 const sql=(args,input,label,user=config)=>runPsql(command,user,ca,args,input,label);
 const scalar=(query,label,user=config)=>sql(['--tuples-only','--no-align','--command',query],undefined,label,user);
 // No DDL until this exact database, verified TLS session, fresh application schema and unused runtime role are confirmed.
 const empty="SELECT CASE WHEN current_database()='khidmat_public_demo' AND EXISTS(SELECT 1 FROM pg_stat_ssl WHERE pid=pg_backend_pid() AND ssl) AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND (rolcreaterole OR rolsuper)) AND EXISTS(SELECT 1 FROM pg_database WHERE datname=current_database() AND pg_has_role(current_user,datdba,'USAGE')) AND has_schema_privilege(current_user,'public','CREATE') AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp_%' AND c.relkind IN ('r','p','S','v','m','f')) AND NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khidmat_judge_runtime') THEN 'fresh' ELSE 'unsafe' END;";
 if(scalar(empty,'verify fresh dedicated DB, TLS and unused runtime role')!=='fresh')fail('Explicit fresh isolated database or TLS prerequisite failed. No migration applied.');
 console.log('PASS dedicated database, authenticated certificate-verified TLS session, empty schema and unused runtime role');
 // The baseline lacks a transaction wrapper; later migrations already wrap their own operations.
 for(let i=0;i<files.length;i++)sql([...(i===0?['--single-transaction']:[]),'--file',files[i]],undefined,'apply reviewed SQL component '+(i+1));
 console.log('PASS reviewed baseline and two additive SQL migrations');
 const result=cp.spawnSync(process.execPath,[seed],{cwd:BACKEND,env:childEnv({DATABASE_URL:config.uri,NODE_ENV:'production',KHIDMAT_PUBLIC_DEMO:'true',KHIDMAT_DEMO_BOOTSTRAP:'true',KHIDMAT_DEMO_DB_HOST:config.host,KHIDMAT_PUBLIC_ORIGIN:origin,JWT_SECRET:crypto.randomBytes(40).toString('hex')}),stdio:'ignore',timeout:180000,windowsHide:true});
 if(result.status!==0||result.error)fail('Fictional judge seed did not complete. Runtime role not created; review only the new isolated database.');
 console.log('PASS dedicated fictional judge bootstrap seed (no private staff seed or real data)');
 // Restrict role to this dedicated database. A SCRAM verifier is safe to pass directly here as only base64/ASCII syntax is possible.
 const verifier=scramVerifier(password);
 const roleSql=`BEGIN;\nCREATE ROLE ${RUNTIME} LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 6 PASSWORD '${verifier}';\nREVOKE ALL ON DATABASE ${DB} FROM PUBLIC, ${RUNTIME};\nGRANT CONNECT ON DATABASE ${DB} TO ${RUNTIME};\nREVOKE ALL ON SCHEMA public FROM PUBLIC, ${RUNTIME};\nGRANT USAGE ON SCHEMA public TO ${RUNTIME};\nREVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, ${RUNTIME};\nGRANT SELECT ON ALL TABLES IN SCHEMA public TO ${RUNTIME};\nREVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, ${RUNTIME};\nREVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, ${RUNTIME};\nCOMMIT;\n`;
 sql([],roleSql,'create separate non-owner runtime and restrict its grants');
 const runtime={host:config.host,port:config.port,user:RUNTIME,password};
 const check="SELECT CASE WHEN current_user='khidmat_judge_runtime' AND current_database()='khidmat_public_demo' AND EXISTS(SELECT 1 FROM pg_stat_ssl WHERE pid=pg_backend_pid() AND ssl) AND NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)) AND NOT has_schema_privilege(current_user,'public','CREATE') AND NOT has_database_privilege(current_user,current_database(),'CREATE') AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p') AND (NOT has_table_privilege(current_user,c.oid,'SELECT') OR has_table_privilege(current_user,c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR pg_get_userbyid(c.relowner)=current_user)) AND (SELECT count(*) FROM \"User\")=1 AND NOT EXISTS(SELECT 1 FROM \"User\" WHERE \"organizationId\"<>'khidmat-judge-demo' OR role<>'DEMO_VIEWER') THEN 'readonly' ELSE 'unsafe' END;";
 if(scalar(check,'verify runtime read-only login and judge-only identity',runtime)!=='readonly')fail('Runtime role safety verification failed; do not start any public API');
 console.log('PASS separate authenticated TLS read-only runtime, no schema/table owner or DML privileges, judge-only identity');
 console.log('Bootstrap complete. Configure the host with only the dedicated runtime role credentials and strict TLS, never the bootstrap owner credentials. No deployment was performed.');
}
if(require.main===module)try{main()}catch(e){console.error('STOP: '+String(e.message).replace(/postgres(?:ql)?:\/\/\S+/gi,'[REDACTED]').slice(0,250));process.exitCode=1;}
module.exports={parseBootstrap,exactOrigin,runtimePassword,scramVerifier,childEnv};
