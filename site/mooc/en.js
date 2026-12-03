/* TACTX Field — interface en anglais.
   mooc.js est écrit en français ; quand la langue choisie est l'anglais (localStorage « tmw_lang »), cette couche traduit en direct les textes
   de l'interface (nœuds texte et attributs) à l'aide d'un dictionnaire. Le contenu du cours, lui, vient de la traduction complète
   (content/mooc.en.json) et n'est jamais touché ici. Un test (test/mooc.test.js) vérifie que chaque libellé français de mooc.js a sa traduction. */
(() => {
  "use strict";
  let lang = null; try { lang = localStorage.getItem("tmw_lang"); } catch { /* stockage indisponible */ }
  if (lang !== "en") return;
  document.documentElement.lang = "en";

  /* libellés entiers (comparés au texte rogné) */
  const EXACT = {
    "Contexte": "Background", "Solution": "Solution", "Bibliothèque": "Library", "Formation": "Training", "Contact": "Contact", "Plus": "More", "Histoire": "History", "Nouveautés": "What's new",
    "Charte graphique": "Brand guidelines", "Administration": "Administration", "Ouvrir la carte →": "Open the map →", "Chargement du cours…": "Loading the course…", "Glossaire": "Glossary", "← TACTX MW": "← TACTX MW",
    "Thème clair ou sombre": "Light or dark theme", "Le cours nécessite JavaScript.": "The course requires JavaScript.",
    "Se connecter": "Sign in", "Mon compte": "My account", "Connexion ou création de compte": "Sign in or create an account", "Connexion": "Sign in", "Compte": "Account", "Votre compte": "Your account",
    "À savoir": "Good to know", "À retenir": "Key points", "Attention": "Warning", "Lecture de carte et survie": "Map reading and survival", "FORMATION": "COURSE", "leçons": "lessons",
    "questions (QCM et examen)": "questions (quizzes and exam)", "de lecture estimée": "estimated reading", "Commencer le parcours": "Start the course", "Progression": "Progress",
    "Gardez votre progression": "Keep your progress", "Créer un compte ou se connecter": "Create an account or sign in", "QCM à faire": "Quiz to take", "Examen final et attestation": "Final exam and certificate",
    "Passer l'examen": "Take the exam", "Vérifier une attestation": "Verify a certificate", "Vérifier": "Verify", "Vos attestations": "Your certificates", "Sommaire du module": "Module contents",
    "QCM du module": "Module quiz", "QCM": "Quiz", "✓ Lu — décocher": "✓ Read — untick", "Marquer comme lue": "Mark as read", "Passer à l'examen →": "Go to the exam →", "Plusieurs réponses possibles.": "Several answers possible.",
    "Vérifiez vos acquis": "Check what you have learned", "Corriger": "Check answers", "Recommencer le QCM": "Retake the quiz", "Retour à la formation": "Back to the course", "Objectifs": "Objectives",
    "Exercice : lire et placer une référence de grille": "Exercise: read and place a grid reference", "Exercice : azimuts": "Exercise: azimuths", "Valider": "Submit", "Nouvelle question": "New question",
    "Carte d'exercice quadrillée": "Gridded exercise map", "Cadran d'azimut": "Azimuth dial", "Réponse en degrés": "Answer in degrees", "degrés": "degrees",
    "Est ex. 347": "Easting e.g. 347", "Nord ex. 628": "Northing e.g. 628", "Est, trois chiffres": "Easting, three digits", "Nord, trois chiffres": "Northing, three digits", "O": "W", "Est": "East", "Ouest": "West",
    "Bien placé.": "Well placed.", "Correct. ": "Correct. ", "Incorrect. ": "Incorrect. ", "Pas tout à fait.": "Not quite.",
    "Examen final": "Final exam", "Compte requis": "Account required", "Il reste des QCM à valider": "Some quizzes still need to be passed", "Démarrer l'examen": "Start the exam",
    "Navigation entre les questions": "Navigation between questions", "← Précédente": "← Previous", "Suivante →": "Next →", "Terminer et envoyer": "Finish and submit", "Correction en cours…": "Marking in progress…",
    "Nouvel examen": "New exam", "Résultat": "Result", "RÉUSSITE": "PASSED", "NON VALIDÉ": "NOT PASSED", "Réussi avec mention": "Passed with distinction", "Examen réussi": "Exam passed", "Examen non validé": "Exam not passed",
    "Télécharger mon attestation (PDF)": "Download my certificate (PDF)", "Modules à revoir en priorité": "Modules to review first", "Recommencer un examen": "Take an exam again", "Vérification…": "Verifying…",
    "Vérification impossible": "Verification impossible", "Vérification": "Verification", "Télécharger le PDF": "Download the PDF", "Attestation de réussite": "Certificate of achievement", "ATTESTATION DE RÉUSSITE": "CERTIFICATE OF ACHIEVEMENT",
    "Il est attesté que": "This certifies that", "Lecture de carte": "Map reading", "Survie": "Survival", "Score global": "Overall score", "Mention": "Distinction", "Oui": "Yes", "Non": "No",
    "QR code de vérification": "Verification QR code", "Attestation": "Certificate", "Attestation introuvable": "Certificate not found", "Retour": "Back", "Imprimer": "Print", "← Formation": "← Course", "TACTX FIELD": "TACTX FIELD",
    "Voir l'attestation en ligne": "View the certificate online", "Renvoyer le lien de confirmation": "Resend the confirmation link", "Adresse e-mail non confirmée": "E-mail address not confirmed",
    "Mot de passe oublié": "Forgotten password", "Mot de passe oublié ?": "Forgotten your password?", "Envoyer le lien": "Send the link", "Adresse e-mail du compte": "Account e-mail address", "Adresse e-mail": "E-mail address",
    "Enregistrer le mot de passe": "Save the password", "Nouveau mot de passe": "New password", "Nouveau mot de passe (10 caractères minimum)": "New password (10 characters minimum)", "Mot de passe modifié. Vous pouvez vous connecter.": "Password changed. You can now sign in.",
    "Confirmation de l'adresse e-mail": "E-mail address confirmation", "Adresse e-mail confirmée. Merci !": "E-mail address confirmed. Thank you!", "Mot de passe": "Password", "Prénom Nom": "First name Last name",
    "Créer un compte": "Create an account", "Nom complet (imprimé sur l'attestation)": "Full name (printed on the certificate)", "Mot de passe (10 caractères minimum)": "Password (10 characters minimum)", "Créer mon compte": "Create my account",
    "QCM validés": "quizzes passed", "leçons lues": "lessons read", "prêt pour l'examen": "ready for the exam", "Passer l'examen final": "Take the final exam", "Voir ce qu'il reste à valider": "See what is left to pass",
    "Mes attestations": "My certificates", "Nom complet": "Full name", "Nom enregistré.": "Name saved.", "Nom sur l'attestation": "Name on the certificate", "Enregistrer": "Save", "Changer": "Change", "Mot de passe actuel": "Current password",
    "Nouveau (10 caractères minimum)": "New (10 characters minimum)", "Mot de passe modifié.": "Password changed.", "Se déconnecter": "Sign out", "Supprimer définitivement mon compte": "Permanently delete my account", "Supprimer mon compte": "Delete my account",
    "Supprimer aussi mes attestations": "Also delete my certificates", "Continuer": "Continue", "Impossible de charger le cours.": "Unable to load the course.", "Page introuvable": "Page not found", "Introuvable": "Not found", "examen": "exam", "compte": "account",
    "Chaque carreau fait 1 km. Les lignes verticales sont numérotées 30 à 40 (Est), les horizontales 60 à 70 (Nord). Format à 6 chiffres : trois chiffres pour l'Est, trois pour le Nord.": "Each square is 1 km wide. The vertical lines are numbered 30 to 40 (Easting), the horizontal ones 60 to 70 (Northing). 6-digit format: three digits for the Easting, three for the Northing.",
    "Le nord est en haut. Les azimuts se mesurent dans le sens des aiguilles d'une montre.": "North is at the top. Azimuths are measured clockwise.",
    "Quel est l'azimut du point rouge, vu depuis vous (centre) ? (± 3° accepté)": "What is the azimuth of the red point, seen from you (centre)? (± 3° accepted)",
    "Saisissez trois chiffres pour l'Est et trois pour le Nord.": "Enter three digits for the Easting and three for the Northing.", "Saisissez un nombre de degrés.": "Enter a number of degrees.",
    "Créez un compte gratuit pour enregistrer votre avancement sur le serveur, le retrouver sur tous vos appareils, passer l'examen final et recevoir votre attestation en PDF.": "Create a free account to save your progress on the server, find it again on all your devices, take the final exam and receive your certificate as a PDF.",
    "Enregistrez votre progression sur le serveur, retrouvez-la sur tous vos appareils, passez l'examen final et recevez votre attestation en PDF.": "Save your progress on the server, find it again on all your devices, take the final exam and receive your certificate as a PDF.",
    "Aucune aide : sans cours, sans moteur de recherche. L'attestation n'a de valeur que si vous l'avez gagnée.": "No help: no course, no search engine. The certificate is only worth something if you earned it.",
    "Le nom de votre compte sera imprimé sur l'attestation. Il n'est pas vérifié par rapport à une pièce d'identité.": "Your account name will be printed on the certificate. It is not checked against an identity document.",
    "En cas d'échec, vous voyez les modules à revoir, pas les corrigés, puis vous pouvez recommencer avec un autre tirage.": "If you fail, you see the modules to review, not the answers, and you can then try again with a different draw.",
    "L'examen est réservé aux comptes : l'attestation est établie à votre nom et rattachée à votre progression. Créer un compte est gratuit.": "The exam is reserved for account holders: the certificate is issued in your name and linked to your progress. Creating an account is free.",
    "Le serveur n'a pas répondu. Réessayez plus tard.": "The server did not respond. Please try again later.",
    "Aucune attestation pour l'instant. Elle est délivrée à la réussite de l'examen final.": "No certificate yet. It is issued when you pass the final exam.",
    "La suppression efface votre compte et votre progression. Vos attestations déjà délivrées restent vérifiables, sauf si vous cochez la case ci-dessous.": "Deleting erases your account and your progress. Certificates already issued remain verifiable, unless you tick the box below.",
    "Données conservées : nom, adresse, progression et attestations ; suppression possible à tout moment depuis ce formulaire. Les progrès déjà faits sur cet appareil sont repris à la connexion.": "Data kept: name, address, progress and certificates; deletion possible at any time from this form. Progress already made on this device is picked up when you sign in.",
    "Un e-mail de confirmation vous est envoyé à l'inscription ; il permet aussi de réinitialiser votre mot de passe en cas d'oubli.": "A confirmation e-mail is sent when you register; e-mail also lets you reset your password if you forget it.",
    "Aucun e-mail n'est envoyé et l'adresse n'est pas vérifiée : elle sert d'identifiant. En cas d'oubli du mot de passe, contactez l'administrateur du site pour le réinitialiser.": "No e-mail is sent and the address is not verified: it serves as your identifier. If you forget your password, contact the site administrator to reset it.",
    "La réinitialisation par e-mail n'est pas configurée sur ce serveur : contactez l'administrateur du site.": "E-mail reset is not configured on this server: contact the site administrator.",
    "Si un compte existe pour cette adresse, un e-mail vient d'être envoyé (valable 1 heure). Pensez à vérifier les courriers indésirables.": "If an account exists for this address, an e-mail has just been sent (valid for 1 hour). Remember to check your spam folder.",
    "Indiquez l'adresse de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.": "Enter your account address: we will send you a link to choose a new password.",
    "Lien renvoyé : vérifiez votre boîte de réception (et les courriers indésirables).": "Link sent again: check your inbox (and your spam folder).", "Adresse déjà confirmée.": "Address already confirmed.",
    "Aucune attestation ne porte ce numéro. Vérifiez la saisie (format TXF-XXXX-XXXX-XXXX).": "No certificate has this number. Check what you typed (format TXF-XXXX-XXXX-XXXX).",
    "✓ Attestation authentique, délivrée par ce serveur TACTX.": "✓ Authentic certificate, issued by this TACTX server.", "✗ Cette attestation a été révoquée.": "✗ This certificate has been revoked.",
    /* messages du serveur destinés aux apprenants */
    "Adresse e-mail invalide.": "Invalid e-mail address.", "Connectez-vous à votre compte pour passer l'examen.": "Sign in to your account to take the exam.", "E-mail ou mot de passe incorrect.": "Incorrect e-mail or password.",
    "Indiquez votre nom complet (il sera imprimé sur l'attestation).": "Enter your full name (it will be printed on the certificate).", "L'envoi d'e-mails n'est pas configuré sur ce serveur.": "E-mail sending is not configured on this server.",
    "La réinitialisation par e-mail n'est pas configurée : contactez l'administrateur du site.": "E-mail reset is not configured: contact the site administrator.", "Le mot de passe doit faire au moins 10 caractères.": "The password must be at least 10 characters long.",
    "Le mot de passe ne doit pas être votre adresse e-mail.": "The password must not be your e-mail address.", "Le nouveau mot de passe doit faire au moins 10 caractères.": "The new password must be at least 10 characters long.",
    "Lien invalide ou expiré. Demandez un nouveau lien depuis votre compte.": "Invalid or expired link. Request a new link from your account.", "Lien invalide, expiré ou déjà utilisé. Refaites une demande.": "Invalid, expired or already used link. Please make a new request.",
    "Mot de passe actuel incorrect.": "Current password incorrect.", "Mot de passe incorrect.": "Incorrect password.", "Nom invalide.": "Invalid name.",
    "Trois examens ont déjà été remis ces dernières 24 heures. Révisez et revenez demain.": "Three exams have already been submitted in the last 24 hours. Revise and come back tomorrow.",
    "Trop d'essais. Réessayez dans quelques minutes.": "Too many attempts. Try again in a few minutes.", "Trop de créations de compte depuis cette adresse. Réessayez plus tard.": "Too many accounts created from this address. Try again later.",
    "Trop de demandes. Réessayez dans une heure.": "Too many requests. Try again in an hour.", "Trop de demandes. Réessayez plus tard.": "Too many requests. Try again later.", "Trop de tentatives d'examen. Réessayez plus tard.": "Too many exam attempts. Try again later.",
    "Un compte existe déjà avec cette adresse e-mail.": "An account already exists with this e-mail address.", "Attestation introuvable ou révoquée.": "Certificate not found or revoked.", "Attestation introuvable.": "Certificate not found.",
    "Non connecté.": "Not signed in.", "Module inconnu.": "Unknown module.", "Le MOOC n'est pas disponible.": "The course is not available.", "Content-Type JSON requis.": "JSON Content-Type required.", "JSON requis.": "JSON required.", "Contenu trop volumineux.": "Content too large."
  };

  /* fragments (remplacés dans un texte plus long, les plus longs d'abord) : parties fixes des phrases construites avec des valeurs */
  const FRAG = {
    "Connecté en tant que ": "Signed in as ", " · progression enregistrée sur le serveur.": " · progress saved on the server.", " · enregistré sur cet appareil seulement": " · saved on this device only", " accompli": " completed",
    "Reprendre : ": "Resume: ", " leçons · ": " lessons · ", "QCM à faire": "Quiz to take", " ✓": " ✓", "QCM ": "Quiz ", " · révoquée": " · revoked", " (mention)": " (distinction)",
    " questions tirées au sort (": " questions drawn at random (", " par parcours), ": " per track), ", " minutes, réponses corrigées par le serveur. Réussite à ": " minutes, answers marked by the server. Pass mark: ",
    " au total et au moins ": " overall and at least ", " dans chaque parcours ; mention à partir de ": " in each track; distinction from ", ". Vous recevez une attestation à numéro vérifiable.": ". You receive a certificate with a verifiable number.",
    "QCM de module réussis : ": "Module quizzes passed: ", ". Il est recommandé de tous les valider avant de vous présenter.": ". You are advised to pass them all before sitting the exam.",
    "LEÇON ": "LESSON ", " MIN": " MIN", " questions. Réussite à ": " questions. Pass mark: ", ". Les réponses sont corrigées par le serveur et expliquées.": ". Answers are marked by the server and explained.",
    " Module validé.": " Module passed.", " En dessous du seuil de ": " Below the pass mark of ", " : relisez les leçons et recommencez.": ": reread the lessons and try again.",
    "Donnez la référence à 6 chiffres ": "Give the 6-digit reference ", " (point cerclé en rouge).": " (point circled in red).", "Cliquez sur la carte à la position ": "Click on the map at position ",
    "Pas tout à fait. La référence était ": "Not quite. The reference was ", ". Rappel : lire d'abord vers la droite (Est), puis vers le haut (Nord).": ". Reminder: read right first (Easting), then up (Northing).",
    "Écart d'environ ": "Off by about ", " m. La bonne position est le cercle rouge.": " m. The right position is the red circle.", "Pas tout à fait. ": "Not quite. ",
    "L'azimut est ": "The azimuth is ", "Un repère est à l'azimut ": "A landmark lies at azimuth ", "Quel est le contre-azimut ?": "What is the back azimuth?",
    "Sur la carte, vous mesurez un azimut de ": "On the map you measure an azimuth of ", "° ; la déclinaison est Est de ": "°; the declination is East by ", "° ; la déclinaison est Ouest de ": "°; the declination is West by ",
    "Quel azimut magnétique réglez-vous sur la boussole ?": "Which magnetic azimuth do you set on the compass?", "Déclinaison Est : on soustrait": "East declination: subtract", "Déclinaison Ouest : on ajoute": "West declination: add",
    " questions : ": " questions: ", " sur la lecture de carte, ": " on map reading, ", " sur la survie, tirées au sort et dans un ordre propre à chaque tentative.": " on survival, drawn at random and in an order specific to each attempt.",
    " minutes. Une fois lancé, le chronomètre ne s'arrête pas.": " minutes. Once started, the timer does not stop.", "Réussite : ": "Pass mark: ", " dans chacun des deux parcours. Mention à partir de ": " in each of the two tracks. Distinction from ",
    "Validez le QCM de chaque module (70 % minimum) avant de passer l'examen. Restants : ": "Pass the quiz of each module (70% minimum) before taking the exam. Remaining: ",
    "L'attestation sera établie au nom de « ": "The certificate will be issued in the name of “", " ». Pour le corriger, modifiez-le dans votre compte avant de démarrer.": "”. To correct it, change it in your account before starting.",
    "Question ": "Question ", " sur ": " of ", " répondues": " answered", " sans réponse — confirmer l'envoi": " unanswered — confirm submission", " Retournez à l'accueil de l'examen.": " Go back to the exam home page.", " Vos réponses sont conservées, réessayez.": " Your answers are kept, try again.",
    "Score global : ": "Overall score: ", ". Lecture de carte : ": ". Map reading: ", " · Survie : ": " · Survival: ", ". Seuils : ": ". Thresholds: ", " au total et ": " overall and ", " par parcours.": " per track.",
    "Numéro d'attestation : ": "Certificate number: ", "a réussi l'examen final de la formation TACTX Field, parcours « Lecture de carte (militaire et outdoor) » et « Survie en milieu naturel »": "has passed the final exam of the TACTX Field course, tracks “Map reading (military and outdoor)” and “Survival in the wild”",
    ", avec mention": ", with distinction", "Délivrée le ": "Issued on ", "Vérification : ": "Verification: ", "Un lien de confirmation a été envoyé à ": "A confirmation link has been sent to ", " Il faut le suivre pour passer l'examen final.": " You must follow it to take the final exam.",
    " · inscrit le ": " · registered on ", " (mention)": " (distinction)", "Correction impossible : ": "Marking impossible: ", ". Le QCM nécessite la connexion au serveur.": ". The quiz requires a connection to the server.", "Erreur ": "Error ", "Cours v": "Course v",
    "N° ": "No. ", "le pont": "the bridge", "du pont": "of the bridge", "la chapelle": "the chapel", "de la chapelle": "of the chapel", "la ferme": "the farm", "de la ferme": "of the farm", "le col": "the pass", "du col": "of the pass",
    "la source": "the spring", "de la source": "of the spring", "le sommet": "the summit", "du sommet": "of the summit", "le gué": "the ford", "du gué": "of the ford", "le pylône": "the pylon", "du pylône": "of the pylon",
    "formation libre et gratuite": "free and open training", "Se connecter": "Sign in", "Formation — ": "Training — "
  };

  const norm = (k) => k;
  const keys = Object.keys(FRAG).sort((a, b) => b.length - a.length), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const FR = new RegExp(keys.map(esc).join("|"), "g");
  const tidy = (s) => s.replace(/(\d) %/g, "$1%");
  const tr = (s) => {
    if (!s || !/[A-Za-zÀ-ÿ%]/.test(s)) return s;
    const t = s.trim(); if (!t) return s;
    const ex = EXACT[t]; if (ex != null) return s.replace(t, () => tidy(ex));
    const out = tidy(s.replace(FR, (m) => FRAG[m])); return out;
  };
  const ATTR = ["placeholder", "aria-label", "title", "alt"];
  function fixNode(n) {
    if (n.nodeType === 3) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/i.test(n.tagName)) return;
    for (const a of ATTR) if (n.hasAttribute(a)) { const v = tr(n.getAttribute(a)); if (v !== n.getAttribute(a)) n.setAttribute(a, v); }
    for (let c = n.firstChild; c; c = c.nextSibling) fixNode(c);
  }
  const fixTitle = () => { const v = tr(document.title); if (v !== document.title) document.title = v; };
  const run = () => { fixNode(document.body); fixTitle(); };
  const obs = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") fixNode(m.target);
      else if (m.type === "attributes") { const v = tr(m.target.getAttribute(m.attributeName)); if (v !== m.target.getAttribute(m.attributeName)) m.target.setAttribute(m.attributeName, v); }
      else m.addedNodes.forEach(fixNode);
    }
    fixTitle();
  });
  const start = () => { run(); obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); const t = document.querySelector("title"); if (t) obs.observe(t, { childList: true, characterData: true, subtree: true }); };
  window.TMW_MOOC_EN = { tr, EXACT, FRAG, norm };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
