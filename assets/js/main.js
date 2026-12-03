// ---- Bons Cadeaux ----
const STRIPE_LINKS = {
  80:   'https://buy.stripe.com/28E3cw7ue4kFf8ubf5dEs00',
  125:  'https://buy.stripe.com/28E7sM3dY5oJ5xU6YPdEs01',
  150:  'https://buy.stripe.com/3cIbJ201MbN70dAfvldEs02',
  200:  'https://buy.stripe.com/cNicN66qa4kFbWicj9dEs03',
  280:  'https://buy.stripe.com/cNifZi6qaeZjaSe5ULdEs04',
  550:  'https://buy.stripe.com/6oUaEYdSC9EZgcygzpdEs05',
  650:  'https://buy.stripe.com/7sY28s9Cm5oJd0m5ULdEs06',
  900:  'https://buy.stripe.com/cNidRa15Q8AV2lI5ULdEs07',
  1000: 'https://buy.stripe.com/4gMeVe4i204p8K696XdEs08',
  1100: 'https://buy.stripe.com/fZu9AU7ue4kFgcygzpdEs09',
  1600: 'https://buy.stripe.com/bJe7sM15QdVff8u4QHdEs0a',
  custom: 'https://buy.stripe.com/LIEN_MONTANT_LIBRE',
};

// Offre de Noël sur les bons cadeaux (jusqu'au dernier jour inclus).
// Sans lien Stripe au nouveau montant, la demande est envoyée par email.
const OFFRE_BONS_CADEAUX = {
  fin: '2026-12-24',
  label: 'Offre de Noël',
  validite: '3 mois',
  prix: {
    'Drainage lymphatique Renata França': 130,
    'Remodelage Renata França': 130,
    'Madothérapie Olfa Perbal Paris': 130,
    'Body Care (1h15)': 130,
    'Body Care (1h45)': 180,
    'Face Care': 100,
  },
};

function appliquerOffreBonsCadeaux() {
  const select = document.getElementById('bc-soin');
  if (!select || new Date() > new Date(OFFRE_BONS_CADEAUX.fin + 'T23:59:59')) return;
  const form = document.getElementById('bon-cadeau-form');
  if (form && !form.querySelector('.bc-validite')) {
    form.insertAdjacentHTML('afterbegin', `<p class="bc-validite">✦ ${OFFRE_BONS_CADEAUX.label} : bons cadeaux valables ${OFFRE_BONS_CADEAUX.validite}.</p>`);
  }
  select.querySelectorAll('option').forEach(opt => {
    const [montant, soin] = opt.value.split('|');
    const promo = OFFRE_BONS_CADEAUX.prix[soin];
    if (!promo) return;
    opt.value = `${promo}|${soin}`;
    opt.textContent = `${soin} — ${promo} € au lieu de ${montant} € (${OFFRE_BONS_CADEAUX.label})`;
  });
}

function ouvrirBonCadeau() {
  const modal = document.getElementById('bon-cadeau-modal');
  if (!modal) return;
  modal.classList.add('resa-modal--open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function fermerBonCadeau() {
  const modal = document.getElementById('bon-cadeau-modal');
  if (!modal) return;
  modal.classList.remove('resa-modal--open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.addEventListener('DOMContentLoaded', () => {
  appliquerOffreBonsCadeaux();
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

  // Bon Cadeau modal form
  const bcSoin = document.getElementById('bc-soin');
  const bcLibreGroup = document.getElementById('bc-montant-libre-group');
  const bcLibreInput = document.getElementById('bc-montant-libre');
  if (bcSoin && bcLibreGroup) {
    bcSoin.addEventListener('change', function() {
      const [montant] = this.value.split('|');
      if (montant === 'custom') {
        bcLibreGroup.style.display = 'block';
        bcLibreInput.required = true;
      } else {
        bcLibreGroup.style.display = 'none';
        bcLibreInput.required = false;
      }
    });
  }

  const bcForm = document.getElementById('bon-cadeau-form');
  if (bcForm) {
    bcForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const val = document.getElementById('bc-soin').value;
      if (!val) return;
      const [montant, soin] = val.split('|');
      const offreur      = document.getElementById('bc-offreur').value;
      const destinataire = document.getElementById('bc-destinataire').value;
      const email        = document.getElementById('bc-email').value;
      const libre = montant === 'custom' ? parseInt(document.getElementById('bc-montant-libre').value) : parseInt(montant);
      const lien = STRIPE_LINKS[libre];
      const sansLien = montant === 'custom' || !lien || lien.includes('LIEN_');
      if (sansLien) {
        if (!libre || libre < 1) { alert('Veuillez saisir un montant valide.'); return; }
        const btn = bcForm.querySelector('[type="submit"]');
        btn.disabled = true;
        try {
          const fd = new FormData();
          fd.append('access_key', '64b110c1-28ef-4db8-a60c-2ea199508251');
          fd.append('subject', montant === 'custom' ? 'Bon Cadeau – Montant libre' : `Bon Cadeau – ${soin} ${libre} € (à régler)`);
          fd.append('from_name', offreur);
          fd.append('email', email);
          fd.append('message', `Demande de bon cadeau ${montant === 'custom' ? 'montant libre' : '(paiement à envoyer au client)'}\n\nOffreur : ${offreur}\nDestinataire : ${destinataire}\nEmail : ${email}\nMontant souhaité : ${libre} €\nSoin : ${soin || 'Non précisé'}`);
          const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd });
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
        return;
      }
      const montantFinal = parseInt(montant);
      const stripeUrl = STRIPE_LINKS[montantFinal];
      if (!stripeUrl || stripeUrl.includes('LIEN_')) {
        alert('Le paiement en ligne sera bientôt disponible. Contactez-nous directement.');
        return;
      }
      window.location.href = stripeUrl
        + '?prefilled_email=' + encodeURIComponent(email)
        + '&client_reference_id=' + encodeURIComponent('BON|' + soin + '|' + montantFinal + 'EUR|Pour:' + destinataire + '|De:' + offreur);
    });
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerBonCadeau(); });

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
