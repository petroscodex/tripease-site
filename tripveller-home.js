/* Tripveller home: hero mode tiles + highlights ticker.
   Highlights: edit /data/highlights.json to add headlines; no redesign needed.
   Crossfade every 5 s for hero and for multi-item ticker; static with reduced motion. */
(function(){
  var hero=document.querySelector(".tv-hero");
  if(hero){
    var slides=hero.querySelectorAll(".tv-slide"), tiles=hero.querySelectorAll(".tv-tile"), modes=["air","land","ferry"], i=0, t=null;
    function show(m){ i=modes.indexOf(m);
      slides.forEach(function(s){s.classList.toggle("on",s.getAttribute("data-mode")===m);});
      tiles.forEach(function(b){var on=b.getAttribute("data-mode")===m;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");}); }
    tiles.forEach(function(b){b.addEventListener("click",function(){ if(t){clearInterval(t);t=null;} show(b.getAttribute("data-mode")); });});
    show("air");
    if(!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)){
      t=setInterval(function(){ show(modes[(i+1)%modes.length]); },5000);
    }
  }

  var root=document.querySelector(".tv-highlights");
  if(!root) return;
  var wrap=root.querySelector(".wrap");
  var src=root.getAttribute("data-highlights-src")||"/data/highlights.json";
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var day=new Date(); day.setHours(0,0,0,0);

  function parseDay(s){
    if(!s) return null;
    var p=String(s).split("-");
    if(p.length!==3) return null;
    return new Date(+p[0], +p[1]-1, +p[2]);
  }
  function active(items){
    return (items||[]).filter(function(it){
      var a=parseDay(it.starts), b=parseDay(it.ends);
      if(a && day < a) return false;
      if(b && day > b) return false;
      return !!(it.title);
    });
  }
  function esc(s){
    return String(s==null?"":s)
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;");
  }
  function renderItem(it){
    var tone=it.tone==="warn"?"warn":"note";
    var kicker=esc(it.kicker||"Travel note");
    var title=esc(it.title);
    var sum=esc(it.summary||"");
    var href=esc(it.href||"");
    var label=esc(it.hrefLabel||"Official source");
    var link=href?('<p class="tv-hl-links"><a class="tv-hl-link" href="'+href+'" rel="noopener">'+label+' <span aria-hidden="true">↗</span></a></p>'):"";
    return '<div class="tv-hl" data-tone="'+tone+'" data-id="'+esc(it.id||'')+'">'
      +'<p class="tv-hl-kicker">Travel note · '+kicker+'</p>'
      +'<p class="tv-hl-title">'+title+'</p>'
      +(sum?'<p class="tv-hl-sum">'+sum+'</p>':'')
      +link
      +'</div>';
  }
  function mount(items){
    if(!items.length){ root.hidden=true; root.setAttribute("data-count","0"); return; }
    root.hidden=false;
    root.setAttribute("data-count", String(items.length));
    // A translated page already holds this one note in its own language: keep it.
    var own=root.querySelector(".tv-hl");
    var lang=(document.documentElement.lang||"en").toLowerCase();
    if(lang.indexOf("en")!==0 && items.length===1 && own &&
       own.getAttribute("data-id")===items[0].id){ return; }
    var idx=0;
    var timer=null;
    function paint(n, animate){
      idx=n;
      var html=renderItem(items[idx]);
      if(items.length>1){
        html += '<div class="tv-hl-nav" role="tablist" aria-label="Highlight headlines">';
        for(var d=0;d<items.length;d++){
          html += '<button type="button" class="tv-hl-dot" role="tab" aria-label="Highlight '+(d+1)+'" aria-current="'+(d===idx?"true":"false")+'" data-i="'+d+'"></button>';
        }
        html += '</div>';
      }
      if(animate && !reduce){
        var cur=wrap.querySelector(".tv-hl");
        if(cur) cur.classList.add("is-swap");
        window.setTimeout(function(){ wrap.innerHTML=html; bindDots(); }, 180);
      } else {
        wrap.innerHTML=html; bindDots();
      }
    }
    function bindDots(){
      wrap.querySelectorAll(".tv-hl-dot").forEach(function(btn){
        btn.addEventListener("click", function(){
          if(timer){ clearInterval(timer); timer=null; }
          paint(+btn.getAttribute("data-i"), true);
        });
      });
    }
    paint(0, false);
    if(items.length>1 && !reduce){
      timer=setInterval(function(){ paint((idx+1)%items.length, true); }, 8000);
    }
  }

  fetch(src, { credentials:"same-origin" })
    .then(function(r){ if(!r.ok) throw new Error("highlights "+r.status); return r.json(); })
    .then(function(data){ mount(active(data && data.items)); })
    .catch(function(){ /* keep the static first-page fallback already in the HTML */ });
})();
