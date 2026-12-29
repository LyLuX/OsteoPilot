# Journal des modifications

## Non publié

## 0.14.5 - 2026-12-29

- [PATCH] Sur mobile, le bouton « Menu » passe à gauche et le menu s’ouvre
  juste au-dessus de la barre d’accès rapide.

- [PATCH] En affichage côte à côte, le calendrier et les paiements restent
  alignés en haut et chaque carte garde la hauteur de son contenu.

- [PATCH] Les chevrons de navigation sont centrés dans les boutons du calendrier
  du tableau de bord et du sélecteur de date.

## 0.14.4 - 2026-12-28

- [PATCH] Les champs de formulaire et les contrôles du calendrier et de la
  patientèle ont un identifiant ou un nom. Les formulaires du cabinet, des rôles
  et des comptes précisent le comportement de la saisie automatique.

- [PATCH] Sur mobile, le bouton « Créer un patient » rejoint le titre de la
  patientèle et ne recouvre plus la pagination.

- [PATCH] Dans le sélecteur de date du tableau de bord, un point et la légende
  « Paiement(s) enregistré(s) » signalent les jours avec un ou plusieurs paiements,
  y compris lors de la navigation entre les mois.

- [PATCH] Sur mobile, la vue Semaine affiche les totaux journaliers sans avoir
  à activer le détail par moyen de paiement.

- [PATCH] Sur la fiche patient, les actions Modifier et Archiver sont regroupées
  en pied de carte, après les coordonnées ou la liste des paiements et sa pagination.

## 0.14.3 - 2026-12-28

- [PATCH] Sur mobile, la fiche patient affiche le statut à côté du nom,
  regroupe Modifier et Archiver sur une ligne et répartit les onglets
  sur toute la largeur.

- [PATCH] La patientèle affiche cinq patients par page par défaut. VS Code
  et ESLint signalent les tailles de page absentes du sélecteur « Par page ».

- [PATCH] Dans les vues Semaine, Mois et Année, le panneau des paiements
  s’actualise d’un seul coup sur connexion rapide. Après 200 ms d’attente,
  il conserve sa hauteur et affiche des lignes temporaires, puis les données
  apparaissent avec un fondu de 150 ms.

- [PATCH] Sur mobile, la version d’OstéoPilot apparaît sous Déconnexion dans
  le menu du compte. Le pied de page reste visible sur ordinateur.

- [PATCH] Sur mobile, le menu du compte se déroule sous l’avatar sans déplacer
  l’en-tête. Un chevron signale son ouverture et Échap le referme.

## 0.14.2 - 2026-12-27

- [PATCH] Dans les modales, Annuler se trouve à droite de l’action principale
  ou en dessous sur petit écran. Les confirmations s’ouvrent avec le focus
  sur Annuler.

- [PATCH] L’annulation du dépôt d’un seul paiement demande confirmation et
  rappelle le montant, le moyen de paiement, la date et le patient concerné.

- [PATCH] Les cases de la page Déposer et le sélecteur « Par page » disposent
  d’identifiants uniques pour éviter l’avertissement du navigateur.

- [PATCH] La page Déposer regroupe les trois boutons de dépôt. Les boutons
  de suppression et d’annulation de chaque paiement mesurent 35 × 35 px et
  restent alignés avec la sélection sur mobile.

- [PATCH] Sur mobile, le bouton « Déconnexion » du menu du compte tient sur une
  ligne au lieu de s’afficher lettre par lettre.

## 0.14.1 - 2026-12-23

- [PATCH] Axios passe à la version 1.23.0 pour corriger l’échec de l’audit
  frontend. La vérification locale avant publication inclut désormais les deux
  audits npm de GitHub Actions.

- [PATCH] La page Permissions décrit en français les actions autorisées dans la liste
  et les cases à cocher de chaque rôle.

## 0.14.0 - 2026-12-23

- [MINOR] Un bouton dans l’historique permet d’annuler en une fois le solde
  d’un bordereau après confirmation, sans toucher aux autres dépôts.

- [MINOR] Deux permissions distinctes contrôlent l’annulation du dépôt d’un
  paiement et les annulations groupées. Les rôles déjà habilités conservent les deux droits.

- [MINOR] L’historique signale les dépôts partiellement ou totalement annulés.
  La réimpression barre les lignes annulées et détaille le montant initial,
  le montant annulé et le total restant, y compris pour les dépôts antérieurs.

