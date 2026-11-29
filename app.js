(function(){
"use strict";
var D = window.JADASH || {products:[],rules:[],sources:[],meta:{}};
(D.products||[]).forEach(function(p){ ["b","p","g","s","cut","codes","chk","h","c","n","q","src"].forEach(function(k){ if(p[k]==null) p[k]=""; }); });
(D.rules||[]).forEach(function(r){ ["sec","t","x","g","cut","q","src"].forEach(function(k){ if(r[k]==null) r[k]=""; }); });
var $ = function(s){return document.querySelector(s)};
// ---------- idioma (ES por defecto; EN opcional, se recuerda en localStorage) ----------
var LANG=(function(){ try{ return localStorage.getItem("jadash-lang")==="en"?"en":"es"; }catch(e){ return "es"; } })();
var deferred=null; // aviso de instalación (Android)
var EN=null; // window.JADASH_EN (en.js), se carga solo si eligen inglés
function T(es,en){ return LANG==="en"?en:es; }
function F(o,k){ return (LANG==="en" && o && o["_en_"+k]) || (o?o[k]:""); }
var GR_EN={"trigo":"Wheat","avena":"Oats","cebada":"Barley","centeno":"Rye","espelta":"Spelt","malta/cerveza":"Malt / beer","varios":"Various grains","otro":"Other","general":"General"};
var CN_EN={"EE.UU.":"US","Canadá":"Canada","Reino Unido":"UK","México":"Mexico","Internacional":"International","México (importada a Israel)":"Mexico (imported to Israel)","Sudáfrica":"South Africa","Europa e Israel":"Europe and Israel","Europa":"Europe","Israel / Unión Europea":"Israel / European Union","Canadá (este)":"Canada (east)"};
function gr(g){ return LANG==="en"?(GR_EN[g]||g):(GR[g]||g); }
function cn(c){ return LANG==="en"?(CN_EN[c]||c):c; }
function stl(st){ return LANG==="en"?st.le:st.l; }
var esc = function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})};
var MONTHS=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"], MON_EN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function fdate(iso){ if(!iso) return ""; var m=/^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(iso); if(!m) return iso;
  if(LANG==="en") return MON_EN[+m[2]-1]+" "+(m[3]?(+m[3])+", ":"")+m[1];
  return (m[3]?(+m[3])+" ":"")+MONTHS[+m[2]-1]+" "+m[1]; }
var ST={yashan:{e:"✅",l:"Yashán",le:"Yoshon"},checar:{e:"⚠️",l:"Checar",le:"Check"},jadash:{e:"⛔",l:"Jadash",le:"Chodosh"},sin_info:{e:"❓",l:"Sin información",le:"No info"}};
var GR={"trigo":"Trigo","avena":"Avena","cebada":"Cebada","centeno":"Centeno","espelta":"Espelta","malta/cerveza":"Malta / cerveza","varios":"Varios granos","otro":"Otro","general":"General"};
var SRC={}; (D.sources||[]).forEach(function(s){SRC[s.id]=s});

// ---------- normalisation & search ----------
function norm(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’'`´]/g,"").replace(/&/g," and ").replace(/[^a-z0-9\u0590-\u05ff]+/g," ").trim(); }
var STOP={"de":1,"la":1,"el":1,"los":1,"las":1,"y":1,"con":1,"en":1,"para":1,"the":1,"and":1,"of":1,"with":1,"a":1,"un":1,"una":1,"del":1,"por":1,"al":1,"o":1,"or":1,"in":1};
var SYN={ // query word -> extra words (both languages)
 trigo:["wheat"],wheat:["trigo"],harina:["flour"],flour:["harina"],avena:["oats","oat","oatmeal"],oats:["avena"],oat:["avena"],oatmeal:["avena"],
 cebada:["barley"],barley:["cebada"],centeno:["rye"],rye:["centeno"],espelta:["spelt"],spelt:["espelta"],malta:["malt"],malt:["malta"],
 cerveza:["beer"],beer:["cerveza"],cereal:["cereals"],cereales:["cereal"],pasta:["pastas","noodles"],pastas:["pasta"],fideos:["noodles","pasta"],noodles:["fideos"],
 pan:["bread"],bread:["pan"],galletas:["cookies","crackers"],cookies:["galletas"],crackers:["galletas"],granola:["granola"],salvado:["bran"],bran:["salvado"],germen:["germ"]};
function toks(s){ return norm(s).split(" ").filter(function(t){return t && !STOP[t]}); }
function lev(a,b,max){ if(Math.abs(a.length-b.length)>max) return max+1; var prev=[],i,j; for(j=0;j<=b.length;j++) prev[j]=j;
  for(i=1;i<=a.length;i++){ var cur=[i],best=i; for(j=1;j<=b.length;j++){ cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1)); if(cur[j]<best) best=cur[j]; } if(best>max) return max+1; prev=cur; } return prev[b.length]; }
var IDX=(D.products||[]).map(function(p,i){
  var brand=toks(p.b), prod=toks(p.p), other=toks([GR[p.g]||"",GR_EN[p.g]||"",p.g,p.h,p.c,CN_EN[p.c]||"",p.al||""].join(" "));
  (p.g==="trigo")&&other.push("wheat","harina","flour"); (p.g==="avena")&&other.push("oats","oat"); (p.g==="cebada")&&other.push("barley");
  (p.g==="malta/cerveza")&&other.push("malt","beer","cerveza"); (p.g==="centeno")&&other.push("rye"); (p.g==="espelta")&&other.push("spelt");
  return {i:i,brand:brand,prod:prod,other:other,full:norm(p.b+" "+p.p)};
});
function tokScore(q,list){ var best=0; for(var k=0;k<list.length;k++){ var t=list[k],s=0;
  if(t===q) s=1; else if(q.length>=2 && t.indexOf(q)===0) s=.85; else if(q.length>=3 && t.indexOf(q)>0) s=.6;
  else if(q.length>=4 && t.length>=4){ var mx=q.length>=6?2:1, d=lev(q,t,mx); if(d<=1) s=.7; else if(d<=mx) s=.5; }
  if(s>best){best=s; if(s===1) break;} } return best; }
