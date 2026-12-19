// Renvoie les informations d'un bon cadeau payé (sans le prix), pour l'afficher et l'imprimer.
// Appel : /.netlify/functions/bon-cadeau-voir?session=cs_live_...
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
    return reponse(200, {
      code: m.code || session.slice(-8).toUpperCase(),
      cadeau: m.cadeau,
      pour: m.pour,
      de: m.offert_par,
      mot: m.petit_mot || '',
      achat: achat.toISOString(),
      fin: ajouterMois(achat, mois).toISOString(),
    });
  } catch (err) {
    return reponse(502, { erreur: 'Erreur de connexion à Stripe' });
  }
};
