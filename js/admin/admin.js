/**
 * admin/admin.js — Admin paneli ana orchestrator
 *
 * Sorumlulukları:
 *   1. Auth akışını yönetir (giriş/çıkış)
 *   2. Tüm UI modüllerini başlatır ve aralarındaki veri akışını kurar
 *   3. Tab geçişlerini yönetir
 *   4. Harita sekmesini lazy yükler
 */
import { initTheme }         from '../theme.js';
import { authDinle, girisYap, cikisYap } from './auth.js';
import {
  kirpmaKapat,
  kirpmaOranSec,
  kirpmaUygula,
} from './upload.js';
import { editorBagla, editorToggle, editorFotoEkle, editorTemizle } from './editor.js';
import { ulkeleriYukle, getUlkeler, ulkeFormBagla }                 from './ui-ulke.js';
import { illeriYukle,  getIller,  ilFormBagla, ilSelectleriniDoldur, ilListesiniGuncelle } from './ui-il.js';
import {
  ilceleriYukle, getIlceler,
  ilceFormBagla, ilceSelectleriniDoldur, ilceListesiniGuncelle,
  ilceDuzenleIlSelectDoldur,
} from './ui-ilce.js';
import { adminTrHaritaYukle }  from './ui-harita-tr.js';
import { adminSrbHaritaYukle } from './ui-harita-srb.js';

// ── Tema ──────────────────────────────────────────────────────────────────
initTheme();

// ── Kırpma & editör fonksiyonlarını global yap (HTML onclick'leri için) ──
window.kirpmaKapat   = kirpmaKapat;
window.kirpmaOranSec = kirpmaOranSec;
window.kirpmaUygula  = kirpmaUygula;
window.editorToggle  = editorToggle;
window.editorFotoEkle = editorFotoEkle;
window.editorTemizle = editorTemizle;

// ── Auth ──────────────────────────────────────────────────────────────────
authDinle(
  () => {
    document.getElementById('login-ekran').style.display = 'none';
    document.getElementById('admin-panel').style.display = '';
    _baslat();
  },
  () => {
    document.getElementById('login-ekran').style.display = '';
    document.getElementById('admin-panel').style.display = 'none';
  }
);

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const alertEl = document.getElementById('login-alert');
  alertEl.innerHTML = '';
  try {
    await girisYap(
      document.getElementById('email').value,
      document.getElementById('sifre').value
    );
  } catch {
    alertEl.innerHTML = '<div class="alert alert-error">Hatalı e-posta veya şifre.</div>';
  }
});

document.getElementById('cikis-btn').addEventListener('click', () => cikisYap());

// ── Tabs ──────────────────────────────────────────────────────────────────
let trHaritaYuklendi  = false;
let srbHaritaYuklendi = false;

document.querySelectorAll('.admin-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');

    if (btn.dataset.tab === 'harita' && !trHaritaYuklendi) {
      trHaritaYuklendi = true;
      setTimeout(() => adminTrHaritaYukle(), 50);
    }
  });
});

// Harita ülke geçiş butonları
window.haritaUlkeSec = function (ulke) {
  document.getElementById('harita-panel-tr').style.display  = ulke === 'tr'  ? '' : 'none';
  document.getElementById('harita-panel-srb').style.display = ulke === 'srb' ? '' : 'none';
  document.getElementById('harita-ulke-tr').className  = 'btn btn-sm harita-ulke-btn' + (ulke === 'tr'  ? ' btn-primary'   : ' btn-secondary');
  document.getElementById('harita-ulke-srb').className = 'btn btn-sm harita-ulke-btn' + (ulke === 'srb' ? ' btn-primary'   : ' btn-secondary');

  if (ulke === 'srb' && !srbHaritaYuklendi) {
    srbHaritaYuklendi = true;
    setTimeout(() => adminSrbHaritaYukle(), 50);
  }
};