## 0.13.2 - 2026-12-22

- [PATCH] Le sélecteur de date reste ouvert lorsque la navigation atteint le premier
  ou le dernier mois autorisé.

- [PATCH] Le sélecteur de date met en évidence les jours accessibles et laisse
  les jours indisponibles sans fond coloré.

- [PATCH] En développement, React détecte les changements de hooks du thème
  lors du rechargement à chaud du tableau de bord et de la connexion.

- [PATCH] En thème clair, la barre latérale et le menu latéral mobile adoptent
  un fond vert légèrement plus foncé.

- [PATCH] Le titre « Tableau de bord » correspond désormais au menu, y compris
  pour les comptes autorisés à consulter les paiements.

## 0.13.1 - 2026-12-22

- [PATCH] L’icône du bouton « Choisir un jour ou un mois » est centrée dans le calendrier.

- [PATCH] Le menu et le raccourci mobile « Paiements » deviennent « Tableau de bord ».

- [PATCH] Le calendrier conserve le repère « Aujourd’hui » ou « Mois courant »
  quand le détail par moyen de paiement est désactivé.

- [PATCH] Un clic extérieur referme les menus déroulants, les filtres mobiles et
  les sections dépliées de l’historique et de l’aperçu d’import.

- [PATCH] Dans Administration, le bouton indique le thème à activer avec un soleil
  ou une lune et deux flèches pour signaler le changement.

## 0.13.0 - 2026-12-22

- [PATCH] Le menu du compte se ferme quand on clique ailleurs dans la page.

- [MINOR] Le menu Administration permet de basculer entre les thèmes clair et sombre
  avec la permission `theme.toggle`. Le navigateur mémorise le choix par compte.
  La page de connexion reprend la couleur de l’onglet sans identifier le compte.

- [PATCH] Les trois tâches de la CI utilisent désormais actions/upload-artifact
  v7.0.2 pour archiver leurs rapports sous Node.js 24.

## 0.12.5 - 2026-12-22

- [PATCH] Mise à jour de semver, mysql2 et React Router pour corriger les
  alertes des audits de production du backend et du frontend. La CI fournit
  au pilote la clé publique du conteneur MySQL éphémère.

## 0.12.4 - 2026-12-21

- [PATCH] Dans les vues Semaine et Mois des paiements, le calendrier à côté du
  titre donne directement accès à une date ou au premier jour du mois choisi,
  sans changer de vue.

- [PATCH] L’interface adopte un thème clair commun sur toutes les pages. Sur
  mobile, une barre de raccourcis donne accès aux rubriques autorisées. Sur
  grand écran, le calendrier et le détail des paiements se lisent côte à côte.
  Sur téléphone, le mois s’ouvre en vue semaine et le titre du calendrier
  donne accès aux autres vues. Le résumé affiche le montant et le nombre de
  paiements, sans bouton de retour à la période complète. La recherche de
  patients reste visible avec les filtres repliés.
  Le logo vectoriel en forme de « O » reprend celui de la maquette.

- [PATCH] L’historique affiche les actions et catégories en français, le nom
  de l’utilisateur et le nombre d’éléments concernés. Les références techniques
  sont repliées ; les filtres utilisateur, action et catégorie sont des listes
  déroulantes alimentées par le journal complet, sous le droit history.read.
  Les champs de date partagent le calendrier de GreenDesk adapté au thème
  OsteoPilot, au clavier et aux petits écrans, dans l’historique et les paiements.
  La reconstitution automatique des anciens bordereaux est explicitement nommée
  et expliquée comme une reprise sans nouveau dépôt ; sa portée compte les paiements.
  Tous les filtres, dates comprises, actualisent les résultats au changement,
  sans bouton Filtrer ; Effacer suit les champs, aligné à droite de son espace,
  en bleu comme les actions de filtrage. Une période
  inversée est signalée sans envoyer de requête, puis appliquée dès sa correction.
  Le survol du bouton calendrier reste à l’intérieur du champ, épouse son arrondi
  et utilise une teinte légère du thème ; l’espacement des filtres est conservé.
  Les deux paragraphes introductifs de l’historique sont retirés.
  Les filtres occupent une section indépendante au-dessus des résultats,
  comme dans la patientèle.

- [PATCH] L’aperçu d’importation des patients s’ouvre dans une modale dédiée
  avec indicateur de chargement, confirmation et annulation. Deux sections
  repliées affichent les compteurs et listes complètes des doublons ignorés
  et des patients à importer, avec défilement et numéros de ligne du CSV.
  Annuler pendant le chargement empêche l’affichage d’une réponse tardive.

