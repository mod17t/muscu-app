// Rayons du supermarché, dans l'ordre d'un parcours classique en magasin.
// Les identifiants sont les mêmes que la contrainte SQL de la table "courses".
export const RAYONS = [
  { id: 'fruits-legumes', nom: 'Fruits et légumes' },
  { id: 'boulangerie', nom: 'Pain' },
  { id: 'boucherie', nom: 'Viandes et poissons' },
  { id: 'frais', nom: 'Frais : crèmerie, œufs' },
  { id: 'epicerie', nom: 'Épicerie salée' },
  { id: 'petit-dej', nom: 'Petit-déj et fruits secs' },
  { id: 'surgeles', nom: 'Surgelés' },
  { id: 'boissons', nom: 'Laits et boissons' },
  { id: 'autre', nom: 'Autre' },
]

export const RAYON_IDS = RAYONS.map((r) => r.id)
