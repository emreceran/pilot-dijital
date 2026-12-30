/* telefon menüsü + formları CRM servisine yönlendiren köprü (sayfalardaki form kodu değişmez) */
(function(){
  var S='https://form.155-117-43-218.sslip.io/konyaz/form', f=window.fetch.bind(window);
  window.fetch=function(u,o){
    if(!((u==='/'||u==='/api/lead')&&o&&o.method==='POST')) return f(u,o);
    var d={},b=o.body;
    if(typeof b==='string'&&b.charAt(0)==='{') d=JSON.parse(b); else new URLSearchParams(b).forEach(function(v,k){d[k]=d[k]?d[k]+', '+v:v;});
    var ad=d['form-name']||'contact', not='PİLOT DİJİTAL SİTESİNDEN GELDİ';
    d.dil=(document.documentElement.lang||'tr').replace('sr-Latn-ME','me').slice(0,2);
    d.sayfa=location.pathname;
    if(ad==='gorunurluk-talebi'){           /* servis bu formu tanımıyor → iletişim formu olarak, bütün alanlarıyla */
      var m=not+' — DİJİTAL GÖRÜNÜRLÜK PAKETİ TALEBİ\n';
      Object.keys(d).forEach(function(k){ if(d[k]&&!/^(form-name|website|g-recaptcha-response|dil|sayfa)$/.test(k)) m+='\n'+k+': '+d[k]; });
      d={'form-name':'contact',website:d.website||'',name:d.ad||d.name||'',email:d.eposta||d.email||'',phone:d.telefon||d.phone||'',company:d.firma||d.company||'',izin:d.izin||'',dil:d.dil,sayfa:d.sayfa,message:m.slice(0,3900)};
    }else if(ad==='contact'){ d['form-name']=ad; d.message=d.message?not+'\n\n'+d.message:''; }
    else d.not=not+(d.not?'\n\n'+d.not:'');
    return f(S,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
  };
  document.addEventListener('DOMContentLoaded',function(){
    var h=document.getElementById('hdr'), b=h&&h.querySelector('.pd-menu'); if(!b) return;
    function ac(v){h.classList.toggle('acik',v);b.setAttribute('aria-expanded',v);}
    b.addEventListener('click',function(){ac(!h.classList.contains('acik'));});
    h.querySelectorAll('.nav-links a').forEach(function(a){a.addEventListener('click',function(){ac(false);});});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')ac(false);});
  });
})();