- [PATCH] L’import des patients enregistre les noms de famille en majuscules
  et les prénoms avec leur première lettre en majuscule, le reste en minuscules.
  Cette mise en forme est visible dès l’aperçu et conserve les accents ; les
  doublons restent ignorés et les longueurs sont revérifiées après conversion.

## 0.12.3 - 2026-11-20

- [PATCH] L’import de patients ignore les doublons déjà présents, même archivés,
  ou répétés dans le CSV sans bloquer les nouvelles fiches ni écraser l’existant.
  L’aperçu et le résultat indiquent les nombres de fiches créées et de doublons
  ignorés ; les autres erreurs conservent l’annulation de l’ensemble de l’import.

- [PATCH] La commande npm run git:update met à jour la branche locale depuis
  sa branche distante associée avec git pull --ff-only, sans fusion automatique
  lorsque les historiques ont divergé.

- [PATCH] La commande db:create prépare une base MySQL vide après un clone,
  sans modifier une base déjà présente. La procédure d’installation précise
  les droits requis et les étapes de migration et de création de l’administrateur.

- [PATCH] Les traces de base de données utilisent des couleurs claires et
  expliquent l’action, les critères, champs modifiés, tris et résultats demandés.
  Les états et modes de paiement sont lisibles ; les comptages sont distingués
  des lectures. Aucun compteur de paramètres ni marqueur de masquage n’est affiché.
  FORCE_COLOR permet les couleurs dans les consoles capturées compatibles,
  sans SQL brut ni données personnelles dans les traces.

- [PATCH] Les rôles sont triés par nombre de permissions décroissant avant
  pagination, puis par date de création et UUID croissants en cas d’égalité.

## 0.12.2 - 2026-11-08

- [PATCH] Les cartes des tarifs sont affichées trois par ligne sur grand écran.
  Leurs boutons portent les libellés Modifier et Ajouter ce tarif.

- [PATCH] Les actions Modifier et Archiver de la fiche patient sont alignées
  à droite du nom, avec retour à la ligne sur les petits écrans.

- [PATCH] Les cases à cocher activables affichent un curseur de main au survol
  pour rendre leur caractère cliquable explicite.

- [PATCH] Les cases à cocher et les coches de la colonne Déposer sont centrées
  sur le même axe, avec des cibles tactiles de 44 px conservées.

- [PATCH] Les paiements de la fiche patient reprennent le tableau de gestion
  des paiements (date, type avec icône, montant et statut du dépôt), sans
  sélection ni action, y compris avec tous les droits. Le dépôt reste réservé
  au parcours /payments/deposit.

## 0.12.1 - 2026-11-07

- [PATCH] Tout nouveau dépôt passe exclusivement par Gestion paiements et son
  bordereau archivé. La fiche patient affiche les statuts et conserve seulement
  l’annulation autorisée ; le composant partagé ne propose plus de dépôt et
  l’ancien marquage individuel est également refusé côté serveur.

- [PATCH] Les formulaires de tarifs du paramétrage sont plus compacts, affichés
  deux par ligne sur grand écran et sur une colonne sur mobile. Un dernier
  formulaire isolé reste centré, y compris celui d’ajout d’un tarif.

- [PATCH] La hauteur minimale des libellés de cases à cocher check-label passe
  à 30 px pour une présentation plus compacte.

- [PATCH] Intégration de l’ajustement du propriétaire : retrait de la phrase
  d’aide sur l’enregistrement automatique de la vue du calendrier.

- [PATCH] Dans la page Déposer, les virements affichent une coche verte dans la
  colonne Déposer, avec le libellé accessible Virement sur le compte.

## 0.12.0 - 2026-11-07

- [MINOR] Les bordereaux archivés à la validation portent le statut Original.
  Une corbeille permet de supprimer après confirmation les seuls Reconstitués ;
  le serveur protège les Originaux et conserve les paiements, avec audit atomique.

- [MINOR] Les droits de dépôt, d’annulation, d’historique, de réimpression et de
  suppression de bordereau sont séparés, dans les services et l’interface. La
  migration 010 attribue les nouveaux droits au rôle ADMIN uniquement ; les rôles
  personnalisés restent à configurer explicitement. Les créations et suppressions
  de paiements conservent leurs permissions propres.

