// Renvoie les informations d'un bon cadeau payé (sans le prix), pour l'afficher et l'imprimer.
// Appel : /.netlify/functions/bon-cadeau-voir?session=cs_live_...
const { envoyerBonCadeau } = require('../lib/email-bon-cadeau.js');

const reponse = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(data),
});

function ajouterMois(date, mois) {
  const d = new Date(date);
  const jour = d.getDate();
  d.setMonth(d.getMonth() + mois);
  if (d.getDate() < jour) d.setDate(0); // ex. 31 janvier + 1 mois → 28/29 février
  return d;
}

exports.handler = async (event) => {
  const cle = process.env.STRIPE_SECRET_KEY;
  const session = (event.queryStringParameters || {}).session || '';
  if (!cle) return reponse(503, { erreur: 'Non configuré' });
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(session)) return reponse(400, { erreur: 'Lien invalide' });

  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${session}`, {
      headers: { Authorization: `Bearer ${cle}` },
    });
    const s = await res.json();
    if (!res.ok) return reponse(404, { erreur: 'Bon cadeau introuvable' });
    const m = s.metadata || {};
    if (m.type !== 'bon_cadeau') return reponse(404, { erreur: 'Bon cadeau introuvable' });
    if (s.payment_status !== 'paid') return reponse(402, { erreur: 'Paiement non finalisé' });

    const achat = new Date(s.created * 1000);
    const mois = parseInt(m.validite, 10) || 12;
    const bon = {
      code: m.code || session.slice(-8).toUpperCase(),
      cadeau: m.cadeau,
      pour: m.pour,
      de: m.offert_par,
      mot: m.petit_mot || '',
      achat: achat.toISOString(),
      fin: ajouterMois(achat, mois).toISOString(),
    };

    // Envoi du bon par email, une seule fois par commande
    const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
    let emailEnvoye = m.email_envoye === '1';
    if (!emailEnvoye && email) {
      const site = process.env.URL || `https://${event.headers.host}`;
      try {
        emailEnvoye = await envoyerBonCadeau({
          bon, destinataire: email,
          lien: `${site}/bon-cadeau.html?paiement=ok&session=${session}`,
        });
        if (emailEnvoye) {
          await fetch(`https://api.stripe.com/v1/checkout/sessions/${session}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'metadata[email_envoye]=1',
          });
        }
      } catch (err) {
        console.error('Envoi du bon cadeau impossible :', err.message);
        emailEnvoye = false;
      }
    }
    return reponse(200, { ...bon, email: emailEnvoye ? email : '' });
  } catch (err) {
    return reponse(502, { erreur: 'Erreur de connexion à Stripe' });
  }
};
