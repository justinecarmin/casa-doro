// Tunnel « Offrir un bon cadeau » : 1. choix → 2. personnalisation → 3. paiement Stripe.
// Le catalogue et les prix sont dans _data/bons-cadeaux.json.
(function () {
  const WEB3FORMS_KEY = '64b110c1-28ef-4db8-a60c-2ea199508251';
  const $ = id => document.getElementById(id);
  const euros = n => n.toLocaleString('fr-FR') + ' €';

  let catalogue = null;
  const choix = { id: null, nom: '', prix: 0, ancienPrix: null, lien: null };

  const aujourdhui = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const offreActive = () => catalogue && catalogue.offre && aujourdhui() <= catalogue.offre.fin;
  const validite = () => (offreActive() ? catalogue.offre.validite : catalogue.validite_normale);
  const nomComplet = c => (c.detail && !c.nom.includes(c.detail) ? `${c.nom} (${c.detail})` : c.nom);

  function allerA(etape) {
    document.querySelectorAll('.bc-panneau').forEach(p => { p.hidden = p.dataset.panneau !== String(etape); });
    const n = parseInt(etape, 10);
    document.querySelectorAll('.bc-etapes__item').forEach(li => {
      const e = parseInt(li.dataset.etape, 10);
      li.classList.toggle('bc-etapes__item--actif', e === n);
      li.classList.toggle('bc-etapes__item--fait', n ? e < n : true);
    });
    const tunnel = $('bc-tunnel');
    if (tunnel && tunnel.getBoundingClientRect().top < 0) tunnel.scrollIntoView({ behavior: 'smooth' });
    if (etape === 2) setTimeout(() => $('bc-offreur').focus({ preventScroll: true }), 50);
  }

  function afficherCatalogue() {
    const promo = offreActive() ? catalogue.offre.prix : {};
    if (offreActive()) {
      $('bc-offre').hidden = false;
      $('bc-offre').textContent = `✦ ${catalogue.offre.label} jusqu'au ${new Date(catalogue.offre.fin + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · bons cadeaux valables ${catalogue.offre.validite}`;
    }
    const html = catalogue.categories.map(cat => `
      <h3 class="bc-categorie">${cat.titre}</h3>
      <div class="bc-cartes">
        ${cat.cadeaux.map(c => {
          const p = promo[c.id];
          return `<button type="button" class="bc-choix${p ? ' bc-choix--promo' : ''}" data-id="${c.id}">
            <span class="bc-choix__nom">${c.nom}</span>
            <span class="bc-choix__detail">${c.detail || ''}</span>
            <span class="bc-choix__prix">${p ? `<s>${euros(c.prix)}</s> ${euros(p)}` : euros(c.prix)}</span>
          </button>`;
        }).join('')}
      </div>`).join('') + `
      <h3 class="bc-categorie">Montant libre</h3>
      <div class="bc-cartes">
        <button type="button" class="bc-choix" data-id="montant-libre">
          <span class="bc-choix__nom">Montant libre</span>
          <span class="bc-choix__detail">À utiliser sur le soin de son choix</span>
          <span class="bc-choix__prix">Vous choisissez</span>
        </button>
      </div>`;
    $('bc-catalogue').innerHTML = html;
    $('bc-catalogue').addEventListener('click', e => {
      const btn = e.target.closest('.bc-choix');
      if (btn) choisir(btn.dataset.id);
    });
  }

  function trouver(id) {
    for (const cat of catalogue.categories) {
      const c = cat.cadeaux.find(x => x.id === id);
      if (c) return c;
    }
    return null;
  }

  function choisir(id) {
    document.querySelectorAll('.bc-choix').forEach(b => b.classList.toggle('bc-choix--choisi', b.dataset.id === id));
    if (id === 'montant-libre') {
      $('bc-libre').hidden = false;
      $('bc-libre-montant').focus();
      return;
    }
    const c = trouver(id);
    if (!c) return;
    $('bc-libre').hidden = true;
    const p = offreActive() ? catalogue.offre.prix[c.id] : null;
    Object.assign(choix, {
      id: c.id, nom: nomComplet(c), prix: p || c.prix, ancienPrix: p ? c.prix : null,
      lien: p ? null : c.lien_stripe || null, // lien Stripe valable seulement au prix normal
    });
    versPersonnalisation();
  }

  function validerMontantLibre() {
    const { min, max } = catalogue.montant_libre;
    const m = parseInt($('bc-libre-montant').value, 10);
    const err = $('bc-libre-erreur');
    if (!(m >= min && m <= max)) {
      err.hidden = false;
      err.textContent = `Merci d'indiquer un montant entre ${min} € et ${euros(max)}.`;
      return;
    }
    err.hidden = true;
    Object.assign(choix, { id: 'montant-libre', nom: 'Montant libre', prix: m, ancienPrix: null, lien: null });
    versPersonnalisation();
  }

  function versPersonnalisation() {
    $('bc-rappel-2').innerHTML = `${choix.nom} · <strong>${euros(choix.prix)}</strong> <button type="button" class="bc-lien" data-retour="1">changer</button>`;
    allerA(2);
  }

  function versRecap(e) {
    e.preventDefault();
    const offreur = $('bc-offreur').value.trim();
    const pour = $('bc-destinataire').value.trim();
    const email = $('bc-email').value.trim();
    const err = $('bc-perso-erreur');
    if (!offreur || !pour) { err.hidden = false; err.textContent = 'Merci d\'indiquer votre nom et celui de la personne.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.hidden = false; err.textContent = 'Merci d\'indiquer une adresse email valide.'; return; }
    err.hidden = true;
    const mot = $('bc-message').value.trim();
    $('bc-recap-soin').textContent = choix.nom;
    $('bc-recap-pour').textContent = `Pour ${pour}, de la part de ${offreur}`;
    $('bc-recap-mot').hidden = !mot;
    $('bc-recap-mot').textContent = mot ? `« ${mot} »` : '';
    $('bc-recap-prix').innerHTML = choix.ancienPrix ? `<s>${euros(choix.ancienPrix)}</s> ${euros(choix.prix)}` : euros(choix.prix);
    $('bc-recap-validite').textContent = `Valable ${validite()}`;
    $('bc-recap-email').textContent = email;
    $('bc-payer').textContent = `Payer ${euros(choix.prix)} →`;
    $('bc-paiement-erreur').hidden = true;
    allerA(3);
  }

  async function payer() {
    const btn = $('bc-payer');
    const err = $('bc-paiement-erreur');
    btn.disabled = true;
    btn.textContent = 'Redirection vers le paiement…';
    const donnees = {
      cadeau: choix.id, montant: choix.prix,
      offreur: $('bc-offreur').value.trim(), destinataire: $('bc-destinataire').value.trim(),
      email: $('bc-email').value.trim(), message: $('bc-message').value.trim(),
    };

    // 1. Paiement Stripe au montant exact (programme Netlify)
    try {
      const res = await fetch('/.netlify/functions/bon-cadeau-paiement', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(donnees),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.url) { window.location.href = json.url; return; }
      if (res.status === 400 && json.erreur) { // erreur de saisie : on l'affiche
        err.hidden = false; err.textContent = json.erreur;
        btn.disabled = false; btn.textContent = `Payer ${euros(choix.prix)} →`;
        return;
      }
    } catch { /* on passe à la solution de secours */ }

    // 2. Secours : lien de paiement Stripe existant pour ce montant
    if (choix.lien) {
      window.location.href = choix.lien
        + '?prefilled_email=' + encodeURIComponent(donnees.email)
        + '&client_reference_id=' + encodeURIComponent(`BON|${choix.id}|${choix.prix}EUR`);
      return;
    }

    // 3. Dernier recours : demande envoyée par email à Justine
    try {
      const fd = new FormData();
      fd.append('access_key', WEB3FORMS_KEY);
      fd.append('subject', `Bon cadeau – ${choix.nom} ${choix.prix} € (lien de paiement à envoyer)`);
      fd.append('from_name', donnees.offreur);
      fd.append('email', donnees.email);
      fd.append('message', `Demande de bon cadeau (paiement à envoyer au client)\n\nCadeau : ${choix.nom}\nMontant : ${choix.prix} €\nDe la part de : ${donnees.offreur}\nPour : ${donnees.destinataire}\nEmail : ${donnees.email}\nPetit mot : ${donnees.message || '—'}\nValidité : ${validite()}`);
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd });
      const json = await res.json();
      if (!json.success) throw new Error();
      allerA('demande');
    } catch {
      err.hidden = false;
      err.textContent = 'Une erreur est survenue. Réessayez ou appelez-nous au 06 47 08 30 60.';
      btn.disabled = false;
      btn.textContent = `Payer ${euros(choix.prix)} →`;
    }
  }

  // Après le paiement : affiche le bon cadeau à imprimer (sans le prix)
  async function afficherBon(session) {
    const texte = $('bc-fin-texte');
    if (!session) { texte.innerHTML = 'Votre paiement a bien été reçu.<br>Justine vous envoie votre bon cadeau par email.'; return; }
    texte.textContent = 'Préparation de votre bon cadeau…';
    for (let essai = 0; essai < 4; essai++) {
      try {
        const res = await fetch('/.netlify/functions/bon-cadeau-voir?session=' + encodeURIComponent(session));
        if (res.ok) {
          const b = await res.json();
          const date = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
          $('bc-bon-pour').textContent = b.pour;
          $('bc-bon-de').textContent = b.de;
          $('bc-bon-soin').textContent = b.cadeau === 'Montant libre' ? 'Un moment de soin à choisir' : b.cadeau;
          $('bc-bon-mot').hidden = !b.mot;
          $('bc-bon-mot').textContent = b.mot ? `« ${b.mot} »` : '';
          $('bc-bon-fin').textContent = date(b.fin);
          $('bc-bon-code').textContent = b.code;
          texte.innerHTML = 'Votre paiement a bien été reçu. Voici votre bon cadeau,<br>prêt à imprimer ou à enregistrer.'
            + (b.email ? '<br>Il vous a aussi été envoyé par email à <strong></strong>.' : '');
          if (b.email) texte.querySelector('strong').textContent = b.email;
          $('bc-imprimable').hidden = false;
          return;
        }
        if (res.status !== 402) break; // 402 : paiement en cours de validation, on réessaie
      } catch { /* nouvel essai */ }
      await new Promise(r => setTimeout(r, 2000));
    }
    texte.innerHTML = 'Votre paiement a bien été reçu.<br>Justine vous envoie votre bon cadeau par email.';
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!$('bc-tunnel')) return;
    const params = new URLSearchParams(location.search);
    if (params.get('paiement') === 'ok') { allerA('ok'); afficherBon(params.get('session')); return; }

    document.addEventListener('click', e => {
      const r = e.target.closest('[data-retour]');
      if (r) allerA(parseInt(r.dataset.retour, 10));
    });
    $('bc-libre-ok').addEventListener('click', validerMontantLibre);
    $('bc-libre-montant').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); validerMontantLibre(); } });
    $('bc-form-perso').addEventListener('submit', versRecap);
    $('bc-payer').addEventListener('click', payer);
    allerA(1);

    try {
      catalogue = await (await fetch('_data/bons-cadeaux.json', { cache: 'no-cache' })).json();
    } catch {
      $('bc-catalogue').innerHTML = '<p class="bc-erreur">Impossible de charger les bons cadeaux. Appelez-nous au 06 47 08 30 60.</p>';
      return;
    }
    afficherCatalogue();
    const pre = params.get('soin'); // ex. bon-cadeau.html?soin=face-care
    if (pre) choisir(pre);
  });
})();