- [PATCH] L’historique des dépôts dispose d’une colonne Actions dédiée à la
  réimpression, avec une icône d’imprimante, une infobulle et un libellé accessible.
  Le statut du document est affiché dans une colonne distincte.

## 0.11.0 - 2026-11-07

- [PATCH] Intégration des ajustements du propriétaire : retrait du lien
  Création d’un patient du menu et activation de changeOrigin dans le proxy
  de développement Vite.

- [MINOR] Historique des dépôts accessible à côté des actions de dépôt et
  d’annulation : liste paginée et réimpression des bordereaux sans modifier
  les paiements. Les nouveaux documents sont archivés avec leurs informations
  d’origine dans la transaction du dépôt. La migration 009 récupère les anciens
  lots complets identifiables, signalés comme reconstitués à partir des données
  disponibles ; les paiements et leurs statuts sont préservés.

- [PATCH] Les lignes des tableaux de patients, paiements et historique sont
  surlignées au passage de la souris et lorsqu’une commande de la ligne reçoit
  le focus clavier. Le fond reprend le vert du thème ; les en-têtes et les
  bordereaux imprimés sont préservés.

- [PATCH] La lisibilité du thème commun est renforcée : fond de page mieux
  séparé des panneaux blancs, textes secondaires plus foncés, champs et focus
  plus visibles. Boutons, notifications, tableaux, sélecteurs et états désactivés
  reprennent des couleurs cohérentes et contrastées sur tout le site.

- [PATCH] Un type de paiement reste sélectionnable lorsqu’il existe des
  paiements à déposer ou déjà déposés, sur toutes les pages. Déposer est
  désactivé sans paiement à déposer ; Annuler les dépôts permet de revenir
  sur un dépôt même si tous les paiements de ce type sont déposés. Les états
  se mettent à jour après dépôt, suppression ou annulation. Après une annulation
  confirmée et réussie, le type et les paiements sont désélectionnés.

- [PATCH] La pagination reste sur une seule ligne : Précédent et Suivant sont
  remplacés par des chevrons accessibles et les liens directs s’adaptent à la
  largeur du panneau, sans défilement horizontal. Les flèches et la page courante
  restent visibles, avec les cibles tactiles conservées.

## 0.10.0 - 2026-11-07

- [MINOR] Annuler les dépôts, à côté de Déposer, annule après confirmation tous
  les dépôts du type sélectionné, espèces ou chèques, sur toutes les pages.
  Le bouton est désactivé si aucun dépôt correspondant n’existe. Le serveur
  contrôle droits, confirmation et versions sous verrou ; annulations, audits
  minimaux et idempotence sont atomiques. Un conflit recharge les dépôts sans
  annulation partielle ; les montants et dates restent inchangés.

- [PATCH] La pagination commune reste entièrement visible dans les panneaux
  étroits : les commandes passent à la ligne sans défilement horizontal, avec
  des boutons compacts à la souris et des cibles tactiles de 44 px conservées.
  La page Déposer affiche cinq paiements par défaut, avec les choix 5, 10 ou 25.

- [MINOR] Déposer ouvre un bordereau A4 inspiré des fiches de maintenance
  GreenDesk, avec noms, dates, montants et total. Imprimer valide atomiquement
  les paiements sélectionnés avant d’ouvrir la boîte d’impression ; l’aperçu
  n’écrit rien. Versions, permissions et idempotence protègent les reprises et
  les conflits. Une coche verte remplace la case des paiements déposés et une
  flèche d’annulation remplace leur corbeille. Une annulation rend le paiement
  de nouveau sélectionnable, sans modifier son montant ni sa date. Le bouton
  Déposer est aligné à droite des cases de sélection ; le bordereau porte le nom
  du cabinet configuré et affiche les numéros de chèques, zéros initiaux compris.
  L’impression exclut les notifications et tous les éléments hors bordereau ;
  le nombre de paiements figure sur une ligne au-dessus du montant total.
  Les virements n’affichent aucune case de sélection dans la colonne Déposer.
  Le bandeau du cabinet, le titre, les colonnes et le pied de page se répètent
  sur chaque feuille imprimée ; le récapitulatif reste uniquement à la fin.

## 0.9.0 - 2026-11-07

- [MINOR] La saisie d’un paiement par chèque propose un numéro facultatif de
  1 à 30 chiffres, conservé avec ses zéros initiaux. Le serveur valide ce champ
  uniquement pour les chèques et le restitue dans les paiements, sans audit du
  numéro. La migration additive 008 conserve les paiements existants sans numéro.

