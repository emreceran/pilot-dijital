// Dijital Görünürlük Paketi: ek hizmet seçimi → aylık / tek seferlik / ilk ödeme hesabı + Netlify formu (gorunurluk-talebi).
// Tutarlar .kalem öğelerinin data-a (aylık) ve data-t (tek seferlik) özniteliklerinde; metinler #metin içinde (çeviri betiği çevirir).
(function () {
  var fm = document.getElementById('paketForm');
  if (!fm) return;
  var dil = document.documentElement.lang || 'tr';
  function $(id) { return document.getElementById(id); }
  function T(k) { var e = document.querySelector('#metin [data-k="' + k + '"]'); return e ? e.textContent.trim() : k; }
  // Türkçe sayfada ₺, çevrilmiş sayfalarda $ (#metin para = USD); tutarlar data-a/-t (₺) ya da data-au/-tu ($)
  var USD = T('para') === 'USD';
  var AYLIK = +$('ozet').dataset[USD ? 'aylikUsd' : 'aylik'];
  function A(k) { return +(USD ? k.dataset.au : k.dataset.a) || 0; }
  function Tt(k) { return +(USD ? k.dataset.tu : k.dataset.t) || 0; }
  function olay(ad, veri) { try { if (window.umami) umami.track(ad, veri); } catch (e) {} }
  // $ yazımı çevirilerdeki sabit metinle aynı: en/sq "$195", diğerleri "195 $"; Arapçada da Latin rakam
  var bicim;
  try { bicim = new Intl.NumberFormat(USD ? (dil === 'ar' ? 'en' : dil) : 'tr-TR', { maximumFractionDigits: 0 }); }
  catch (e) { bicim = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }); }
  var once = /^(en|sq)/.test(dil);
  function tl(n) { var s = bicim.format(n); return USD ? (once ? '$' + s : s + '\u00a0$') : s + ' ₺'; }
  function ad(k) { var b = k.querySelector('.k-ad b'); return b ? b.textContent.trim() : ''; }

  var kalemler = [].slice.call(document.querySelectorAll('.paket .kalem'));
  var son = { aylik: AYLIK, tek: 0, ilk: AYLIK, liste: [], yillik: false };
  var dokundu = false;

  function hesapla() {
    var aylik = AYLIK, tek = 0, liste = [];
    kalemler.forEach(function (k) {
      var a = A(k), t = Tt(k), n = 0;
      var sel = k.querySelector('select'), inp = k.querySelector('input');
      if (sel) n = +sel.value || 0;
      else if (inp && inp.checked) n = 1;
      k.classList.toggle('secili', n > 0 && (a > 0 || t > 0));
      if (!n || (!a && !t)) return;
      aylik += a * n; tek += t * n;
      var p = [];
      if (t) p.push(tl(t * n));
      if (a) p.push('+' + tl(a * n) + ' / ' + T('ay'));
      liste.push({ ad: ad(k) + (sel ? ' × ' + n : ''), fiyat: p.join(' · ') });
    });
    var yillik = document.querySelector('input[name="odeme-tur"]:checked').value === 'yillik';
    var ilk = (yillik ? aylik * 10 : aylik) + tek;
    son = { aylik: aylik, tek: tek, ilk: ilk, liste: liste, yillik: yillik };

    $('tAylik').textContent = tl(aylik);
    $('tTek').textContent = tl(tek);
    $('tIlk').textContent = tl(ilk);
    $('tKdv').textContent = USD ? '' : '(' + tl(Math.round(ilk * 1.2)) + ' ' + T('kdv-dahil') + ')';
    $('mAylik').textContent = tl(aylik);
    $('mTek').textContent = tl(tek);
    var ul = $('secilen');
    ul.innerHTML = '';
    var temel = document.createElement('li');
    temel.innerHTML = '<span></span><span></span>';
    temel.firstChild.textContent = T('temel');
    temel.lastChild.textContent = tl(AYLIK) + ' / ' + T('ay');
    ul.appendChild(temel);
    liste.forEach(function (s) {
      var li = document.createElement('li');
      li.innerHTML = '<span></span><span></span>';
      li.firstChild.textContent = s.ad;
      li.lastChild.textContent = s.fiyat;
      ul.appendChild(li);
    });
  }

  // satır fiyatlarını para birimine göre yaz (sayfadaki metin yalnız arama motorları ve betiksiz görünüm için)
  kalemler.forEach(function (k) {
    var a = A(k), t = Tt(k), f = k.querySelector('.k-fiyat');
    if (!f || (!a && !t)) return;
    f.innerHTML = '';
    if (t) { var s1 = document.createElement('span'); s1.className = 'kf'; s1.textContent = tl(t) + ' ' + T('tek-sefer'); f.appendChild(s1); }
    if (a) { var s2 = document.createElement('span'); s2.className = 'kf'; s2.textContent = '+' + tl(a) + ' / ' + T('ay'); f.appendChild(s2); }
  });
  ['mAylik', 'tAylik', 'tIlk'].forEach(function (id) { $(id).textContent = tl(AYLIK); });

  document.querySelector('.paket').addEventListener('change', function (e) {
    if (!e.target.closest('.kalem, .odeme-secim')) return;
    if (!dokundu) { dokundu = true; olay('paket-secim-basladi'); }
    hesapla();
  });

  function durum(m, s) { var d = $('gpDurum'); d.textContent = m || ''; d.className = 'form-durum ' + (s || ''); }
  function gecerli() {
    var eksik = false;
    fm.querySelectorAll('[required]').forEach(function (i) {
      var bos = i.type === 'checkbox' ? !i.checked : !i.value.trim();
      var kap = i.closest('.girdi, .onay');
      if (kap) kap.classList.toggle('hatali', bos);
      if (bos) eksik = true;
    });
    if (eksik) { durum(T(!fm.elements.izin.checked && fm.elements.eposta.value ? 'izin' : 'eksik'), 'err'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fm.elements.eposta.value.trim())) { durum(T('eposta'), 'err'); return false; }
    return true;
  }

  var basladi = false;
  fm.addEventListener('input', function () { if (!basladi) { basladi = true; olay('paket-formu-basladi'); } });
  fm.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fm.elements;
    if (el.website.value) return;
    if (!gecerli()) return;
    var g = fm.querySelector('[name="g-recaptcha-response"]');
    if (g && !g.value) { durum(T('robot'), 'err'); return; }
    hesapla();
    el.secimler.value = [T('temel') + ': ' + tl(AYLIK) + ' / ' + T('ay')].concat(son.liste.map(function (s) { return s.ad + ': ' + s.fiyat; })).join('\n');
    el.aylik.value = tl(son.aylik);
    el.tek_seferlik.value = tl(son.tek);
    el.ilk_odeme.value = tl(son.ilk);
    el.odeme.value = T(son.yillik ? 'yillik-odeme' : 'aylik-odeme');
    el.dil.value = dil; el.sayfa.value = location.pathname;
    var b = $('gpGonder'), eski = b.textContent;
    b.disabled = true; b.textContent = T('gonder');
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                 body: new URLSearchParams(new FormData(fm)).toString() })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        olay('lead-gorunurluk-paketi', { aylik: son.aylik, tek: son.tek });
        fm.hidden = true; $('paketTamam').hidden = false;
        $('paketTamam').scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function () {
        b.disabled = false; b.textContent = eski; durum(T('hata'), 'err');
        try { if (window.grecaptcha) grecaptcha.reset(); } catch (x) {}
      });
  });
  hesapla();
})();
