// Crée une page de paiement Stripe (Checkout) pour un bon cadeau.
// Le prix est recalculé ici à partir de _data/bons-cadeaux.json :
// le montant envoyé par le navigateur n'est jamais utilisé tel quel.
// Nécessite la variable d'environnement Netlify STRIPE_SECRET_KEY.
const catalogue = require('../../_data/bons-cadeaux.json');

const reponse = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

const aujourdhuiParis = () =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); // AAAA-MM-JJ

const offreActive = () => catalogue.offre && aujourdhuiParis() <= catalogue.offre.fin;

function trouverCadeau(id) {
  for (const cat of catalogue.categories) {
    const c = cat.cadeaux.find(x => x.id === id);
    if (c) return c;
  }
  return null;
}

// Code du bon, ex. CDO-7KQ2MX (sans 0/O ni 1/I pour éviter les confusions)
const genererCode = () => {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'CDO-' + Array.from(require('crypto').randomBytes(6), b => c[b % c.length]).join('');
};

const nettoyer = (txt, max) => String(txt || '').replace(/\s+/g, ' ').trim().slice(0, max);

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reponse(405, { erreur: 'Méthode non autorisée' });

  const cle = process.env.STRIPE_SECRET_KEY;
  if (!cle) return reponse(503, { erreur: 'Paiement en ligne non configuré' });

  let d;
  try { d = JSON.parse(event.body || '{}'); } catch { return reponse(400, { erreur: 'Requête invalide' }); }

  const offreur = nettoyer(d.offreur, 80);
  const destinataire = nettoyer(d.destinataire, 80);
  const email = nettoyer(d.email, 120);
  const mot = nettoyer(d.message, 300);
  if (!offreur || !destinataire || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return reponse(400, { erreur: 'Merci de remplir tous les champs.' });
  }

  let nom, montant;
  if (d.cadeau === 'montant-libre') {
    const { min, max } = catalogue.montant_libre;
    montant = parseInt(d.montant, 10);
    if (!(montant >= min && montant <= max)) {
      return reponse(400, { erreur: `Le montant doit être compris entre ${min} € et ${max} €.` });
    }
    nom = 'Montant libre';
  } else {
    const c = trouverCadeau(d.cadeau);
    if (!c) return reponse(400, { erreur: 'Cadeau inconnu' });
    const promo = offreActive() ? catalogue.offre.prix[c.id] : null;
    montant = promo || c.prix;
    nom = c.detail && !c.nom.includes(c.detail) ? `${c.nom} (${c.detail})` : c.nom;
  }

  const validite = offreActive() ? catalogue.offre.validite : catalogue.validite_normale;
  const code = genererCode();
  const site = process.env.URL || `https://${event.headers.host}`;

  const p = new URLSearchParams();
  p.append('mode', 'payment');
  p.append('locale', 'fr');
  p.append('payment_method_types[0]', 'card'); // carte, Apple Pay et Google Pay
  p.append('customer_email', email);
  p.append('line_items[0][quantity]', '1');
  p.append('line_items[0][price_data][currency]', 'eur');
  p.append('line_items[0][price_data][unit_amount]', String(montant * 100));
  p.append('line_items[0][price_data][product_data][name]', `Bon cadeau — ${nom}`);
  p.append('line_items[0][price_data][product_data][description]',
    `Pour ${destinataire}, de la part de ${offreur}. Valable ${validite}.`);
  p.append('client_reference_id', `${code}|${d.cadeau}|${montant}EUR`);
  p.append('metadata[code]', code);
  p.append('metadata[type]', 'bon_cadeau');
  p.append('metadata[cadeau]', nom);
  p.append('metadata[offert_par]', offreur);
  p.append('metadata[pour]', destinataire);
  p.append('metadata[validite]', validite);
  if (mot) p.append('metadata[petit_mot]', mot);
  p.append('payment_intent_data[description]', `Bon cadeau ${code} — ${nom} — pour ${destinataire} (de ${offreur})`);
  p.append('success_url', `${site}/bon-cadeau.html?paiement=ok&session={CHECKOUT_SESSION_ID}`);
  p.append('cancel_url', `${site}/bon-cadeau.html?paiement=annule`);

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cle}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: p.toString(),
    });
    const session = await res.json();
    if (!res.ok) return reponse(502, { erreur: session.error && session.error.message || 'Erreur Stripe' });
    return reponse(200, { url: session.url });
  } catch (err) {
    return reponse(502, { erreur: err.message });
  }
};