- [MINOR] Le menu Gestion paiements > Déposer ouvre un tableau paginé de tous
  les paiements, toutes dates confondues. La colonne Dépôt affiche uniquement
  les statuts, dont Sur le compte pour les virements, sans commande de dépôt.
  Le panneau du calendrier conserve le badge À déposer ou Déposé aligné à droite
  sur la ligne du moyen de paiement, dans deux spans enfants de la même div. La
  suppression avec confirmation est déplacée du calendrier vers ce tableau.
  Une première colonne Déposer permet une sélection individuelle ou globale,
  sur toutes les pages, des espèces ou des chèques à déposer, exclusivement.
  La sélection globale permet des exceptions et conserve les choix à la pagination.
  Les cases sont carrées et de taille standard, avec une cible tactile conservée ;
  les icônes et libellés des moyens de paiement sont centrés sur la même ligne.
  Les choix de sélection sont libellés Paiements en espèces et Paiements par chèque.

- [PATCH] Le menu de sélection du patient est limité à 16 rem de hauteur avec
  défilement vertical, adapté à l’espace disponible dans la modale. La sélection
  conserve les labels, la validation Bootstrap et la navigation au clavier. Un fond
  vert doux, une ombre légère et des options arrondies mettent la liste en valeur,
  avec un repère plus visible pour le patient sélectionné.

## 0.8.0 - 2026-11-03

- [PATCH] La pagination et le sélecteur de taille de page sont retirés de la
  modale de paiement. Tous les patients actifs restent disponibles dans la
  liste déroulante : le chargement parcourt les pages de l’API en interne,
  sans afficher une liste partielle en cas d’erreur.

- [PATCH] Le champ Rechercher un patient est retiré de la modale de paiement,
  ainsi que son filtrage temporisé. Le choix du patient s’effectue directement
  dans la liste déroulante des patients actifs.

- [MINOR] Le paramétrage dispose d’un panneau Tarifs indépendant pour modifier
  les prix et ajouter des prestations, avec contrôle de version et audit atomique.
  Les tarifs initiaux sont Consultation enfant/nourrisson à 45 € et Consultation
  adulte à 55 €. La saisie des paiements utilise une liste déroulante de tarifs ;
  le serveur contrôle le tarif et son prix, refuse un montant obsolète et préserve
  les montants déjà enregistrés. La migration 007 initialise le catalogue sans
  modifier les paiements existants et dispose d’un down de développement.

## 0.7.0 - 2026-11-03

- [PATCH] L’enregistrement d’un paiement à une date future est bloqué : bouton
  du dashboard désactivé, date de saisie limitée à aujourd’hui et bouton de
  validation inactif avec retour Bootstrap si la date est future. Le serveur
  applique la même règle à chaque création selon le jour courant Europe/Paris,
  sans paiement, clé d’idempotence ou audit créé en cas de refus.

- [MINOR] La suppression définitive d’un paiement erroné dispose du droit dédié
  payments.delete, d’une corbeille compacte à droite du montant, d’une confirmation
  détaillée et d’un contrôle de version. La corbeille dispose d’un libellé accessible
  et d’une cible tactile adaptée au mobile. Montant et corbeille sont groupés et
  alignés sur la première ligne, au-dessus du moyen de règlement. La corbeille
  neutralise la marge haute des boutons du dashboard pour conserver cet alignement.
  La suppression et son audit sont atomiques, les totaux sont actualisés et
  le rejeu d’une ancienne création ne peut pas rétablir un paiement supprimé.
  La migration 006 attribue ce droit au rôle ADMIN uniquement par défaut et
  propose un retour arrière de développement.

- [MINOR] La fiche patient propose les onglets Informations et Paiements,
  inspirés de GreenDesk et accessibles au clavier. Le récapitulatif affiche
  les paiements paginés, leur total et la répartition par moyen de règlement,
  y compris pour les patients et moyens désactivés, sous contrôle des droits
  patients.read et payments.read. Dépôt et suppression restent soumis à leurs droits propres.

## 0.6.0 - 2026-10-31

- [PATCH] Le libellé de page et la date dans la barre supérieure gagnent en
  lisibilité avec un texte plus grand, plus contrasté et semi-gras, ainsi
  qu’un séparateur mieux espacé, tout en conservant le retour à la ligne mobile.