function search(query,opts){ opts=opts||{}; var q=toks(query); if(!q.length) return [];
  var qn=norm(query), out=[];
  IDX.forEach(function(x){ var score=0, hit=0, brandHit=0;
    q.forEach(function(w){ var alts=[w].concat(SYN[w]||[]); var sb=0,sp=0,so=0;
      alts.forEach(function(a){ sb=Math.max(sb,tokScore(a,x.brand)); sp=Math.max(sp,tokScore(a,x.prod)); so=Math.max(so,tokScore(a,x.other)); });
      var s=Math.max(sb*1.4,sp*1.15,so*.6); if(s>0){hit++; score+=s;} if(sb>=.7) brandHit++; });
    var need=opts.loose?1:Math.max(1,Math.ceil(q.length*0.6));
    if(hit>=need){ if(x.full.indexOf(qn)>=0) score+=.6; if(opts.loose && !brandHit && hit<2) return;
      var p=D.products[x.i]; if(p.kind==="hechsher") score-=.3; if(p.c==="México") score+=.25; else if(p.c==="EE.UU.") score+=.15; out.push({p:p,score:score+(brandHit?0.3:0)}); }
  });
  out.sort(function(a,b){return b.score-a.score});
  return out;
}
// OCR / OFF matching: item-centred (how much of the item's brand+product appears in the text)
var GENERIC={}; "todos todas productos producto all products types tipos type the and con sin cereal cereales cereals original".split(" ").forEach(function(w){GENERIC[w]=1});
var COMMON={}; "total crunch wheat oats flour pasta bread harina trigo avena cebada barley malta malt cerveza beer granola cookies galletas crackers snacks mixes bars barras flakes bran salvado classic natural organic organico honey miel chocolate vanilla fresh whole grain integral family".split(" ").forEach(function(w){COMMON[w]=1});
function matchText(text){ var words=toks(text).filter(function(w){return w.length>=3}); var set={}; words.forEach(function(w){set[w]=1});
  var uniq=Object.keys(set); if(!uniq.length) return [];
  function has(t){ if(set[t]) return 1; if(t.length<5) return 0; var mx=t.length>=6?2:1; for(var k=0;k<uniq.length;k++){ var u=uniq[k]; if(u.length<4||Math.abs(u.length-t.length)>mx) continue; var d=lev(u,t,mx); if(d<=1) return .8; if(d<=mx) return .6; } return 0; }
  var out=[];
  IDX.forEach(function(x){ var p=D.products[x.i]; if(p.kind==="hechsher") return;
    var bt=x.brand.filter(function(t){return t.length>=3}), pt=x.prod.concat(toks(p.al||"")).filter(function(t){return t.length>=3 && !GENERIC[t]});
    var bs=0, distinct=0; bt.forEach(function(t){var h=has(t); bs+=h; if(h&&!COMMON[t]) distinct++;}); var ps=0; pt.forEach(function(t){var h=has(t); ps+=h; if(h&&!COMMON[t]) distinct+=1.5;});
    if(!distinct) return;
    var bfrac=bt.length?bs/bt.length:0, pfrac=pt.length?ps/pt.length:0;
    var single=pt.length===1 && ps>=.8 && pt[0].length>=5 && !COMMON[pt[0]];
    if((bfrac>=.99 && bt.length) || (pfrac>=.66 && ps>=1.6) || (bfrac>=.5 && ps>=1) || single){
      out.push({p:p,score:bfrac*2+pfrac*2+ps*.2+distinct*.5+(p.c==="México"?.4:p.c==="EE.UU."?.35:0)}); }
  });
  out.sort(function(a,b){return b.score-a.score}); return out; }
function grainsIn(text){ var t=" "+norm(text)+" ", g=[];
  if(/ (trigo|wheat|harina|flour|semola|semolina|durum|gluten|salvado|bran) /.test(t)) g.push("trigo");
  if(/ (avena|oats?|oatmeal|avenas) /.test(t)) g.push("avena");
  if(/ (cebada|barley) /.test(t)) g.push("cebada");
  if(/ (malta|malt|malted|cerveza|beer) /.test(t)) g.push("malta/cerveza");
  if(/ (centeno|rye) /.test(t)) g.push("centeno");
  if(/ (espelta|spelt) /.test(t)) g.push("espelta");
  return g; }


