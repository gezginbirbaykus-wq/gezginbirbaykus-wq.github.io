/**
 * accordion.js — index.html accordion + arama mantığı
 * Harita modülleri lazy olarak yüklenir (ilk açılışta).
 * 
 * REFACTORED: Clean Architecture - Container kullanıyor
 */
import { getContainer } from './infrastructure/DIContainer.js';
import { initTheme } from './theme.js';
import { guvenliUrl } from './utils/url.js';

initTheme();

const container = getContainer();
const root = document.getElementById('accordion-root');

async function yukle() {
  try {
    // Use Case'ler ile veri çek
    const [ulkelerEntities, illerEntities, ilcelerEntities] = await Promise.all([
      container.ulke.getAll().execute(),
      container.il.getAll().execute(),
      container.ilce.getAll().execute(),
    ]);

    // Entity'leri plain object'e çevir
    const ulkeler = ulkelerEntities.map(e => ({
      id: e.id,
      ad: e.ad,
      fotograf: e.fotograf,
      kod: e.kod || null
    }));

    const iller = illerEntities.map(e => ({
      id: e.id,
      ad: e.ad,
      ulkeId: e.ulkeId,
      plaka: e.plaka,
      fotograf: e.fotograf
    }));

    const ilceler = ilcelerEntities.map(e => ({
      id: e.id,
      ad: e.ad,
      ilId: e.ilId,
      fotograf: e.fotograf
    }));

    if (!ulkeler.length) {
      root.innerHTML = `<div class="empty-state"><div class="owl-icon">🦉</div><p>Henüz içerik eklenmemiş.</p></div>`;
      return;
    }

    // Sırala — Türkiye önce
    ulkeler.sort((a, b) => {
      const aTr = a.ad.replace(/^\W+/, '').toLowerCase().startsWith('türkiye');
      const bTr = b.ad.replace(/^\W+/, '').toLowerCase().startsWith('türkiye');
      if (aTr && !bTr) return -1;
      if (!aTr && bTr) return 1;
      return a.ad.localeCompare(b.ad, 'tr');
    });
    iller.sort((a, b)   => a.ad.localeCompare(b.ad, 'tr'));
    ilceler.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

    root.innerHTML = '';

    // ── Arama ────────────────────────────────────────────────────────────
    const aramaInput    = document.getElementById('arama-input');
    const aramaSonuclar = document.getElementById('arama-sonuclar');
    const aramaListe    = document.getElementById('arama-liste');
    const aramaBilgi    = document.getElementById('arama-bilgi');

    if (!aramaInput || !aramaSonuclar || !aramaListe || !aramaBilgi) {
      console.warn('Arama elementleri bulunamadı');
    } else {
    const ulkeMap = new Map(ulkeler.map(u => [u.id, u]));
    const ilMap   = new Map(iller.map(i => [i.id, i]));

    let aramaTimer = null;

    aramaInput.addEventListener('input', () => {
      clearTimeout(aramaTimer);
      aramaTimer = setTimeout(() => {
        const q = aramaInput.value.trim().toLowerCase();
        if (!q) {
          aramaSonuclar.style.display = 'none';
          root.style.display = '';
          return;
        }
        root.style.display = 'none';
        aramaSonuclar.style.display = '';

        const sonuclar = [];

        ulkeler.forEach(ulke => {
          if (ulke.ad.toLowerCase().includes(q))
            sonuclar.push({ tip: 'ulke', ad: ulke.ad, href: `./ulke.html?id=${ulke.id}`, foto: ulke.fotograf, emoji: '🌍' });
        });

        iller.forEach(il => {
          if (il.ad.toLowerCase().includes(q)) {
            const ulke = ulkeMap.get(il.ulkeId);
            sonuclar.push({ tip: 'il', ad: il.ad, alt: ulke ? ulke.ad : '', href: `./il.html?id=${il.id}`, foto: il.fotograf, emoji: '🏙️', plaka: il.plaka });
          }
        });

        ilceler.forEach(ilce => {
          if (ilce.ad.toLowerCase().includes(q)) {
            const il   = ilMap.get(ilce.ilId);
            const ulke = il ? ulkeMap.get(il.ulkeId) : null;
            const yol  = [ulke?.ad, il?.ad].filter(Boolean).join(' › ');
            sonuclar.push({ tip: 'ilce', ad: ilce.ad, alt: yol, href: `./ilce.html?id=${ilce.id}`, foto: ilce.fotograf, emoji: '📍' });
          }
        });

        if (!sonuclar.length) {
          aramaBilgi.textContent = `"${aramaInput.value}" için sonuç bulunamadı.`;
          aramaListe.innerHTML = '';
          return;
        }
        aramaBilgi.textContent = `${sonuclar.length} sonuç bulundu`;
      aramaListe.innerHTML = '';
      sonuclar.forEach(s => {
        const a = document.createElement('a');
        a.href = s.href;
        a.className = 'arama-sonuc-item';

        const fotoDiv = document.createElement('div');
        fotoDiv.className = 'arama-foto';
        if (s.foto) {
          const img = document.createElement('img');
          img.src = guvenliUrl(s.foto); img.alt = s.ad;
          fotoDiv.appendChild(img);
        } else {
          fotoDiv.textContent = s.emoji;
        }

        const infoDiv = document.createElement('div');
        infoDiv.className = 'arama-info';
        const adEl = document.createElement('span');
        adEl.className = 'arama-ad'; adEl.textContent = s.ad;
        infoDiv.appendChild(adEl);
        if (s.alt) {
          const altEl = document.createElement('span');
          altEl.className = 'arama-alt'; altEl.textContent = s.alt;
          infoDiv.appendChild(altEl);
        }

        const tipEl = document.createElement('span');
        tipEl.className = `arama-tip arama-tip-${s.tip}`;
        tipEl.textContent = s.tip === 'ulke' ? 'Ülke' : s.tip === 'il' ? 'İl' : 'İlçe';

        a.appendChild(fotoDiv); a.appendChild(infoDiv); a.appendChild(tipEl);
        aramaListe.appendChild(a);
      });
      }, 150); // debounce
    }); // aramaInput event listener
    } // null kontrolü sonu

    // ── Accordion ────────────────────────────────────────────────────────
    ulkeler.forEach((ulke, ulkeIndex) => {
      const ulkeIller = iller.filter(i => i.ulkeId === ulke.id);
      const adNorm     = ulke.ad.replace(/^\W+/, '').toLowerCase()
                           .replace(/ı/g,'i').replace(/ğ/g,'g').replace(/ş/g,'s')
                           .replace(/ç/g,'c').replace(/ö/g,'o').replace(/ü/g,'u');
      const isTurkiye   = ulke.kod === 'TR'  || adNorm.startsWith('turkiye');
      const isSirbistan = ulke.kod === 'SRB' || ['sirbistan','srbija','serbia'].some(k => adNorm.includes(k));

      // Harita HTML bloğu
      let haritaHTML = '';
      if (isTurkiye) {
        haritaHTML = `
          <div class="akordeon-harita-wrap" id="tr-harita-wrap">
            <div class="harita-stats-grid">
              <div class="harita-stat"><div class="hs-renk" style="background:#1a7a3a;"></div><div><div class="hs-sayi" id="sayi-p5">—</div><div class="hs-etiket">Her Yer (5)</div></div></div>
              <div class="harita-stat"><div class="hs-renk" style="background:#4CAF50;"></div><div><div class="hs-sayi" id="sayi-p4">—</div><div class="hs-etiket">Çok Gezdim (4)</div></div></div>
              <div class="harita-stat"><div class="hs-renk" style="background:#8BC34A;"></div><div><div class="hs-sayi" id="sayi-p3">—</div><div class="hs-etiket">Orta (3)</div></div></div>
              <div class="harita-stat"><div class="hs-renk" style="background:#FFC107;"></div><div><div class="hs-sayi" id="sayi-p2">—</div><div class="hs-etiket">Az (2)</div></div></div>
              <div class="harita-stat"><div class="hs-renk" style="background:#FF7043;"></div><div><div class="hs-sayi" id="sayi-p1">—</div><div class="hs-etiket">Yoldan (1)</div></div></div>
              <div class="harita-stat"><div class="hs-renk gezilmedi"></div><div><div class="hs-sayi" id="sayi-toplam">—</div><div class="hs-etiket">Toplam İlçe</div></div></div>
            </div>
            <div class="harita-progress">
              <div class="hp-label">
                <span>Türkiye ilçelerini <strong id="progress-yuzde">0%</strong> oranında gezdim</span>
                <span id="progress-metin" class="hp-alt"></span>
              </div>
              <div class="hp-bar-bg">
                <div class="hp-bar" id="bar-p5" style="width:0%;background:#1a7a3a;"></div>
                <div class="hp-bar" id="bar-p4" style="width:0%;background:#4CAF50;"></div>
                <div class="hp-bar" id="bar-p3" style="width:0%;background:#8BC34A;"></div>
                <div class="hp-bar" id="bar-p2" style="width:0%;background:#FFC107;"></div>
                <div class="hp-bar" id="bar-p1" style="width:0%;background:#FF7043;"></div>
              </div>
            </div>
            <div id="h-yukle" style="display:flex;align-items:center;justify-content:center;height:460px;gap:12px;color:var(--brown-60);">
              <div class="spinner"></div><p>Harita yükleniyor...</p>
            </div>
            <div id="h-leaflet" style="display:none;height:460px;border-radius:16px;border:1px solid var(--border);overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.07);" role="region" aria-label="Türkiye ilçe haritası"></div>
          </div>`;
      } else if (isSirbistan) {
        haritaHTML = `
          <div class="akordeon-harita-wrap" id="srb-harita-wrap">
            <div class="harita-progress">
              <div class="hp-label">
                <span>Sırbistan belediyelerini <strong id="srb-progress-yuzde">0%</strong> oranında gezdim</span>
                <span id="srb-progress-metin" class="hp-alt"></span>
              </div>
              <div class="hp-bar-bg">
                <div class="hp-bar" id="srb-bar-p5" style="width:0%;background:#1a7a3a;"></div>
                <div class="hp-bar" id="srb-bar-p4" style="width:0%;background:#4CAF50;"></div>
                <div class="hp-bar" id="srb-bar-p3" style="width:0%;background:#8BC34A;"></div>
                <div class="hp-bar" id="srb-bar-p2" style="width:0%;background:#FFC107;"></div>
                <div class="hp-bar" id="srb-bar-p1" style="width:0%;background:#FF7043;"></div>
              </div>
            </div>
            <div id="srb-yukle" style="display:flex;align-items:center;justify-content:center;height:400px;gap:12px;color:var(--brown-60);">
              <div class="spinner"></div><p>Harita yükleniyor...</p>
            </div>
            <div id="srb-leaflet" style="display:none;height:400px;border-radius:16px;border:1px solid var(--border);overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.07);" role="region" aria-label="Sırbistan belediye haritası"></div>
          </div>`;
      }

      // İl + ilçe satırları — DOM API ile güvenli render
      const illerDiv = document.createElement('div');
      if (ulkeIller.length === 0) {
        illerDiv.innerHTML = '<p class="akordeon-bos">Henüz il eklenmemiş.</p>';
      } else {
        ulkeIller.forEach(il => {
          const ilIlceler = ilceler.filter(ilce => ilce.ilId === il.id);

          const ilEl = document.createElement('div');
          ilEl.className = 'akordeon-il';

          // İl butonu
          const ilBtn = document.createElement('button');
          ilBtn.className = 'akordeon-il-btn';
          ilBtn.setAttribute('aria-expanded', 'false');

          const ilSol = document.createElement('div');
          ilSol.className = 'akordeon-il-sol';

          const ilFoto = document.createElement('div');
          ilFoto.className = 'akordeon-foto akordeon-foto-sm';
          if (il.fotograf) {
            const img = document.createElement('img');
            img.src = il.fotograf; img.alt = il.ad;
            ilFoto.appendChild(img);
          } else { ilFoto.textContent = '🏙️'; }

          const ilAdEl = document.createElement('span');
          ilAdEl.className = 'akordeon-il-ad';
          ilAdEl.textContent = il.ad;

          ilSol.appendChild(ilFoto);
          ilSol.appendChild(ilAdEl);

          if (il.plaka) {
            const plakaEl = document.createElement('span');
            plakaEl.className = 'akordeon-plaka';
            plakaEl.textContent = il.plaka;
            ilSol.appendChild(plakaEl);
          }

          const okEl = document.createElement('span');
          okEl.className = 'akordeon-ok';
          okEl.textContent = '›';

          ilBtn.appendChild(ilSol);
          ilBtn.appendChild(okEl);

          // İlçeler div
          const ilcelerDiv = document.createElement('div');
          ilcelerDiv.className = 'akordeon-ilceler';
          ilcelerDiv.setAttribute('hidden', '');

          if (ilIlceler.length === 0) {
            ilcelerDiv.innerHTML = '<p class="akordeon-bos">Henüz ilçe eklenmemiş.</p>';
          } else {
            const grid = document.createElement('div');
            grid.className = 'story-grid akordeon-story';
            ilIlceler.forEach(ilce => {
              const a = document.createElement('a');
              a.href = `./ilce.html?id=${encodeURIComponent(ilce.id)}`;
              a.className = 'story-card';

              const ring = document.createElement('div');
              ring.className = 'story-ring';
              const inner = document.createElement('div');
              inner.className = 'story-inner';
              if (ilce.fotograf) {
                const img = document.createElement('img');
                img.src = ilce.fotograf; img.alt = ilce.ad;
                inner.appendChild(img);
              } else { inner.textContent = '📍'; }
              ring.appendChild(inner);

              const nameEl = document.createElement('span');
              nameEl.className = 'story-name';
              nameEl.textContent = ilce.ad;

              a.appendChild(ring);
              a.appendChild(nameEl);
              grid.appendChild(a);
            });
            ilcelerDiv.appendChild(grid);
          }

          ilEl.appendChild(ilBtn);
          ilEl.appendChild(ilcelerDiv);
          illerDiv.appendChild(ilEl);
        });
      }

      const ulkeEl = document.createElement('div');
      ulkeEl.className = 'akordeon-ulke';

      // Ülke butonu
      const ulkeBtn2 = document.createElement('button');
      ulkeBtn2.className = 'akordeon-ulke-btn';
      ulkeBtn2.setAttribute('aria-expanded', 'false');

      const ulkeSol = document.createElement('div');
      ulkeSol.className = 'akordeon-ulke-sol';

      const ulkeFoto = document.createElement('div');
      ulkeFoto.className = 'akordeon-foto';
      if (ulke.fotograf) {
        const img = document.createElement('img');
        img.src = ulke.fotograf; img.alt = ulke.ad;
        ulkeFoto.appendChild(img);
      } else { ulkeFoto.textContent = '🌍'; }

      const ulkeAdEl = document.createElement('span');
      ulkeAdEl.className = 'akordeon-ulke-ad';
      ulkeAdEl.textContent = ulke.ad;

      const ulkeOk = document.createElement('span');
      ulkeOk.className = 'akordeon-ok';
      ulkeOk.textContent = '›';

      ulkeSol.appendChild(ulkeFoto);
      ulkeSol.appendChild(ulkeAdEl);
      ulkeBtn2.appendChild(ulkeSol);
      ulkeBtn2.appendChild(ulkeOk);

      const ulkeIllerDiv2 = document.createElement('div');
      ulkeIllerDiv2.className = 'akordeon-iller';
      ulkeIllerDiv2.setAttribute('hidden', '');

      if (haritaHTML) {
        const haritaWrap = document.createElement('div');
        haritaWrap.innerHTML = haritaHTML;
        ulkeIllerDiv2.appendChild(haritaWrap.firstElementChild);
      }
      ulkeIllerDiv2.appendChild(illerDiv);

      ulkeEl.appendChild(ulkeBtn2);
      ulkeEl.appendChild(ulkeIllerDiv2);
      root.appendChild(ulkeEl);

      const ulkeBtn      = ulkeBtn2;
      const ulkeIllerDiv = ulkeIllerDiv2;

      // Türkiye (ilk sırada) varsayılan açık
      let haritaYuklendi = false;

      const acHarita = () => {
        if (!haritaYuklendi) {
          haritaYuklendi = true;
          if (isTurkiye) {
            import('./harita-tr.js').then(m => m.haritaTrYukle()).catch(err => console.error('TR harita yüklenemedi:', err));
          } else if (isSirbistan) {
            import('./harita-srb.js').then(m => m.haritaSrbYukle()).catch(err => console.error('SRB harita yüklenemedi:', err));
          }
        } else {
          if (isTurkiye  && window._trHarita)  window._trHarita.invalidateSize();
          if (isSirbistan && window._srbHarita) window._srbHarita.invalidateSize();
        }
      };

      if (ulkeIndex === 0) {
        ulkeBtn.setAttribute('aria-expanded', 'true');
        ulkeBtn.classList.add('acik');
        ulkeIllerDiv.removeAttribute('hidden');
        // Türkiye haritasını hemen yükle (eager load)
        // Rendering engine'in layout yapmasını bekle
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', acHarita, { once: true });
        } else {
          setTimeout(acHarita, 0);
        }
      }

      ulkeBtn.addEventListener('click', () => {
        const acik = ulkeBtn.getAttribute('aria-expanded') === 'true';
        ulkeBtn.setAttribute('aria-expanded', String(!acik));
        ulkeBtn.classList.toggle('acik', !acik);
        if (acik) {
          ulkeIllerDiv.setAttribute('hidden', '');
        } else {
          ulkeIllerDiv.removeAttribute('hidden');
          setTimeout(acHarita, 50);
        }
      });

      // İl toggle'ları
      ulkeEl.querySelectorAll('.akordeon-il-btn').forEach(ilBtn => {
        const ilceDiv = ilBtn.nextElementSibling;
        ilBtn.addEventListener('click', () => {
          const acik = ilBtn.getAttribute('aria-expanded') === 'true';
          ilBtn.setAttribute('aria-expanded', String(!acik));
          ilBtn.classList.toggle('acik', !acik);
          if (acik) ilceDiv.setAttribute('hidden', '');
          else       ilceDiv.removeAttribute('hidden');
        });
      });
    });

  } catch (err) {
    root.innerHTML = `<div class="empty-state"><p>Bir hata oluştu. Lütfen sayfayı yenileyin.</p></div>`;
    console.error(err);
  }
}

yukle();