- [MINOR] Les cinq migrations proposent un retour arrière de développement,
  une étape à la fois, avec confirmation de la base, verrou partagé et refus
  en production. Les allers-retours restaurent le schéma par étape et sont
  vérifiés sur une base MySQL éphémère ; les pertes de données sont documentées.

- [PATCH] Le champ de mot de passe et son bouton œil partagent une bordure
  continue et cohérente, y compris au focus et en cas d’erreur de validation,
  sans arrondi intérieur à leur jonction.

## 0.5.0 - 2026-10-31

- [PATCH] Les lectures HTTP identiques déjà en cours partagent une seule requête,
  notamment lors du double montage des effets React en développement. Aucun cache
  de réponse n’est conservé ; les écritures et changements de session isolent
  les nouvelles lectures pour préserver leur fraîcheur.

- [MINOR] Le paramétrage propose une vue initiale du calendrier, semaine, mois
  ou année, enregistrée automatiquement et indépendamment des autres réglages.
  Le panneau Calendrier se place sous les moyens de paiement sur mobile et à côté
  sur ordinateur. Le dashboard charge ce réglage partagé avant son premier affichage.

- [PATCH] Tous les boutons d’action reprennent le style à contour de « Déconnexion » :
  connexion, formulaires, listes, confirmations, modales et dashboard utilisent
  un fond transparent et un remplissage au survol, avec leurs couleurs d’action.
  Le thème commun applique également ce style aux futurs boutons.

## 0.4.1 - 2026-10-31

- [PATCH] Le bouton de consultation de toute la semaine, du mois ou de l’année
  apparaît sous « Enregistrer un paiement », en bleu contrasté sur toute la
  largeur du panneau.

- [PATCH] Le libellé de section des pages apparaît dans la barre supérieure
  à la place de « Gestion du cabinet », suivi de la date du jour à Paris avec
  un séparateur visuel. Le bloc redondant du dashboard est retiré et ce repère
  reste visible sur mobile.

- [PATCH] Le panneau des paiements du dashboard affiche cinq enregistrements
  par page par défaut, avec le choix de taille de page toujours disponible.

- [PATCH] Le suivi du dépôt utilise un bouton compact « Déposer » et un badge
  plus discret, alignés aux deux extrémités d’une même ligne ; l’annulation reste accessible
  avec un libellé court et les cibles tactiles sont conservées. Le badge et le
  bouton partagent les mêmes couleurs, jaunes à déposer et vertes une fois déposé.

- [PATCH] Dans le panneau des paiements du dashboard, le résumé de pagination
  affiche seulement le nombre de paiements, sans « page X sur Y » ; les commandes
  de navigation entre les pages sont conservées.

## 0.4.0 - 2026-10-29

- [MINOR] Les paiements en espèces et par chèque disposent d’un statut de dépôt
  en banque, modifiable et réversible depuis leur liste avec le droit dédié
  payments.deposit, contrôle de version et audit atomique. Les totaux encaissés
  restent inchangés ; les paiements existants sont initialisés « À déposer ».

- [PATCH] Le panneau des paiements suit immédiatement la case sélectionnée lors
  des changements de vue et de période. Les anciens totaux et listes sont masqués
  pendant le chargement et les réponses dépassées ne remplacent pas la sélection.

- [PATCH] Le calendrier est plus compact : petits boutons de sélection regroupés
  dans l’en-tête, espacements verticaux réduits et hauteur minimale des cases
  adaptée, avec cibles tactiles conservées.

## 0.3.0 - 2026-10-29

- [MINOR] Le calendrier propose les vues semaine avec numéro ISO, mois par défaut
  et année avec cumuls mensuels. Le panneau des paiements suit la période, permet
  de consulter le détail d’un jour ou d’un mois et conserve sa pagination. Seuls
  les moyens acceptés apparaissent dans les cases et la légende ; les anciens
  moyens restent comptés dans les totaux et regroupés sous « Autres ».

- [PATCH] Toutes les paginations utilisent le composant repris de GreenDesk :
  numéros de pages, ellipses et choix de 5, 10 ou 25 éléments par page, avec
  retour à la première page lors d’un changement de taille et contrôles accessibles.

- [PATCH] Le calendrier distingue les moyens de paiement par des icônes et
  couleurs dédiées, avec légende, libellés accessibles et variantes fondées
  sur des variables CSS réutilisables et color-mix.