// ---------- cómo leer el código (formato por fuente / producto) ----------
var MES=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
function mname(i){ return LANG==="en"?MON_EN[i]:MES[i]; }
function dstr(d,m,y){ return LANG==="en"?mname(m)+" "+d+", "+y:d+" "+mname(m)+" "+y; }
function jul2date(day,yr){ var d=new Date(Date.UTC(yr,0,1)); d.setUTCDate(day); return dstr(d.getUTCDate(),d.getUTCMonth(),yr); }
function fmtFor(p){ if(p.fmt) return F(p,"fmt"); var c=(p.codes||"").trim(), m;
  if(p.src==="stark-qrg"){
    if((m=/(\d+) mos from packing/.exec(c))){ var n=+m[1], dd=new Date(Date.UTC(2026,9+n,1)), exp=dstr(dd.getUTCDate(),dd.getUTCMonth(),dd.getUTCFullYear());
      return T("Star-K: este cereal tiene "+n+" meses entre el empaque y la caducidad. Resta "+n+" meses a la fecha de caducidad impresa y te da la fecha de empaque. Si es de trigo o avena, empacado el 1 oct 2026 o antes = yashán (o sea, caducidad "+exp+" o antes).",
        "Star-K: this cereal has "+n+" months between packing and expiration. Subtract "+n+" months from the printed expiration date to get the packing date. For wheat or oats, packed on Oct 1, 2026 or earlier = yoshon (i.e. expiration "+exp+" or earlier)."); }
    if(/any letters are irrelevant/.test(c)){ var num=(/\d{4,}/.exec(c)||[""])[0]; return T("Star-K: las letras del código no importan; compara solo los números con "+num+".","Star-K: the letters in the code don't matter; compare only the numbers with "+num+"."); }
    var out=[];
    if((m=/(?:^|[^\d-])(\d{1,2})-(\d{1,2})-(\d{2})(?![\d-])/.exec(" "+c)) && +m[1]<=12 && +m[1]>0){ var pk=/packing date/.test(c), ds=dstr(+m[2],+m[1]-1,"20"+m[3]);
      out.push(T("Star-K usa mes-día-año: "+m[1]+"-"+m[2]+"-"+m[3]+" = "+ds+". "+(pk?"Aquí Star-K dice que es fecha de empaque (packing date).":"Compárala con la fecha impresa en el empaque (en marcas de EE.UU. normalmente «Best by / Better if used by»).")+" Esa fecha o antes = yashán; después = jadash.",
        "Star-K uses month-day-year: "+m[1]+"-"+m[2]+"-"+m[3]+" = "+ds+". "+(pk?"Here Star-K says it is the packing date.":"Compare it with the date printed on the package (on US brands usually “Best by / Better if used by”).")+" That date or earlier = yoshon; later = chodosh.")); }
    if((m=/(?:^|\D)(\d{3})(\d)(?!\d)/.exec(" "+c)) && +m[1]>=1 && +m[1]<=366 && !/^\d+-/.test(m[0].trim()) ){ var jd=(out.length?"":" ("+jul2date(+m[1],2020+(+m[2]))+")");
      out.push(T("Código juliano (regla de Star-K): "+m[1]+m[2]+" = día "+m[1]+" del año 202"+m[2]+jd+". En el empaque, ese año con día "+m[1]+" o menor = yashán.",
        "Julian code (Star-K's rule): "+m[1]+m[2]+" = day "+m[1]+" of 202"+m[2]+jd+". On the package, that year with day "+m[1]+" or lower = yoshon.")); }
    if(out.length) return out.join(" ");
  }
  if(p.src==="yoshon-fechas" && (m=/Julian Day (\d{3})/.exec(c))){ var d=m[1];
    if(/BEST BY/i.test(c)) return T("Aquí la fecha es la de consumo preferente («Best By»). Código juliano: día "+d+" con el año 6 o 26 antes o después.","Here the date is the “Best By” date. Julian code: day "+d+" with the year 6 or 26 before or after.");
    return T("Es fecha de EMPAQUE, no «Best By» (Yoshon Network). Código juliano: día "+d+" con el año 6 o 26 antes o después, p. ej. 6"+d+", 26"+d+", "+d+"6 o "+d+"26. Si es de 2026 con día "+d+" o menor, es yashán.",
      "It's the PACKING date, not “Best By” (Yoshon Network). Julian code: day "+d+" with the year 6 or 26 before or after, e.g. 6"+d+", 26"+d+", "+d+"6 or "+d+"26. If it's 2026 with day "+d+" or lower, it's yoshon.");
  }
  if(p.src==="mh" && (m=/(?:production|prod) code (\d)(\d{3})/.exec(c))) return T("Código de producción: "+m[1]+" = año (202"+m[1]+") + "+m[2]+" = día del año ("+jul2date(+m[2],2020+(+m[1]))+"). La fuente lo explica así: «packed before 20/Aug/26 (production code 6232 or lower)».",
    "Production code: "+m[1]+" = year (202"+m[1]+") + "+m[2]+" = day of the year ("+jul2date(+m[2],2020+(+m[1]))+"). The source explains it: “packed before 20/Aug/26 (production code 6232 or lower)”.");
  return ""; }

// ---------- rendering ----------
function srcLine(p){ var s=SRC[p.src]; if(!s) return ""; return esc(F(s,"agency"))+(s.date?" · "+esc(fdate(s.date)):""); }
function itemHTML(p){ var st=ST[p.s]||ST.sin_info;
  var line=F(p,"chk")||F(p,"n")||""; if(line.length>140) line=line.slice(0,137)+"…";
  return '<button type="button" class="item '+esc(p.s)+'" data-id="'+esc(p.id)+'"><div class="ic" aria-hidden="true">'+st.e+'</div><div>'+
   '<div class="t">'+esc(p.p||p.b)+'</div>'+(p.b&&p.p?'<div class="b">'+esc(p.b)+'</div>':'')+
   '<div class="c"><span class="pill '+esc(p.s)+'">'+st.e+' '+stl(st)+'</span> '+esc(line)+'</div>'+
   '<div class="tags"><span class="tag">'+esc(gr(p.g)||"")+'</span>'+(p.c?'<span class="tag">'+esc(cn(p.c))+'</span>':'')+'<span class="tag">'+srcLine(p)+'</span></div></div></button>'; }
function rulesFor(grains,country){ var rs=(D.rules||[]).filter(function(r){return r.key && (grains.indexOf(r.g)>=0)}); return rs; }
function ruleHTML(r){ return '<div class="rule"><h3>'+esc(F(r,"t"))+'</h3><p>'+esc(F(r,"x"))+'</p><p class="muted">'+(SRC[r.src]?esc(F(SRC[r.src],"agency"))+(SRC[r.src].date?" · "+esc(fdate(SRC[r.src].date)):""):"")+'</p></div>'; }
function renderList(list,limit,title){ var el=$("#results"); limit=limit||30;
  if(!list.length){ el.innerHTML=''; return; }
  var shown=list.slice(0,limit);
  var html=(title?'<h2>'+esc(title)+'</h2>':'')+(shown.some(function(r){return r.p.s==="checar"})?'<a class="datehint" href="#/fecha">📅 '+T("¿Cómo leo la fecha del empaque? ¿No la encuentras?","How do I read the package date? Can't find it?")+' →</a>':'')+shown.map(function(r){return itemHTML(r.p)}).join("");
  if(list.length>limit) html+='<button type="button" class="small more" id="more">'+T("Ver "+(list.length-limit)+" más","Show "+(list.length-limit)+" more")+'</button>';
  el.innerHTML=html; var m=$("#more"); if(m) m.onclick=function(){renderList(list,limit+40,title)}; }
