# BAL'S Events · nouveau site

Refonte de bals-events.com (restaurant, traiteur et épicerie créole, 16 rue Général Plessier, Lyon 2), avec sa direction artistique (bleu canard, sable, Playfair) et ses vrais logos et photos.

- `index.html` : une seule page (carte, traiteur avec devis en 1 minute, box et épicerie, réservation et privatisation, histoire, infos).
- `assets/js/data.js` : la carte, les formules, les box et l'épicerie. Un id par article (`bal-…`) : c'est lui que Growth Gusto reconnaît.
- `assets/js/gg-link.js` : la liaison Growth Gusto. Chaque commande, réservation ou demande de devis arrive en direct dans la démo Growth Gusto de BAL'S (ouverte depuis l'admin Growth Gusto). `?gg=off` coupe la liaison.
- Relié à Growth Gusto dans les deux sens (kit `https://app.growthgusto.fr/w/gg-site-kit.js`, guide `docs/SITES-RELIES.md` du dépôt Growth Gusto) : la carte, la boutique, les horaires et l'annonce suivent la démo de BAL'S (`<meta name="gg-demo">`) ; un prix changé, un plat épuisé ou une annonce faits dans la démo pendant le rendez-vous arrivent sur le site en quelques secondes.
- Le jour de la signature : importer la carte dans Growth Gusto, mettre l'identifiant de l'établissement dans `<meta name="gg-r">` ; le site suit alors l'établissement, la commande à emporter part au serveur Growth Gusto et la réservation devient la page Growth Gusto dans le site. Rien d'autre à réécrire.
- Pied de page : « Propulsé par Growth Gusto ».

## Hébergement

Aucun coût : le site est copié dans le dépôt Growth Gusto (`site/imagine/bals-events/`) et servi sur https://growthgusto.fr/imagine/bals-events/ (non indexé). Ce dépôt reste la source.

Pour le voir en local : `python3 -m http.server` puis http://localhost:8000/.
