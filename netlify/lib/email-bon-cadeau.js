// Envoi du bon cadeau par email depuis la boîte Gmail de l'institut.
// Variables Netlify : GMAIL_APP_PASSWORD (mot de passe d'application Google)
// et, si besoin, GMAIL_USER (par défaut cabinetcasadoro@gmail.com).
const nodemailer = require('nodemailer');

const echapper = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateFr = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

function contenu(bon, lien) {
  const soin = bon.cadeau === 'Montant libre' ? 'Un moment de soin à choisir' : bon.cadeau;
  const mot = bon.mot ? `<p style="font-family:Georgia,serif;font-style:italic;font-size:17px;color:#8A7860;margin:16px 0 0;">« ${echapper(bon.mot)} »</p>` : '';
  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:24px 12px;background:#E8E4DF;font-family:Arial,sans-serif;color:#2D2520;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;">
<tr><td style="padding:0 8px 20px;font-size:14px;line-height:1.7;">
Bonjour ${echapper(bon.de)},<br><br>
Merci pour votre commande ! Voici votre bon cadeau pour ${echapper(bon.pour)}, prêt à imprimer ou à transférer.
</td></tr>
<tr><td style="background:#FAF6F0;border:1px solid #B8A888;padding:10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #B8A888;"><tr><td align="center" style="padding:44px 24px 34px;">
<div style="font-size:20px;letter-spacing:7px;text-transform:uppercase;">Casa d'Oro</div>
<div style="font-family:Georgia,serif;font-style:italic;font-size:16px;color:#B8A888;margin-top:2px;">by Justine</div>
<div style="font-family:Georgia,serif;font-style:italic;font-size:40px;margin:26px 0 18px;">Bon cadeau</div>
<div style="font-size:14px;letter-spacing:1px;">Offert à <span style="font-family:Georgia,serif;font-style:italic;font-size:24px;">${echapper(bon.pour)}</span></div>
<div style="font-size:13px;color:#8A7860;margin-top:4px;">de la part de ${echapper(bon.de)}</div>
<div style="width:60%;border-top:1px solid #B8A888;margin:24px auto 0;"></div>
<div style="font-family:Georgia,serif;font-size:24px;margin-top:20px;">${echapper(soin)}</div>
${mot}
<div style="font-size:12px;letter-spacing:1px;color:#8A7860;margin-top:28px;">Valable jusqu'au <b style="color:#2D2520;font-weight:normal;">${dateFr(bon.fin)}</b> &nbsp;·&nbsp; Code <b style="color:#2D2520;font-weight:normal;">${echapper(bon.code)}</b></div>
<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#B8A888;margin-top:12px;">Sur rendez-vous · 06 47 08 30 60 · Ajaccio, Corse</div>
</td></tr></table>
</td></tr>
<tr><td align="center" style="padding:28px 8px 8px;">
<a href="${lien}" style="display:inline-block;background:#2D2520;color:#FAF6F0;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:14px 28px;">Imprimer le bon cadeau</a>
</td></tr>
<tr><td style="padding:20px 8px 0;font-size:12px;line-height:1.7;color:#8A7860;text-align:center;">
Pour prendre rendez-vous : 06 47 08 30 60 ou sur Treatwell.<br>À très vite chez Casa d'Oro,<br>Justine
</td></tr>
</table></td></tr></table></body></html>`;

  const texte = `Bonjour ${bon.de},

Merci pour votre commande ! Voici votre bon cadeau.

BON CADEAU — Casa d'Oro by Justine
Offert à : ${bon.pour}
De la part de : ${bon.de}
Soin : ${soin}${bon.mot ? `\nPetit mot : « ${bon.mot} »` : ''}
Valable jusqu'au : ${dateFr(bon.fin)}
Code : ${bon.code}

Imprimer le bon cadeau : ${lien}

Sur rendez-vous · 06 47 08 30 60 · Ajaccio, Corse
Justine`;
  return { html, texte };
}

async function envoyerBonCadeau({ bon, destinataire, lien }) {
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!pass || !destinataire) return false;
  const user = process.env.GMAIL_USER || 'cabinetcasadoro@gmail.com';
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user, pass: pass.replace(/\s+/g, '') },
  });
  const { html, texte } = contenu(bon, lien);
  await transport.sendMail({
    from: `"Casa d'Oro by Justine" <${user}>`,
    to: destinataire,
    bcc: user, // copie pour l'institut
    subject: `Votre bon cadeau Casa d'Oro pour ${bon.pour}`,
    text: texte,
    html,
  });
  return true;
}

module.exports = { envoyerBonCadeau, contenu };
