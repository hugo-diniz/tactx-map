const http=require("http"),fs=require("fs"),path=require("path"),{chromium}=require("playwright");
const www=path.join(__dirname,"..","www"),T={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".wasm":"application/wasm"};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";const f=path.join(www,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":T[path.extname(f)]||"application/octet-stream"});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(r=>srv.listen(0,"localhost",r));const base="http://localhost:"+srv.address().port,out=process.argv[2];const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:412,height:900},deviceScaleFactor:1.5});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto(base+"/");await pg.waitForTimeout(2500);
for(const [n,u,y] of [["home","/",1500],["home2","/",2900],["mooc","/mooc/",300],["mod","/mooc/#/m/b4",0],["lib","/library/",0],["acc","/account/",0]]){await pg.goto(base+u);await pg.waitForTimeout(1800);await pg.evaluate(y=>window.scrollTo(0,y),y);await pg.waitForTimeout(300);await pg.screenshot({path:out+"/s-"+n+".png"})}
console.log("erreurs:",errs.filter(e=>!/JSON/.test(e)).join("|")||"aucune");await b.close();srv.close()})();