function noResult(q){ var g=grainsIn(q); var html='<div class="empty"><strong>❓ '+T('No encontré «'+esc(q)+'» en las listas.','I couldn\'t find “'+esc(q)+'” in the lists.')+'</strong><p>'+T("Que no esté en la lista no quiere decir que sea yashán. Revisa la regla general de su grano y la fecha de empaque.","Not being on a list doesn't mean it's yoshon. Check the general rule for its grain and the packing date.")+'</p>';
  var rs=rulesFor(g.length?g:["trigo","avena","cebada"]); html+=rs.map(ruleHTML).join("")+'<p><a href="#/reglas">'+T("Todas las reglas","All rules")+' →</a></p><p class="contact">'+T("¿No está tu producto? Mándanos foto a ","Product not listed? Send us a photo at ")+'<a href="mailto:fa8b5f@mail.instinct.com?subject=App%20Jadash">fa8b5f@mail.instinct.com</a></p></div>'; $("#results").innerHTML=html; }
var curDetail=null;
function showDetail(p){ if(curDetail!==p) GC.ev("ficha","Ficha de producto abierta"); curDetail=p; var st=ST[p.s]||ST.sin_info, s=SRC[p.src]||{};
  var h='<p class="muted">'+esc(p.b)+'</p><h2 id="d-title">'+esc(p.p||p.b)+'</h2>'+
   '<div class="big '+esc(p.s)+'"><span class="e" aria-hidden="true">'+st.e+'</span><span class="l">'+stl(st)+'</span></div>';
  if(p.chk) h+='<div class="check"><strong>'+T("Qué revisar:","What to check:")+'</strong> '+esc(F(p,"chk"))+'</div>';
  var fm=fmtFor(p); if(fm) h+='<div class="fmt"><strong>'+T("Cómo leer el código:","How to read the code:")+'</strong> '+esc(fm)+'</div>';
  if(p.s==="checar") h+='<a class="datelink" href="#/fecha" data-close="1">📅 '+T("¿Cómo leo la fecha? ¿No la encuentro?","How do I read the date? Can't find it?")+' →</a>';
  h+='<dl class="kv">';
  if(p.codes) h+='<dt>'+T("Código","Code")+'</dt><dd>'+esc(p.codes)+'</dd>';
  if(p.cut) h+='<dt>'+T("Fecha límite","Cutoff date")+'</dt><dd>'+esc(fdate(p.cut))+'</dd>';
  h+='<dt>'+T("Grano","Grain")+'</dt><dd>'+esc(gr(p.g))+'</dd>';
  if(p.h) h+='<dt>'+T("Hejsher","Hechsher")+'</dt><dd>'+esc(p.h)+'</dd>';
  if(p.c) h+='<dt>'+T("País","Country")+'</dt><dd>'+esc(cn(p.c))+'</dd>';
  h+='<dt>'+T("Fuente","Source")+'</dt><dd>'+esc(F(s,"agency")||"")+(s.title?' — '+esc(F(s,"title")):'')+(s.date?' ('+esc(fdate(s.date))+')':'')+(s.url?'<br><a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+T("Ver fuente original","View original source")+' ↗</a>':'')+'</dd>';
  h+='</dl>';
  if(p.n) h+='<p>'+esc(F(p,"n"))+'</p>';
  if(p.q) h+='<p class="src">'+T('Texto de la fuente: «'+esc(p.q)+'»','Source text: “'+esc(p.q)+'”')+'</p>';
  var rs=rulesFor([p.g]); if(rs.length) h+='<details><summary>'+T("Regla general: ","General rule: ")+esc(gr(p.g))+'</summary>'+rs.map(ruleHTML).join("")+'</details>';
  h+='<p class="muted">'+T("Información orientativa, puede contener errores — consultar con su rab.","For guidance only, may contain errors — consult your rabbi.")+'</p>';
  $("#detail-body").innerHTML=h; var d=$("#detail"); if(d.showModal) d.showModal(); else d.setAttribute("open",""); }
document.addEventListener("click",function(e){ var b=e.target.closest&&e.target.closest(".item"); if(!b) return; var id=b.getAttribute("data-id");
  var p=(D.products||[]).find(function(x){return x.id===id}); if(p) showDetail(p); });

// ---------- estadísticas de visitas (GoatCounter: sin cookies, sin datos personales) ----------
// Panel privado (1 nov 2026; enlace secreto en state/). Cuenta páginas (#/fecha, #/reglas…) y eventos (búsqueda, escaneo, foto, inglés, ficha) — nunca el texto buscado.
// ?notrack en la URL apaga el conteo en ese navegador (pruebas de Tab); ?track lo vuelve a prender. Si el script no carga (sin internet, bloqueador) la app sigue igual.
var GC=(function(){ var off=false, ready=false, q=[], last="";
  try{ var sp=new URLSearchParams(location.search); if(sp.has("notrack")) localStorage.setItem("jadash-notrack","1"); if(sp.has("track")) localStorage.removeItem("jadash-notrack"); off=localStorage.getItem("jadash-notrack")==="1"; }catch(e){}
  if(location.hostname!=="jadash.sites.tab.bot") off=true;
  function send(o){ if(off) return; if(ready){ try{ window.goatcounter.count(o); }catch(e){} } else if(q.length<30) q.push(o); }
  function load(){ if(off) return; window.goatcounter={no_onload:true}; var s=document.createElement("script"); s.async=true; s.src="https://gc.zgo.at/count.js"; s.setAttribute("data-goatcounter","https://jadash.goatcounter.com/count");
    s.onload=function(){ ready=!!(window.goatcounter&&window.goatcounter.count); if(!ready){ off=true; q=[]; return; } var a=q; q=[]; a.forEach(send); };
    s.onerror=function(){ off=true; q=[]; }; document.head.appendChild(s); }
  if(!off) setTimeout(load,800);
  var NAMES={buscar:"Buscar",fecha:"¿Cómo leo la fecha?",reglas:"Reglas generales",fuentes:"Fuentes",ayuda:"Ayuda",establecimientos:"Establecimientos en México"};
  return { page:function(r){ var p=r==="buscar"?"/":"/"+r; if(p===last) return; last=p; send({path:p,title:"Jadash · "+(NAMES[r]||r)}); },
           ev:function(name,title){ send({path:name,title:title||name,event:true}); } };
})();
var lastSearchQ="", searchTimer;
function trackSearch(v){ clearTimeout(searchTimer); searchTimer=setTimeout(function(){ var k=norm(v||"").trim(); if(k.length<2||k===lastSearchQ) return; lastSearchQ=k; GC.ev("busqueda","Búsqueda por nombre"); },1500); }
// ---------- search box ----------
var qEl=$("#q"), timer;
function setStatus(t){ $("#status-line").textContent=t||""; }

// ---------- establecimientos en México (fuente: Yashan México, historia de Instagram, nov 2026) ----------
var EST=[["gaucho-grill","Gaucho Grill"],["pan-canela","Pan & Canela"],["la-semilla","La Semilla","Catering · bakery"],["so-sweet","So Sweet"],["mozza","Mozza","Pizza estilo Detroit","Detroit-style pizza"],["tamar","Tamar","Cocina de Jerusalem","Jerusalem cuisine"],["matok","Matok","Postres","Desserts"],["fratellis","Fratelli's Gourmet Pizza"],["kuki","Kuki"],["kosher-atelier","Kosher Atelier"],["wendys","Wendy's Kosher Bakery"],["casa-amiga","Casa Amiga"],["los-roles","Los Roles by Yael Shabot"]];
function estCard(e){ var sub=e[2]?(LANG==="en"&&e[3]?e[3]:e[2]):"";
  return '<div class="est"><img src="est/'+e[0]+'.webp" alt="'+esc(T("Logo de ","Logo of ")+e[1])+'" width="150" height="150" loading="lazy"><div class="est-n">'+esc(e[1])+'</div>'+(sub?'<div class="est-s">'+esc(sub)+'</div>':'')+'<div class="est-y">✅ '+T("Usa harina yashán","Uses yoshon flour")+'</div></div>'; }
function renderEst(){ var g=$("#est-grid"); if(g) g.innerHTML=EST.map(estCard).join(""); }
function estMatch(v){ var q=norm(v); if(q.length<3) return []; return EST.filter(function(e){ var n=norm(e[1]), nc=n.replace(/ /g,""), qc=q.replace(/ /g,""); return n.indexOf(q)>=0 || nc.indexOf(qc)>=0 || (nc.length>=6 && qc.indexOf(nc)>=0); }); }
function estBox(m){ return '<div class="est-hit"><p class="est-hit-h">🏪 '+T("Establecimiento en México","Establishment in Mexico")+'</p>'+m.map(function(e){ return '<a class="est-row" href="#/establecimientos"><img src="est/'+e[0]+'.webp" alt="" width="48" height="48"><span><strong>'+esc(e[1])+'</strong><br>✅ '+T("Usa harina yashán · pregunta qué productos","Uses yoshon flour · ask which products")+'</span></a>'; }).join("")+'</div>'; }
function doSearch(){ var v=qEl.value; $("#clear").hidden=!v; $("#lookup").hidden=true;
  if(!v.trim()){ $("#results").innerHTML=""; $("#intro").hidden=false; setStatus(""); return; }
  $("#intro").hidden=true; var r=search(v);
  setStatus(r.length? r.length+T(" resultado"," result")+(r.length>1?"s":"") : "");
  if(r.length) renderList(r); else noResult(v);
  var em=estMatch(v); if(em.length){ $("#results").insertAdjacentHTML("afterbegin",estBox(em)); if(!r.length){ var ne=$("#results .empty"); if(ne) ne.remove(); setStatus(""); } } }
qEl.addEventListener("input",function(){ clearTimeout(timer); timer=setTimeout(doSearch,120); trackSearch(qEl.value); });
$("#search-form").addEventListener("submit",function(e){e.preventDefault(); doSearch(); trackSearch(qEl.value); qEl.blur();});
$("#clear").onclick=function(){ qEl.value=""; doSearch(); qEl.focus(); };

// ---------- barcode ----------
var scanner=null;
function loadScript(src){ return new Promise(function(res,rej){ var s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=function(){rej(new Error("No se pudo cargar "+src))}; document.head.appendChild(s); }); }
var QR_URLS=["https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js","https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"];
function ensureQr(){ if(window.Html5Qrcode) return Promise.resolve(); return loadScript(QR_URLS[0]).catch(function(){ return loadScript(QR_URLS[1]); }); }
function qrFormats(){ var F=window.Html5QrcodeSupportedFormats; return F?[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128]:undefined; }
function stopScan(){ var s=scanner; scanner=null; $("#scanner").hidden=true; if(s){ try{ s.stop().then(function(){s.clear()}).catch(function(){}); }catch(e){} } }
$("#btn-scan").onclick=function(){ setStatus(T("Abriendo cámara…","Opening camera…")); $("#scanner").hidden=false;
  ensureQr().then(function(){
    scanner=new Html5Qrcode("reader",{formatsToSupport:qrFormats(),experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});
    return scanner.start({facingMode:"environment"},{fps:10,qrbox:function(w,h){return {width:Math.min(w*0.9,340),height:Math.min(h*0.5,160)}}},
      function(code){ stopScan(); onBarcode(code); }, function(){});
  }).then(function(){ setStatus(T("Apunta al código de barras del producto.","Point at the product's barcode.")); })
  .catch(function(err){ setStatus(T("No se pudo abrir la cámara en vivo. Toma una foto del código.","Couldn't open the live camera. Take a photo of the barcode.")); $("#scanner").hidden=true; $("#barcode-file").click(); });
};
$("#scan-stop").onclick=function(){ stopScan(); setStatus(""); };
$("#scan-file").onclick=function(){ stopScan(); $("#barcode-file").click(); };
$("#barcode-file").onchange=function(e){ var f=e.target.files&&e.target.files[0]; e.target.value=""; if(!f) return; setStatus(T("Leyendo código de la foto…","Reading the barcode from the photo…"));
  ensureQr().then(function(){ var tmp=document.getElementById("qr-tmp"); if(!tmp){tmp=document.createElement("div");tmp.id="qr-tmp";tmp.hidden=true;document.body.appendChild(tmp);}
    var h=new Html5Qrcode("qr-tmp",{formatsToSupport:qrFormats(),experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false}); return h.scanFile(f,false); })
  .then(onBarcode).catch(function(){ setStatus(T("No encontré un código de barras en la foto. Intenta más cerca y con buena luz, o escribe el nombre.","No barcode found in the photo. Try closer and in good light, or type the name.")); }); };
function offFetch(code){ var url="https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields=product_name,product_name_es,product_name_en,generic_name,brands,categories,ingredients_text,ingredients_text_es,ingredients_text_en,countries,image_front_small_url,quantity";
  return fetch(url,{headers:{"Accept":"application/json"}}).then(function(r){ if(!r.ok && r.status!==404) throw new Error("http "+r.status); return r.json(); }); }
function onBarcode(code){ code=String(code).replace(/\D/g,""); GC.ev("escaneo-codigo","Código de barras escaneado"); setStatus(T("Código "+code+" — buscando el producto…","Code "+code+" — looking up the product…")); $("#intro").hidden=true;
  var box=$("#lookup"); box.hidden=false; box.innerHTML='<p>'+T("Código","Code")+' <strong>'+esc(code)+'</strong>: '+T("buscando en Open Food Facts…","searching Open Food Facts…")+'</p>'; $("#results").innerHTML="";
  offFetch(code).then(function(j){ var p=j&&j.product; if(!p||j.status===0){ box.innerHTML='<p>'+T("Código","Code")+' <strong>'+esc(code)+'</strong>: '+T("no está en Open Food Facts.","not found in Open Food Facts.")+'</p><p>'+T("Escribe la marca o el nombre arriba, o usa «Foto del empaque».","Type the brand or name above, or use “Package photo”.")+'</p>'; setStatus(""); qEl.focus(); return; }
    var name=p.product_name_es||p.product_name||p.product_name_en||p.generic_name||"", brand=(p.brands||"").split(",")[0].trim();
    var ingr=p.ingredients_text_es||p.ingredients_text||p.ingredients_text_en||"";
    var all=[brand,name,p.categories||""].join(" ");
    var mtext=[brand,name,p.product_name||"",p.product_name_en||""].join(" "); var m=matchText(mtext), seen={}; m.forEach(function(r){seen[r.p.id]=1}); search(brand+" "+name,{loose:true}).slice(0,12).forEach(function(r){ if(!seen[r.p.id]){seen[r.p.id]=1; m.push(r);} });
    var g=grainsIn(all+" "+ingr);
    var h=(p.image_front_small_url?'<img src="'+esc(p.image_front_small_url)+'" alt="">':'')+'<p class="muted">'+T("Código","Code")+' '+esc(code)+' · Open Food Facts</p><h2>'+esc(name||T("(sin nombre)","(no name)"))+'</h2><p><strong>'+esc(brand)+'</strong>'+(p.quantity?' · '+esc(p.quantity):'')+(p.countries?'<br><span class="muted">'+T("Vendido en: ","Sold in: ")+esc(p.countries)+'</span>':'')+'</p>';
    h+= g.length?'<p>'+T("Granos detectados: ","Grains detected: ")+'<strong>'+g.map(gr).join(", ")+'</strong></p>':'<p class="muted">'+T("No detecté trigo, avena, cebada, centeno ni espelta en los datos del producto","I didn't detect wheat, oats, barley, rye or spelt in the product data")+(ingr?'':T(' (sin ingredientes en Open Food Facts)',' (no ingredients on Open Food Facts)'))+'.</p>';
    var rs=rulesFor(g); if(rs.length) h+='<details'+(m.length?'':' open')+'><summary>'+T("Regla general de ","General rule for ")+g.map(gr).join(", ")+T(" (EE.UU.)"," (US)")+'</summary>'+rs.map(ruleHTML).join("")+'</details>';
    if(m.some(function(r){return r.p.c && r.p.c!=="EE.UU." && r.p.c!=="México"})) h+='<p class="hint">'+T("Las coincidencias de Canadá o Reino Unido aplican solo a lo fabricado allá. Para un producto de EE.UU. usa las de EE.UU. o la regla general.","Matches from Canada or the UK apply only to products made there. For a US product, use the US matches or the general rule.")+'</p>';
    h+=m.length?'<p><strong>'+T("Coincidencias en las listas 👇","Matches in the lists 👇")+'</strong></p>':'<p><strong>❓ '+T("No está en las listas.","Not in the lists.")+'</strong> '+T("Usa la regla general de su grano y revisa la fecha de empaque.","Use the general rule for its grain and check the packing date.")+'</p>';
    box.innerHTML=h; renderList(m,20); setStatus(m.length?m.length+T(" coincidencia"," match")+(m.length>1?T("s","es"):""):"");
  }).catch(function(){ box.innerHTML='<p>'+T("No pude consultar Open Food Facts (¿sin internet?). Código: ","Couldn't reach Open Food Facts (no internet?). Code: ")+'<strong>'+esc(code)+'</strong>.</p><p>'+T("Escribe la marca o el nombre arriba.","Type the brand or name above.")+'</p>'; setStatus(""); });
}

// ---------- photo OCR ----------
var ocrWorker=null;
function getOcr(){ if(ocrWorker) return ocrWorker; ocrWorker=loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js").then(function(){
   return Tesseract.createWorker(["spa","eng"],1,{
     logger:function(m){ if(m.status==="recognizing text") setStatus(T("Leyendo texto… ","Reading text… ")+Math.round((m.progress||0)*100)+"%"); else if(m.status) setStatus(T("Preparando lector de texto (solo la primera vez)…","Preparing the text reader (first time only)…")); }})
     .then(function(w){ return w.setParameters({tessedit_pageseg_mode:"11"}).then(function(){return w}); });
 }); ocrWorker.catch(function(){ocrWorker=null}); return ocrWorker; }