// ── Upload önizleme butonları (data-kirp / data-kaldir-*) ────────────────
// admin.html'deki "✂️ Düzenle" ve "✕" butonları onclick yerine data attribute
// kullanır; event delegation ile burada bağlanır.
document.addEventListener('click', e => {
  // Kırpma butonu
  const kirpBtn = e.target.closest('[data-kirp]');
  if (kirpBtn) {
    const prefix = kirpBtn.dataset.kirp;
    // prefix → img id ve hidden id eşlemesi
    const MAP = {
      'ulke-story': { img: 'ulke-story-img', hidden: 'ulke-fotograf',       oran: 1       },
      'il-story':   { img: 'il-story-img',   hidden: 'il-fotograf',         oran: 1       },
      'story':      { img: 'story-fotograf-img', hidden: 'ilce-fotograf',    oran: 1       },
      'kapak':      { img: 'kapak-fotograf-img', hidden: 'ilce-kapak-fotograf', oran: 16/9 },
    };
    const m = MAP[prefix];
    if (m) {
      const src = document.getElementById(m.img)?.src;
      if (src) {
        import('./upload.js').then(({ kirpmaAc }) =>
          kirpmaAc(src, m.oran, url => {
            document.getElementById(m.hidden).value = url;
            document.getElementById(m.img).src = url;
          })
        );
      }
    }
    return;
  }

  // Kaldır butonu
  const kaldirBtn = e.target.closest('[data-kaldir-prefix]');
  if (kaldirBtn) {
    const prefix   = kaldirBtn.dataset.kaldirPrefix;
    const hiddenId = kaldirBtn.dataset.kaldirHidden;
    // prefix: 'ulke-story', 'il-story', 'story-fotograf', 'kapak-fotograf'
    const inputId   = prefix + '-dosya';
    const imgId     = prefix + '-img';
    const previewId = prefix + '-preview';
    // upload-area id için: prefix'in son kelimesine göre bul
    const areaId    = prefix.endsWith('story')  ? prefix + '-upload-area'
                    : prefix === 'story-fotograf' ? 'story-upload-area'
                    : prefix === 'kapak-fotograf' ? 'kapak-upload-area'
                    : prefix + '-upload-area';
    import('./upload.js').then(({ fotoKaldir }) =>
      fotoKaldir(inputId, imgId, previewId, areaId, hiddenId)
    );
  }
});

// ── Başlat ────────────────────────────────────────────────────────────────
async function _baslat() {
  editorBagla();

  await Promise.all([ulkeleriYukle(), illeriYukle(), ilceleriYukle()]);

  // Select'leri doldur
  _selectleriDoldur();

  // Form bağlantıları
  ulkeFormBagla(_selectleriDoldur);
  ilFormBagla(getUlkeler, _selectleriDoldur);
  ilceFormBagla(getIller, getUlkeler, _selectleriDoldur);

  // Liste render (ülke bilgisiyle)
  ilListesiniGuncelle(getUlkeler());
  ilceListesiniGuncelle(getIller());

  // ilce.js'teki "düzenle" butonu tıklandığında il seçimini doldur
  _ilceDuzenleKoprugKur();
}

function _selectleriDoldur() {
  ilSelectleriniDoldur(getUlkeler());
  ilceSelectleriniDoldur(getUlkeler(), getIller());
}

/** ui-ilce'deki duzenle() çağrısı hidden input üzerinden tetikler;
 *  burada parent olarak il bilgisini tamamlarız. */
function _ilceDuzenleKoprugKur() {
  // ui-ilce.js _duzenle() fonksiyonu hidden input'a ilId yazar,
  // biz burada MutationObserver ile değişimi yakalayıp il seçimini doldururuz.
  const hiddenEl = document.getElementById('_ilce-duzenle-il-id');
  if (!hiddenEl) return;

  const observer = new MutationObserver(() => {
    const ilId = hiddenEl.value;
    if (!ilId) return;
    const il = getIller().find(i => i.id === ilId);
    if (!il) return;
    ilceDuzenleIlSelectDoldur(il.ulkeId, ilId, getIller());
    hiddenEl.value = ''; // işlendi, sıfırla
  });
  observer.observe(hiddenEl, { attributes: true, attributeFilter: ['value'] });

  // value değişimi attribute değil property olduğu için input event de dinle
  hiddenEl.addEventListener('change', () => {
    const ilId = hiddenEl.value;
    if (!ilId) return;
    const il = getIller().find(i => i.id === ilId);
    if (!il) return;
    ilceDuzenleIlSelectDoldur(il.ulkeId, ilId, getIller());
    hiddenEl.value = '';
  });
}
