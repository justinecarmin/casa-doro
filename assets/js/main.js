// ---- Bons Cadeaux : tunnel de vente sur bon-cadeau.html ----
function ouvrirBonCadeau(soin) {
  window.location.href = 'bon-cadeau.html' + (soin ? '?soin=' + encodeURIComponent(soin) : '');
}

document.addEventListener('DOMContentLoaded', () => {
  // Web3Forms handler
  document.querySelectorAll('form[data-w3f]').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body: new FormData(form)
        });
        const json = await res.json();
        if (json.success) {
          window.location.href = 'merci.html';
        } else {
          alert('Une erreur est survenue. Veuillez réessayer.');
          btn.disabled = false;
        }
      } catch {
        alert('Une erreur est survenue. Veuillez réessayer.');
        btn.disabled = false;
      }
    });
  });

  // Active nav link
  const links = document.querySelectorAll('.nav__links a');
  const path = window.location.pathname.split('/').pop() || 'index.html';
  links.forEach(link => {
    const href = link.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });


  // Hamburger menu
  const toggle = document.querySelector('.nav__toggle');
  const navLinks = document.querySelector('.nav__links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const open = navLinks.classList.contains('open');
      toggle.setAttribute('aria-expanded', open);
    });
    // Close on link click
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }
});

// ---- Bannière promo : masquée automatiquement après sa date de fin (data-fin="AAAA-MM-JJ", jour inclus) ----
document.querySelectorAll('.promo-banner[data-fin]').forEach(banner => {
  const fin = new Date(banner.dataset.fin + 'T23:59:59');
  if (new Date() > fin) banner.remove();
});

// ---- Ambiance de Noël : active du 1er décembre au 6 janvier inclus ----
(function ambianceNoel() {
  const now = new Date();
  const m = now.getMonth(), d = now.getDate();
  if (!(m === 11 || (m === 0 && d <= 6))) return;
  document.documentElement.classList.add('noel');

  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.hero').forEach(hero => {
    // Petit message festif sous le titre
    const content = hero.querySelector('.hero__content');
    const titre = content && (content.querySelector('.hero__by') || content.querySelector('.hero__title'));
    if (titre && !content.querySelector('.hero__fetes')) {
      const fetes = document.createElement('p');
      fetes.className = 'hero__fetes';
      fetes.textContent = 'Joyeuses fêtes';
      titre.insertAdjacentElement('afterend', fetes);
    }

    // Neige légère dans le bandeau du haut
    const canvas = document.createElement('canvas');
    canvas.className = 'neige';
    canvas.setAttribute('aria-hidden', 'true');
    hero.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let w, h, flocons;
    const resize = () => {
      const r = window.devicePixelRatio || 1;
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * r; canvas.height = h * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
      const n = Math.round(Math.min(70, w / 18));
      flocons = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.8 + Math.random() * 2.2,
        v: 0.25 + Math.random() * 0.6,
        o: Math.random() * Math.PI * 2,
        a: 0.35 + Math.random() * 0.5
      }));
    };
    const couleur = hero.classList.contains('hero--video-bg') ? '255,255,255' : '184,168,136';
    const dessiner = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flocons) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${couleur},${f.a})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const animer = () => {
      for (const f of flocons) {
        f.y += f.v; f.o += 0.01; f.x += Math.sin(f.o) * 0.3;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      }
      dessiner();
      requestAnimationFrame(animer);
    };
    resize();
    window.addEventListener('resize', resize);
    if (reduit) dessiner(); else animer();
  });
})();

// ---- Prix promo sur les cartes de soins de l'accueil (data-promo, data-promo-fin = dernier jour inclus) ----
document.querySelectorAll('.soin-card__price[data-promo]').forEach(el => {
  if (new Date() > new Date(el.dataset.promoFin + 'T23:59:59')) return;
  const prix = el.firstChild.textContent.trim();
  el.firstChild.textContent = '';
  el.insertAdjacentHTML('afterbegin',
    `<span class="soin-card__promo-label">${el.dataset.promoLabel || 'Offre'}</span><s class="soin-card__ancien">${prix}</s> ${el.dataset.promo} `);
});