function shrink(file){ return new Promise(function(res){ var img=new Image(); img.onload=function(){ var max=1800, s=Math.min(max/Math.max(img.width,img.height), 2.5); var c=document.createElement("canvas"); c.width=Math.round(img.width*s); c.height=Math.round(img.height*s);
  var x=c.getContext("2d"); x.drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(img.src);
  try{ var d=x.getImageData(0,0,c.width,c.height), a=d.data, lo=255, hi=0, i, g; for(i=0;i<a.length;i+=4){ g=.299*a[i]+.587*a[i+1]+.114*a[i+2]; a[i]=g; if(g<lo)lo=g; if(g>hi)hi=g; }
    var k=255/Math.max(1,hi-lo); for(i=0;i<a.length;i+=4){ g=(a[i]-lo)*k; a[i]=a[i+1]=a[i+2]=g; } x.putImageData(d,0,0); }catch(e){}
  res(c); }; img.onerror=function(){res(file)}; img.src=URL.createObjectURL(file); }); }
$("#btn-photo").onclick=function(){ $("#photo-input").click(); };
$("#photo-input").onchange=function(e){ var f=e.target.files&&e.target.files[0]; e.target.value=""; if(!f) return; GC.ev("foto-empaque","Búsqueda por foto del empaque"); $("#intro").hidden=true; $("#results").innerHTML="";
  var box=$("#lookup"); box.hidden=false; box.innerHTML='<p>'+T("Leyendo el empaque…","Reading the package…")+'</p>'; setStatus(T("Preparando lector de texto…","Preparing the text reader…"));
  Promise.all([getOcr(),shrink(f)]).then(function(a){ return a[0].recognize(a[1]); }).then(function(r){
    var text=(r&&r.data&&r.data.text)||""; showOcr(text); }).catch(function(err){ box.innerHTML='<p>'+T("No pude leer la foto. Intenta con más luz y que se vea bien la marca, o escribe el nombre.","I couldn't read the photo. Try with more light and the brand clearly visible, or type the name.")+'</p>'; setStatus(""); });
};
function cleanOcr(text){ return toks(text).filter(function(w){return w.length>=3 && /[a-z]/.test(w) && !/^(net|wt|oz|kcal|cal|gramos|grs?)$/.test(w)}).slice(0,60).join(" "); }
function showOcr(text){ var words=cleanOcr(text), box=$("#lookup");
  box.innerHTML='<p><strong>'+T("Palabras leídas","Words read")+'</strong> '+T("(puedes corregirlas):","(you can correct them):")+'</p><textarea id="ocr-text" aria-label="'+T("Palabras leídas","Words read")+'">'+esc(words)+'</textarea><button type="button" class="act wide" id="ocr-go">'+T("Buscar estas palabras","Search these words")+'</button><div id="ocr-rules"></div>';
  $("#ocr-go").onclick=function(){ runOcrMatch($("#ocr-text").value); }; runOcrMatch(words); }