- [PATCH] Le jour sélectionné du calendrier se distingue par un dégradé vert
  renforcé, un contour intérieur et un numéro contrasté, y compris au survol.

## 0.2.0 - 2026-10-29

- [PATCH] Les notifications utilisent les Toasts Bootstrap, se ferment après deux
  secondes et peuvent être fermées manuellement avec une croix.

- [PATCH] En développement, les traces HTTP présentent une heure, des colonnes alignées
  et des statuts colorés dans le terminal API ;
  les traces SQL masquées peuvent être activées avec DATABASE_LOGGING=true.

- [PATCH] La navigation et la favicon partagent un nouveau logo inspiré de
  l’identité GreenDesk, adapté au suivi administratif et comptable du cabinet,
  sur ordinateur comme dans le menu mobile.

- [PATCH] Les notifications et boutons partagent une couleur selon leur action,
  avec connexion verte et déconnexion rouge ; les notifications affichent leur
  message sans titre d’état, centré verticalement avec la croix. Cette convention
  s’applique aux développements futurs.

- [PATCH] Le pied de page centre le nom OstéoPilot et la version, séparés par un point médian.

- [PATCH] La création de patient et l’import/export restent accessibles en HTTP
  sur le réseau local : les clés de requête UUID utilisent un générateur
  cryptographique compatible lorsque crypto.randomUUID est indisponible.

- [PATCH] Le formulaire de création d’un patient demande uniquement le nom
  et le prénom, tous deux obligatoires.

- [PATCH] La navigation reprend les groupes dépliables de GreenDesk : un seul
  groupe ouvert, section active ouverte automatiquement, liens filtrés par droits
  et menus accessibles au clavier sur ordinateur et mobile.

- [PATCH] Le logo OstéoPilot remplace le titre Connexion sur la page de connexion,
  sans la phrase « Bienvenue dans votre espace ».

- [MINOR] La liste des patients propose Désactiver et Activer selon le statut,
  avec confirmation, couleurs adaptées, permission patients.archive, contrôle
  de version et audit transactionnel. Le filtre Tous est sélectionné par défaut.

- [PATCH] Sur le tableau de bord, « Votre espace au quotidien » et la date
  sont alignés sur la même ligne, y compris sur mobile ; le panneau de droite
  affiche la date sans le libellé « Date sélectionnée ».

- [PATCH] Les filtres utilisent un composant indépendant repris de GreenDesk,
  partagé entre patientèle et historique, avec repli accessible sur mobile.
  La recherche patient est dynamique après 300 ms de pause, sans bouton Rechercher.

- [MINOR] Le paramétrage permet de sélectionner les moyens de règlement acceptés :
  Espèces, Carte, Chèque et Virement. La sélection est conservée en base, validée
  et protégée par les droits, avec audit transactionnel et migration additive.
  Un panneau dédié sauvegarde chaque case immédiatement, indépendamment
  des informations générales, sans bouton Enregistrer.

- [MINOR] Le calendrier affiche les montants journaliers par moyen de paiement
  et leur total, à zéro en l’absence de paiement. Le panneau du jour liste les
  paiements et permet une saisie en modale : patient actif obligatoire, date,
  montant en centimes et moyen accepté. Droits dédiés, audit transactionnel,
  protection contre les doubles envois et migration additive accompagnent la saisie.

## 0.1.1 - 2026-10-29

- [PATCH] Tous les formulaires présentent les erreurs de validation avec Bootstrap,
  au niveau des champs et avec des messages français accessibles.

- [PATCH] Le mot de passe de connexion peut être affiché ou masqué avec une icône
  œil pour vérifier la saisie, sans soumettre le formulaire.

- [PATCH] La connexion affiche uniquement un formulaire centré et allégé ; l’onglet
  porte le nom OstéoPilot et une favicon de registre comptable avec un symbole euro.

- [PATCH] Le serveur de développement accepte les accès via osteopilot.org ;
  la configuration locale autorise aussi cette origine pour la connexion.

- [PATCH] Le frontend peut être lancé sur le réseau local avec npm run dev:lan,
  depuis la racine du projet ou le dossier frontend.

## 0.1.0 - 2026-10-29

- [MINOR] Premier socle OsteoPilot : connexion sécurisée, calendrier mensuel,
  gestion de patientèle et transferts CSV, administration des accès et historique
  commun, utilisables sur mobile et ordinateur dans un cabinet unique.
