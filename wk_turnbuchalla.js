const RAW="https://raw.githubusercontent.com/1semptify-arch/Semptify/feat/bill-public-section/app/static/turnbuchalla";
const MAP={"/":"index.html","/index.html":"index.html","/comment":"comment.html","/comment.html":"comment.html","/record":"record.html","/record.html":"record.html","/references":"references.html","/references.html":"references.html","/supporters":"supporters.html","/supporters.html":"supporters.html","/style.css":"style.css"};
const CT={html:"text/html;charset=utf-8",css:"text/css;charset=utf-8",md:"text/plain;charset=utf-8"};
async function raw(f,ct){const r=await fetch(RAW+"/"+f);if(!r.ok)return new Response("Not found",{status:404});return new Response(r.body,{headers:{"content-type":ct,"cache-control":"public,max-age=300"}})}
export default{async fetch(req){const p=new URL(req.url).pathname;
if(p==="/builder"||p==="/builder/")return raw("builder/INDEX.md",CT.md);
if(p.startsWith("/builder/")){const f=decodeURIComponent(p.slice(9));if(!/^[-\w.]+$/.test(f))return new Response("Not found",{status:404});return raw("builder/"+f,CT.md)}
const f=MAP[p];if(!f)return new Response("Not found",{status:404});return raw(f,CT[f.split(".").pop()])}}