function runOcrMatch(words){ var m=matchText(words); var g=grainsIn(words);
  var rs=rulesFor(g); $("#ocr-rules").innerHTML=(m.length?'':'<p><strong>❓ '+T("No encontré coincidencias claras.","No clear matches found.")+'</strong> '+T("Corrige las palabras o escribe la marca arriba.","Correct the words or type the brand above.")+'</p>')+(rs.length?'<details><summary>'+T("Regla general de ","General rule for ")+g.map(gr).join(", ")+'</summary>'+rs.map(ruleHTML).join("")+'</details>':'');
  renderList(m,20,m.length?T("Coincidencias","Matches"):""); setStatus(m.length?m.length+T(" coincidencia"," match")+(m.length>1?T("s","es"):""):(words?"":T("No se leyó texto en la foto.","No text was read from the photo."))); }

// ---------- static pages ----------
function secName(k){ return (LANG==="en" && EN && EN.sec && EN.sec[k]) || k; }
function renderStatic(){ renderEst();
  var up=D.meta&&D.meta.updated; $("#updated").textContent=T("Datos al "+fdate(up)+" · 5787","Data as of "+fdate(up)+" · 5787");
  var n=(D.products||[]).length; $("#foot-meta").textContent=T(n+" productos y hejsherim · última actualización de datos: "+fdate(up),n+" products and hechsherim · data last updated: "+fdate(up));
  var kd=(D.rules||[]).filter(function(r){return r.top}); $("#key-dates").innerHTML=kd.map(function(r){return '<li><strong>'+esc(F(r,"t"))+':</strong> '+esc(F(r,"x"))+'</li>'}).join("");
  var quick=LANG==="en"?["Cheerios","Quaker","Flour","Pasta","Beer","Granola","Oats"]:["Cheerios","Quaker","Harina","Pasta","Cerveza","Granola","Avena"]; $("#quick").innerHTML=quick.map(function(w){return '<button type="button" data-q="'+esc(w)+'">'+esc(w)+'</button>'}).join("");
  $("#quick").onclick=function(e){ var b=e.target.closest("button"); if(!b) return; qEl.value=b.getAttribute("data-q"); doSearch(); trackSearch(qEl.value); };
  var groups={}; (D.rules||[]).forEach(function(r){ var k=r.sec||"Otras"; (groups[k]=groups[k]||[]).push(r); });
  var order=D.meta.rule_sections||Object.keys(groups);
  var extra=Object.keys(groups).filter(function(k){return order.indexOf(k)<0});
  $("#reglas").innerHTML=order.filter(function(k){return groups[k]}).map(function(k){ return '<div class="card"><h2>'+esc(secName(k))+'</h2>'+groups[k].map(ruleHTML).join("")+'</div>'; }).join("")+
    (extra.length?'<div class="card"><h2>'+T("Avisos de cada agencia","Notices from each agency")+'</h2><p class="muted">'+T("Lo que dice cada publicación, resumido en español.","What each publication says, in summary.")+'</p>'+extra.map(function(k){ return '<details><summary>'+esc(secName(k))+' ('+groups[k].length+')</summary>'+groups[k].map(ruleHTML).join("")+'</details>'; }).join("")+'</div>':'');
  var cnt={}; (D.products||[]).forEach(function(p){cnt[p.src]=(cnt[p.src]||0)+1});
  $("#fuentes").innerHTML='<div class="card">'+(D.sources||[]).map(function(s){ return '<div class="src-item"><strong>'+esc(F(s,"agency"))+'</strong> — '+esc(F(s,"title"))+'<br><span class="muted">'+(s.date?esc(fdate(s.date))+' · ':'')+esc(cn(s.country||""))+(cnt[s.id]?' · '+cnt[s.id]+(cnt[s.id]>1?T(' entradas',' entries'):T(' entrada',' entry')):'')+'</span>'+(s.url?'<br><a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.url.replace(/^https?:\/\//,"").slice(0,60))+(s.url.length>68?"…":"")+' ↗</a>':'')+'</div>'; }).join("")+'</div>';
}
// ---------- idioma: textos fijos de index.html ([data-i] = innerHTML, [data-ia]="atributo:clave") ----------
var ES_UI={}, TITLE_ES=document.title;
function applyStatic(){ var ui=(LANG==="en"&&EN&&EN.ui)||null;
  document.querySelectorAll("[data-i]").forEach(function(el){ var k=el.getAttribute("data-i"); if(!(k in ES_UI)) ES_UI[k]=el.innerHTML; var v=ui&&ui[k]; v=(v!=null?v:ES_UI[k]); if(el.innerHTML!==v) el.innerHTML=v; });
  document.querySelectorAll("[data-ia]").forEach(function(el){ el.getAttribute("data-ia").split(";").forEach(function(pr){ var a=pr.split(":"), sk="@"+a[1]; if(!(sk in ES_UI)) ES_UI[sk]=el.getAttribute(a[0])||""; var v=ui&&ui[a[1]]; el.setAttribute(a[0],v!=null?v:ES_UI[sk]); }); });
  document.documentElement.lang=LANG; document.title=(ui&&ui.title)||TITLE_ES;
  document.querySelectorAll(".lang button").forEach(function(b){ b.setAttribute("aria-pressed",b.getAttribute("data-lang")===LANG?"true":"false"); });
  var bi=$("#btn-install"); if(bi) bi.hidden=!deferred;
}
function applyEN(){ var E=window.JADASH_EN; if(!E||EN) return; EN=E;
  if(E.p && E.p.length===(D.products||[]).length) D.products.forEach(function(p,i){ var a=E.p[i]; if(!a) return; if(a[0]!=null&&a[0]>=0) p._en_n=E.s[a[0]]; if(a[1]!=null&&a[1]>=0) p._en_chk=E.s[a[1]]; if(a[2]!=null&&a[2]>=0) p._en_fmt=E.s[a[2]]; });
  if(E.r && E.r.length===(D.rules||[]).length) D.rules.forEach(function(r,i){ var a=E.r[i]; if(!a) return; if(a[0]>=0) r._en_t=E.s[a[0]]; if(a[1]>=0) r._en_x=E.s[a[1]]; });
  (D.sources||[]).forEach(function(s){ var a=E.src&&E.src[s.id]; if(a){ if(a[0]) s._en_agency=a[0]; if(a[1]) s._en_title=a[1]; } });
}
var enLoading=null;
function loadEN(){ if(EN) return Promise.resolve(); if(!enLoading){ enLoading=loadScript("en.js?v="+(D.meta&&D.meta.updated||"")+"-"+(window.JADASH_I18N||"")).then(applyEN); enLoading.catch(function(){enLoading=null}); } return enLoading; }
function rerender(){ applyStatic(); renderStatic();
  if(qEl.value.trim() && $("#lookup").hidden) doSearch();
  var dl=$("#detail"); if(curDetail && dl.open) showDetail(curDetail); }
function setLang(l){ l=l==="en"?"en":"es"; try{ localStorage.setItem("jadash-lang",l); }catch(e){}
  if(l==="en" && !EN){ return loadEN().then(function(){ LANG="en"; rerender(); },function(){ setStatus("Could not load English — check your connection."); }); }
  LANG=l; rerender(); }
document.addEventListener("click",function(e){ var b=e.target.closest&&e.target.closest(".lang button"); if(b){ var l=b.getAttribute("data-lang"); if(l==="en"&&LANG!=="en") GC.ev("idioma-ingles","Cambio a inglés"); setLang(l); } });
// ---------- routing ----------
function route(){ var r=(location.hash.replace(/^#\/?/,"")||"buscar").split("?")[0]; if(!/^(buscar|fecha|reglas|fuentes|ayuda|establecimientos)$/.test(r)) r="buscar";
  ["buscar","fecha","reglas","fuentes","ayuda","establecimientos"].forEach(function(v){ $("#view-"+v).hidden=(v!==r); });
  document.querySelectorAll(".nav a").forEach(function(a){ a.classList.toggle("on",a.getAttribute("data-route")===r); if(a.getAttribute("data-route")===r){ a.setAttribute("aria-current","page"); try{ var nv=a.parentNode; nv.scrollLeft=Math.max(0,a.offsetLeft-nv.clientWidth/2+a.offsetWidth/2); }catch(_){} } else a.removeAttribute("aria-current"); });
  if(r!=="buscar") stopScan(); window.scrollTo(0,0); GC.page(r); }
document.addEventListener("click",function(e){ var a=e.target.closest&&e.target.closest("a[data-close],a[data-scroll]"); if(!a) return;
  if(a.hasAttribute("data-close")){ var d=$("#detail"); if(d.open){ if(d.close) d.close(); else d.removeAttribute("open"); } }
  if(a.hasAttribute("data-scroll")){ e.preventDefault(); var t=document.getElementById(a.getAttribute("data-scroll")); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); } });
window.addEventListener("hashchange",route);
// install prompt (Android)
window.addEventListener("beforeinstallprompt",function(e){ e.preventDefault(); deferred=e; var bi=$("#btn-install"); if(bi) bi.hidden=false; });
document.addEventListener("click",function(e){ var b=e.target.closest&&e.target.closest("#btn-install"); if(!b||!deferred) return; deferred.prompt(); deferred=null; b.hidden=true; });
window.addEventListener("appinstalled",function(){ GC.ev("app-instalada","App instalada (Android)"); });
function start(){ applyStatic(); renderStatic(); route();
  var qs=new URLSearchParams(location.search); if(qs.get("q")){ qEl.value=qs.get("q"); doSearch(); } if(qs.get("code")) onBarcode(qs.get("code")); }
var qs0=new URLSearchParams(location.search); if(qs0.get("lang")==="en"||qs0.get("lang")==="es"){ LANG=qs0.get("lang"); try{ localStorage.setItem("jadash-lang",LANG); }catch(e){} }
if(LANG==="en"){ loadEN().then(start,function(){ LANG="es"; start(); }); } else start();
if("serviceWorker" in navigator && location.protocol==="https:"){ navigator.serviceWorker.register("sw.js").catch(function(){}); }
window.__jadash={search:search,matchText:matchText,onBarcode:onBarcode,showOcr:showOcr,setLang:setLang,lang:function(){return LANG}};
})();
