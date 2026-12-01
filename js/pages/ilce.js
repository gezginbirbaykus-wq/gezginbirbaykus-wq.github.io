/**
 * pages/ilce.js — ilce.html sayfa mantığı
 * 
 * REFACTORED: Clean Architecture - Container kullanıyor
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.es.mjs';
import { initTheme } from '../theme.js';

initTheme();

const container = getContainer();
const params  = new URLSearchParams(window.location.search);
const ilceId  = params.get('id');

async function yukle() {
  if (!ilceId) { window.location.href = './index.html'; return; }

  try {
    // Use Case ile ilçe getir
    const ilceEntity = await container.ilce.getById().execute(ilceId);
    if (!ilceEntity) { window.location.href = './index.html'; return; }

  // Entity'yi plain object'e çevir
  const ilce = {
    id: ilceEntity.id,
    ad: ilceEntity.ad,
    ilId: ilceEntity.ilId,
    fotograf: ilceEntity.fotograf,
    kapakFotograf: ilceEntity.kapakFotograf,
    aciklama: ilceEntity.aciklama,
    icerikFotolar: ilceEntity.icerikFotolar || [],
    haritaEmbed: ilceEntity.haritaEmbed,
    instagram: ilceEntity.instagram
  };

  const icerikFotolar = ilce.icerikFotolar || [];

  document.title = `${ilce.ad} Gezilecek Yerler — Gezginbirbaykus`;
  document.getElementById('bc-ilce').textContent = ilce.ad;

  // Meta description
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    document.head.appendChild(metaDesc);
  }
  const aciklamaKisa = (ilce.aciklama || '').replace(/<[^>]*>/g, '').substring(0, 155);
  metaDesc.content = aciklamaKisa || `${ilce.ad} gezilecek yerler, ilçe rehberi ve tanıtımı.`;

  // OG etiketleri
  _ogAyarla('og:title',       `${ilce.ad} Gezilecek Yerler | Gezginbirbaykus`);
  _ogAyarla('og:description', aciklamaKisa || `${ilce.ad} gezilecek yerler, ilçe rehberi.`);
  if (ilce.kapakFotograf)   _ogAyarla('og:image', ilce.kapakFotograf);
  else if (ilce.fotograf)  _ogAyarla('og:image', ilce.fotograf);

  // Hero
  if (ilce.kapakFotograf) {
    document.getElementById('ilce-kapak-foto').src   = ilce.kapakFotograf;
    document.getElementById('ilce-kapak-foto').alt   = ilce.ad;
    document.getElementById('ilce-ad').textContent   = ilce.ad;
    document.getElementById('ilce-kapak').style.display        = '';
    document.getElementById('ilce-hero-no-foto').style.display = 'none';
  } else {
    document.getElementById('ilce-ad-yedek').textContent          = ilce.ad;
    document.getElementById('ilce-kapak').style.display           = 'none';
    document.getElementById('ilce-hero-no-foto').style.display    = '';
  }
  document.getElementById('ilce-hero').style.display   = '';
  document.getElementById('ilce-icerik').style.display = '';
  document.getElementById('yukleniyor').style.display  = 'none';

  // Tanıtım yazısı — HTML içerik + [foto:N] desteği
  const aciklamaEl = document.getElementById('ilce-aciklama');
  aciklamaEl.innerHTML = '';
  const parcalar = (ilce.aciklama || '').split(/(\[foto:\d+\])/g);
  parcalar.forEach(parca => {
    const fotoMatch = parca.match(/^\[foto:(\d+)\]$/);
    if (fotoMatch) {
      const idx = parseInt(fotoMatch[1]) - 1;
      if (icerikFotolar[idx]) {
        const wrapper = document.createElement('div');
        wrapper.className = 'icerik-foto-wrapper';
        const img = document.createElement('img');
        img.src       = icerikFotolar[idx];
        img.alt       = `Fotoğraf ${idx + 1}`;
        img.className = 'icerik-foto';
        img.loading   = 'lazy';
        wrapper.appendChild(img);
        aciklamaEl.appendChild(wrapper);
      }
    } else if (parca) {
      const div = document.createElement('div');
      div.className = 'ilce-description';
      div.innerHTML = DOMPurify.sanitize(parca);
      aciklamaEl.appendChild(div);
    }
  });

  // Breadcrumb + başlık zenginleştirme — İl (Use Case ile)
  if (ilce.ilId) {
    const ilEntity = await container.il.getById().execute(ilce.ilId);
    if (ilEntity) {
      const il = {
        id: ilEntity.id,
        ad: ilEntity.ad,
        ulkeId: ilEntity.ulkeId
      };
      
      const ilLink = document.getElementById('bc-il-link');
      ilLink.textContent = il.ad;
      ilLink.href        = `./il.html?id=${ilce.ilId}`;
      document.getElementById('ilce-il-adi').textContent      = il.ad;
      document.getElementById('ilce-il-adi-yedek').textContent = il.ad;
      document.title = `${ilce.ad} Gezilecek Yerler | ${il.ad} | Gezginbirbaykus`;

      // Ülke breadcrumb (Use Case ile)
      if (il.ulkeId) {
        const ulkeEntity = await container.ulke.getById().execute(il.ulkeId);
        if (ulkeEntity) {
          const ulke = {
            id: ulkeEntity.id,
            ad: ulkeEntity.ad
          };
          
          const ulkeLink = document.getElementById('bc-ulke-link');
          ulkeLink.textContent = ulke.ad;
          ulkeLink.href        = `./ulke.html?id=${il.ulkeId}`;
          document.title = `${ilce.ad} Gezilecek Yerler | ${il.ad}, ${ulke.ad} | Gezginbirbaykus`;
          _ogAyarla('og:title',       `${ilce.ad} Gezilecek Yerler | ${il.ad}`);
          _ogAyarla('og:description', aciklamaKisa || `${ilce.ad} gezilecek yerler, ilçe rehberi.`);
        }
      }
    }
  }

  // Harita embed
  if (ilce.haritaEmbed) {
    const url = ilce.haritaEmbed.trim();
    // Sadece Google Maps embed URL'lerine izin ver
    const izinliDomain = /^https:\/\/(www\.)?google\.com\/maps\/embed/;
    if (izinliDomain.test(url)) {
      const haritaBolum   = document.getElementById('harita-bolum');
      const haritaWrapper = document.getElementById('harita-wrapper');
      const iframe = document.createElement('iframe');
      iframe.src             = url;
      iframe.allowFullscreen = true;
      iframe.loading         = 'lazy';
      haritaWrapper.innerHTML = '';
      haritaWrapper.appendChild(iframe);
      haritaBolum.style.display = '';
    }
  }

  // Instagram
  if (ilce.instagram) {
    const igBolum = document.getElementById('instagram-bolum');
    const igBtn   = document.getElementById('instagram-btn');
    igBtn.href    = ilce.instagram.startsWith('http')
      ? ilce.instagram
      : `https://instagram.com/${ilce.instagram.replace('@', '')}`;
    igBolum.style.display = '';
  }

  } catch (err) {
    console.error('İlçe sayfası yüklenemedi:', err);
    const yukleniyor = document.getElementById('yukleniyor');
    if (yukleniyor) yukleniyor.innerHTML =
      `<div class="empty-state"><div class="owl-icon">🦉</div><p>Bir hata oluştu. Lütfen sayfayı yenileyin.</p></div>`;
  }
}

function _ogAyarla(property, content) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.content = content;
}

yukle();
