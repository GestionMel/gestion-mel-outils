/* Gestion Mel : dossier de l'employé (documents signés)
   © Gestion Mel 2026. Tous droits réservés.
   - GM.dossier.section(el, {recordToken, code, pin}) : liste et dépôt de documents dans la fiche employé
   - Bouton « Enregistrer dans le dossier de l'employé » dans les outils qui ont <body data-gm-dossier="Type de document">
*/
(function () {
  'use strict';
  var GM = window.GM = window.GM || {};
  if (GM.dossier) return;
  var URL_SB = 'https://ghwlhrhigkiuyhfbwnzh.supabase.co';
  var CLE_SB = 'sb_publishable_yhHJZkTrKuKawiX1JGOY8g_-V9eite5';
  var MORCEAU = 900000; // caractères base64 par morceau
  var MAX = 10 * 1024 * 1024;
  var ATTENDUS = ["Formulaire d'embauche", 'Dépôt direct', "Lettre d'offre", 'Contrat de travail', 'Code de conduite', 'Engagement de confidentialité', 'Politique signée', "Attestation (guide de l'employé)"];
  var TYPES = ['Contrat de travail', "Lettre d'offre", 'Code de conduite', "Formulaire d'embauche", 'Engagement de confidentialité',
    'Avertissement disciplinaire', 'Évaluation', 'Fin de probation', 'Demande de congé', 'Intégration', 'Plan de développement (PDI)', 'Autorisation (photos)', 'Description de poste', 'Lettre RH', "Test d'embauche", 'Vérification des références', 'Vérification des antécédents (consentement)', 'Plainte', 'Formation', "Attestation (guide de l'employé)", "Fin d'emploi", 'Dépôt direct', 'Politique signée', 'Autre'];

  function charger(src, test) {
    return new Promise(function (ok, ko) {
      if (test()) return ok();
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('chargement')); };
      document.head.appendChild(s);
    });
  }
  var client = null;
  function sb() {
    return charger('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', function () { return !!window.supabase; })
      .then(function () { if (!client) client = window.supabase.createClient(URL_SB, CLE_SB); return client; });
  }
  function appel(nom, args) {
    return sb().then(function (c) { return c.rpc(nom, args); }).then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function octets(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko'; }
  function msgErr(r) {
    var e = r && r.erreur;
    return e === 'mot_de_passe' ? 'Mot de passe incorrect.' : e === 'format' ? 'Format refusé : PDF, JPG ou PNG seulement.'
      : e === 'taille' ? 'Fichier trop lourd (10 Mo au maximum).' : e === 'limite' ? 'Ce dossier contient déjà le nombre maximum de documents.'
      : e === 'acces' ? 'Accès refusé.' : e === 'bloque' ? 'Trop d\'essais. Réessayez dans quelques minutes.'
      : 'Une erreur est survenue. Vérifiez votre connexion Internet et réessayez.';
  }
  function versBase64(blob) {
    return new Promise(function (ok, ko) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = ko; r.readAsDataURL(blob);
    });
  }
  function versBlob(b64, mime) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: mime });
  }

  /* ---------- API ---------- */
  function televerser(o, progres) {
    // o : recordToken, pin, blob, type, titre, date, nomFichier, source
    if (o.blob.size > MAX) return Promise.reject({ erreur: 'taille' });
    return versBase64(o.blob).then(function (b64) {
      var nb = Math.max(1, Math.ceil(b64.length / MORCEAU));
      return appel('doc_creer', { p_record_token: o.recordToken, p_pin: o.pin, p_type: o.type, p_titre: o.titre, p_date: o.date || null,
        p_nom_fichier: o.nomFichier || null, p_mime: o.blob.type, p_taille: o.blob.size, p_nb_morceaux: nb, p_source: o.source || 'depot' })
        .then(function (r) {
          if (!r || !r.ok) throw r;
          var id = r.id, i = 0;
          function suivant() {
            if (i >= nb) return Promise.resolve(id);
            return appel('doc_morceau', { p_record_token: o.recordToken, p_pin: o.pin, p_doc_id: id, p_idx: i, p_data: b64.slice(i * MORCEAU, (i + 1) * MORCEAU) })
              .then(function (r2) { if (!r2 || !r2.ok) throw r2; i++; if (progres) progres(i / nb); return suivant(); });
          }
          return suivant();
        });
    });
  }
  function lister(rec, code, pin) { return appel('doc_liste', { p_record_token: rec, p_code: code || null, p_pin: pin || null }); }
  function lire(rec, code, pin, doc) {
    var parts = [], i = 0;
    function suivant() {
      if (i >= doc.nb_morceaux) return Promise.resolve(versBlob(parts.join(''), doc.mime));
      return appel('doc_lire_morceau', { p_record_token: rec, p_code: code || null, p_pin: pin || null, p_doc_id: doc.id, p_idx: i })
        .then(function (r) { if (!r || !r.ok) throw r; parts.push(r.data); i++; return suivant(); });
    }
    return suivant();
  }
  function supprimer(rec, pin, id) { return appel('doc_supprimer', { p_record_token: rec, p_pin: pin, p_doc_id: id }); }

  /* ---------- Styles ---------- */
  var css = '.gmd{font-family:inherit}.gmd-liste{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}' +
    '.gmd-doc{display:flex;align-items:center;gap:12px;border:1.5px solid #d0dff0;border-radius:8px;padding:10px 12px;background:#fff}' +
    '.gmd-ico{font-size:1.4rem;flex:0 0 auto}.gmd-info{flex:1;min-width:0}.gmd-t{font-weight:600;font-size:.9rem;overflow:hidden;text-overflow:ellipsis}' +
    '.gmd-m{font-size:.76rem;color:#5a6a80}.gmd-b{border:1.5px solid #1a6abf;background:#fff;color:#1a6abf;border-radius:6px;padding:6px 10px;font-size:.78rem;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap}' +
    '.gmd-b.p{background:#1a6abf;color:#fff}.gmd-b.r{border-color:#e0b4b4;color:#b42318}.gmd-vide{font-size:.85rem;color:#5a6a80;padding:10px;background:#f4f8ff;border-radius:8px}' +
    '.gmd-form{border:2px dashed #1a6abf;border-radius:10px;padding:14px;background:#f4f8ff}.gmd-form h4{font-size:.9rem;margin:0 0 10px;color:#0d1b2a}' +
    '.gmd-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.gmd-f{display:flex;flex-direction:column;gap:4px;min-width:0}.gmd-f.full{grid-column:1/-1}' +
    '.gmd-f label{font-size:.72rem;font-weight:600;color:#5a6a80;text-transform:uppercase;letter-spacing:.4px}' +
    '.gmd-f input,.gmd-f select{width:100%;box-sizing:border-box;min-width:0;border:1.5px solid #d0dff0;border-radius:6px;padding:8px 10px;font-size:.88rem;font-family:inherit;background:#fff}' +
    '.gmd-pr{height:8px;border-radius:4px;background:#e3eefc;overflow:hidden;margin-top:10px;display:none}.gmd-pr i{display:block;height:100%;width:0;background:#1a6abf;transition:width .2s}' +
    '.gmd-msg{font-size:.84rem;margin-top:8px;display:none;padding:8px 12px;border-radius:6px}.gmd-msg.ok{display:block;background:#eaf6ef;color:#14532d}.gmd-msg.err{display:block;background:#fde8e8;color:#b42318}' +
    '.gmd-note{font-size:.76rem;color:#5a6a80;margin-top:8px;line-height:1.5}' +
    '.gmd-fond{position:fixed;inset:0;background:rgba(13,27,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.gmd-boite{box-sizing:border-box;background:#fff;border-radius:12px;max-width:480px;width:100%;padding:22px;overflow-x:hidden;box-shadow:0 10px 40px rgba(0,0,0,.25);max-height:90vh;overflow:auto;font-family:"Segoe UI",Arial,sans-serif}' +
    '.gmd-boite h3{margin:0 0 6px;font-size:1.05rem;color:#0d1b2a}.gmd-boite p{font-size:.84rem;color:#3a4a5c;line-height:1.5;margin:0 0 12px}' +
    '.gmd-emps{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto;margin-bottom:10px}' +
    '.gmd-emp{text-align:left;border:1.5px solid #d0dff0;background:#fff;border-radius:7px;padding:9px 12px;cursor:pointer;font-size:.88rem;font-family:inherit}' +
    '.gmd-emp.on{border-color:#1a6abf;background:#e6f0fc;font-weight:600}.gmd-emp.vide{color:#8a9ab0;font-style:italic}.gmd-plus{width:100%;border:1.5px dashed #1a6abf;background:#f4f8ff;color:#1a6abf;border-radius:7px;padding:9px 12px;cursor:pointer;font-size:.88rem;font-weight:600;font-family:inherit;text-align:left;margin-bottom:10px}.gmd-nouv{border:1.5px solid #1a6abf;border-radius:8px;padding:12px;background:#f4f8ff;margin-bottom:12px}.gmd-nouv h4{margin:0 0 8px;font-size:.88rem;color:#0d1b2a}.gmd-nouv .gmd-act{margin-top:10px}'+
    '.gmd-act{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}' +
    'body.gm-capture .gm-ctl,body.gm-capture .gm-barre,body.gm-capture .gm-aide-edit,body.gm-capture .gm-x,body.gm-capture .gm-add,body.gm-capture .gm-sig-eff,body.gm-capture .gm-sig-note,body.gm-capture .no-print,body.gm-capture .actions{display:none!important}' +
    '.gmd-att{border:1.5px solid #d0dff0;border-radius:8px;padding:10px 12px;margin-bottom:12px;background:#f8fbff}.gmd-att h5{margin:0 0 8px;font-size:.78rem;color:#5a6a80;text-transform:uppercase;letter-spacing:.5px}' +
    '.gmd-chips{display:flex;flex-wrap:wrap;gap:6px}.gmd-chip{font-size:.78rem;border-radius:20px;padding:4px 10px;border:1px solid #e0b4b4;background:#fdf2f2;color:#8a2a1f}.gmd-chip.ok{border-color:#b7e0c6;background:#eaf6ef;color:#14532d}' +
    '.mode-employe .gmd-bas,.mode-employe #gmBtnDossier{display:none!important}' +
    '@media(max-width:600px){.gmd-g{grid-template-columns:1fr}.gmd-doc{flex-wrap:wrap}}@media print{.gmd-form,.gmd-b{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function ouvrirBlob(blob, nom) {
    var u = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener';
    if (nom) a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  function titreSigne(t) { t = String(t || 'Document'); if (/sign[ée]/i.test(t) || t === 'Autre') return t;
    return t + (/^(Évaluation|Lettre|Formation|Plainte|Intégration|Fin |Demande|Autorisation|Description|Vérification|Attestation)/.test(t) ? ' signée' : ' signé'); }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- Section dans la fiche employé ---------- */
  function section(el, ctx) {
    // ctx : recordToken, code, pin (gestionnaire), nomEmploye
    el.innerHTML = '<div class="gmd"><div class="gmd-liste"><div class="gmd-vide">Chargement des documents...</div></div><div class="gmd-zone"></div></div>';
    var liste = el.querySelector('.gmd-liste'), zone = el.querySelector('.gmd-zone');
    function rafraichir() {
      return lister(ctx.recordToken, ctx.code, ctx.pin).then(function (r) {
        if (!r || !r.ok) { liste.innerHTML = '<div class="gmd-vide">' + esc(msgErr(r)) + '</div>'; return; }
        var docs = r.documents || [];
        var presents = {}; docs.forEach(function (d) { presents[d.type] = true; });
        var faits = ATTENDUS.filter(function (t) { return presents[t]; }).length;
        var att = '<div class="gmd-att"><h5>Documents attendus : ' + faits + ' sur ' + ATTENDUS.length + '</h5><div class="gmd-chips">' + ATTENDUS.map(function (t) {
          return '<span class="gmd-chip' + (presents[t] ? ' ok' : '') + '">' + (presents[t] ? '✅ ' : '⬜ ') + esc(t) + '</span>'; }).join('') + '</div></div>';
        if (!docs.length) liste.innerHTML = att + '<div class="gmd-vide">Aucun document dans ce dossier pour le moment.</div>';
        else liste.innerHTML = att + docs.map(function (d, k) {
          var ico = d.mime === 'application/pdf' ? '📄' : '🖼️';
          var dt = d.date ? new Date(d.date + 'T12:00:00').toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
          return '<div class="gmd-doc"><span class="gmd-ico">' + ico + '</span><div class="gmd-info"><div class="gmd-t">' + esc(d.titre) + '</div><div class="gmd-m">' + esc(d.type) + (dt ? ' · ' + dt : '') + ' · ' + octets(d.taille) + (d.source === 'signature' ? ' · signé à l\'écran' : '') + '</div></div>' +
            '<button type="button" class="gmd-b p" data-ouv="' + k + '">Ouvrir</button>' + (r.gest ? '<button type="button" class="gmd-b r" data-sup="' + k + '" title="Supprimer">🗑️</button>' : '') + '</div>';
        }).join('');
        liste.querySelectorAll('[data-ouv]').forEach(function (b) {
          b.addEventListener('click', function () {
            var d = docs[+b.dataset.ouv]; b.disabled = true; b.textContent = '...';
            lire(ctx.recordToken, ctx.code, ctx.pin, d).then(function (blob) { ouvrirBlob(blob, d.nom_fichier || (d.titre + (d.mime === 'application/pdf' ? '.pdf' : ''))); })
              .catch(function (e) { alert(msgErr(e)); }).then(function () { b.disabled = false; b.textContent = 'Ouvrir'; });
          });
        });
        liste.querySelectorAll('[data-sup]').forEach(function (b) {
          b.addEventListener('click', function () {
            var d = docs[+b.dataset.sup];
            if (!confirm('Supprimer définitivement « ' + d.titre + ' » du dossier? Cette action ne peut pas être annulée.')) return;
            supprimer(ctx.recordToken, ctx.pin, d.id).then(function (r2) { if (!r2 || !r2.ok) alert(msgErr(r2)); rafraichir(); });
          });
        });
        if (r.gest && !zone.innerHTML) formulaire();
      }).catch(function (e) {
        console.error(e);
        liste.innerHTML = '<div class="gmd-vide">' + (e && (e.code === 'PGRST202' || /function/i.test(e.message || '')) ? 'Le dossier de documents n\'est pas encore activé.' : esc(msgErr(e))) + '</div>';
      });
    }
    function formulaire() {
      zone.innerHTML = '<div class="gmd-form"><h4>📎 Ajouter un document au dossier</h4><div class="gmd-g">' +
        '<div class="gmd-f full"><label>Fichier (PDF, JPG ou PNG, 10 Mo au maximum)</label><input type="file" class="gmd-fic" accept="image/*,application/pdf"></div>' +
        '<div class="gmd-f"><label>Type de document</label><select class="gmd-type">' + TYPES.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
        '<div class="gmd-f"><label>Date du document</label><input type="date" class="gmd-date" value="' + aujourdhui() + '"></div>' +
        '<div class="gmd-f full"><label>Titre</label><input type="text" class="gmd-titre" placeholder="Ex. : Contrat de travail signé"></div></div>' +
        '<div style="margin-top:12px;"><button type="button" class="gmd-b p gmd-go">⬆️ Déposer dans le dossier</button></div>' +
        '<div class="gmd-pr"><i></i></div><div class="gmd-msg"></div>' +
        '<div class="gmd-note">Sur une tablette ou un cellulaire, vous pouvez prendre en photo un document signé sur papier. Les documents sont protégés par votre mot de passe ; l\'employé(e) peut les consulter avec son mot de passe employé, sans pouvoir les modifier ni les supprimer.</div></div>';
      var fic = zone.querySelector('.gmd-fic'), titre = zone.querySelector('.gmd-titre'), type = zone.querySelector('.gmd-type');
      type.addEventListener('change', function () { if (!titre.dataset.touche) titre.value = titreSigne(type.value); });
      titre.addEventListener('input', function () { titre.dataset.touche = '1'; });
      titre.value = titreSigne(type.value);
      zone.querySelector('.gmd-go').addEventListener('click', function () {
        var f = fic.files && fic.files[0], msg = zone.querySelector('.gmd-msg'), pr = zone.querySelector('.gmd-pr'), bar = pr.querySelector('i'), go = this;
        msg.className = 'gmd-msg';
        if (!f) { msg.className = 'gmd-msg err'; msg.textContent = 'Choisissez d\'abord un fichier.'; return; }
        if (['application/pdf', 'image/jpeg', 'image/png'].indexOf(f.type) < 0) { msg.className = 'gmd-msg err'; msg.textContent = msgErr({ erreur: 'format' }); return; }
        if (f.size > MAX) { msg.className = 'gmd-msg err'; msg.textContent = msgErr({ erreur: 'taille' }); return; }
        go.disabled = true; pr.style.display = 'block'; bar.style.width = '5%';
        televerser({ recordToken: ctx.recordToken, pin: ctx.pin, blob: f, type: type.value, titre: titre.value.trim() || type.value, date: zone.querySelector('.gmd-date').value, nomFichier: f.name }, function (p) { bar.style.width = Math.round(5 + p * 95) + '%'; })
          .then(function () { msg.className = 'gmd-msg ok'; msg.textContent = '✅ Document déposé dans le dossier.'; fic.value = ''; delete titre.dataset.touche; titre.value = titreSigne(type.value); rafraichir(); })
          .catch(function (e) { console.error(e); msg.className = 'gmd-msg err'; msg.textContent = msgErr(e); })
          .then(function () { go.disabled = false; setTimeout(function () { pr.style.display = 'none'; bar.style.width = '0'; }, 800); });
      });
    }
    return rafraichir();
  }

  /* ---------- Envoyer la page signée vers le dossier ---------- */
  function boite(html) {
    var f = document.createElement('div'); f.className = 'gmd-fond gm-ctl'; f.innerHTML = '<div class="gmd-boite">' + html + '</div>';
    document.body.appendChild(f); return f;
  }
  function genererPdf(opts) {
    var classe = opts && opts.classe;
    return charger('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', function () { return !!window.html2pdf; }).then(function () {
      if (GM.edition) GM.edition(false);
      if (GM.preparerImpression) GM.preparerImpression();
      document.body.classList.add('gm-capture'); if (classe) document.body.classList.add(classe);
      // reproduire la mise en page d'impression pendant la capture
      var txt = '';
      Array.prototype.forEach.call(document.styleSheets, function (sh) {
        var regles; try { regles = sh.cssRules; } catch (e) { return; }
        Array.prototype.forEach.call(regles || [], function (r) {
          if (r.media && /print/.test(r.media.mediaText || '') && r.cssRules) Array.prototype.forEach.call(r.cssRules, function (x) { txt += x.cssText + '\n'; });
        });
      });
      var simu = document.createElement('style'); simu.id = 'gmPrintSim'; simu.textContent = txt; document.head.appendChild(simu);
      var cible = document.querySelector('[data-gm-pdf]') || document.querySelector('.container') || document.body;
      // les exemples gris (« ex. : 20 $/h ») ne doivent pas paraître dans le PDF
      var exemples = [];
      Array.prototype.forEach.call(cible.querySelectorAll('input[placeholder],textarea[placeholder]'), function (el) { if (!el.value) { exemples.push([el, el.getAttribute('placeholder')]); el.setAttribute('placeholder', ''); } });
      var nettoyer = function () { document.body.classList.remove('gm-capture'); if (classe) document.body.classList.remove(classe); simu.remove(); exemples.forEach(function (x) { x[0].setAttribute('placeholder', x[1]); }); };
      var opt = { margin: [8, 8, 10, 8], filename: 'document.pdf', image: { type: 'jpeg', quality: 0.92 }, html2canvas: { scale: 1.6, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.gm-sig', 'tr', '.sig-block', '.signature-section'] } };
      return window.html2pdf().set(opt).from(cible).outputPdf('blob').then(function (b) {
        nettoyer(); return new Blob([b], { type: 'application/pdf' });
      }, function (e) { nettoyer(); throw e; });
    });
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function decouper(nom) { var m = String(nom || '').trim().split(/\s+/); if (!m[0]) return ['', '']; return [m[0], m.slice(1).join(' ')]; }
  function dateCourte(iso) { try { return new Date(iso).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function trier(l) { return l.slice().sort(function (a, b) { if (!a.nom_complet !== !b.nom_complet) return a.nom_complet ? -1 : 1; return norm(a.nom_complet).localeCompare(norm(b.nom_complet)); }); }
  /* Nom et poste de l'employé(e) inscrits dans le document ouvert (pour le choisir d'avance) */
  function employeCourant() {
    try { if (typeof GM.employeCourant === 'function') { var r = GM.employeCourant() || {}; if (r.nom) return { nom: String(r.nom).trim(), poste: String(r.poste || '').trim() }; } } catch (e) {}
    var ids = ['f_employe', 'f_nomEmploye', 'nomEmp', 'nom_employe', 'nomEmploye', 'cand_nom'], el = null;
    for (var i = 0; i < ids.length && !(el && el.value); i++) el = document.getElementById(ids[i]);
    if (!(el && el.value)) el = document.querySelector('[data-i="nom"]');
    if (!(el && el.value)) { var pr = document.getElementById('prenom') || document.getElementById('dd_prenom'), nm = document.getElementById('nom') || document.getElementById('dd_nom'); if (pr && nm && pr.value && nm.value) el = { value: pr.value + ' ' + nm.value }; }
    var po = document.getElementById('f_poste') || document.getElementById('f_titrePoste') || document.querySelector('[data-i="poste"]') || document.getElementById('poste');
    return { nom: el && el.value ? el.value.trim() : '', poste: po && po.value ? po.value.trim() : '' };
  }
  function versDossier(typeDoc, mode) {
    var voir = mode === 'voir', opts = (mode && typeof mode === 'object') ? mode : null;
    if (!voir && !opts && typeof GM.avantDossier === 'function') {
      var av; try { av = GM.avantDossier(); } catch (e) { console.error(e); av = true; }
      Promise.resolve(av).then(function (x) { if (x === false || x == null) return; versDossier(typeDoc, x === true ? {} : x); });
      return;
    }
    var owner = null;
    try { owner = localStorage.getItem('gestionmel_clinique_token'); } catch (e) {}
    if (!owner) { alert('Pour relier cet appareil à votre clinique, ouvrez d\'abord l\'outil « Fiche d\'information employé » une fois sur cet appareil (dans votre portail), puis revenez ici.'); return; }
    var sigs = Array.prototype.filter.call(document.querySelectorAll('.gm-sig'), function (z) { return z.offsetParent !== null && !z.closest('.gmd-fond,.gm-ctl,[hidden]'); }), vides = 0;
    sigs.forEach(function (z) { if (z.estVide && z.estVide()) vides++; });
    var f = boite((voir ? '<h3>📂 Dossier de l\'employé</h3><p>Consultez les documents déposés dans le dossier d\'un(e) employé(e), ouvrez-les ou ajoutez-en.' :
      '<h3>📁 Enregistrer dans le dossier de l\'employé</h3><p>Une copie PDF de ce document, avec les signatures, sera déposée dans le dossier de l\'employé(e), dans la « Fiche d\'information employé ».' +
      (sigs.length && vides ? '<br><strong>⚠️ ' + vides + ' zone' + (vides > 1 ? 's' : '') + ' de signature vide' + (vides > 1 ? 's' : '') + '.</strong>' : '')) + '</p>' +
      '<div class="gmd-f"><label>Mot de passe gestionnaire</label><input type="password" class="gmd-pin" autocomplete="current-password"></div>' +
      '<div class="gmd-msg"></div><div class="gmd-act"><button type="button" class="gmd-b gmd-ann">Annuler</button><button type="button" class="gmd-b p gmd-ok">Continuer</button></div>');
    var pinEl = f.querySelector('.gmd-pin'), msg = f.querySelector('.gmd-msg');
    setTimeout(function () { pinEl.focus(); }, 50);
    f.querySelector('.gmd-ann').onclick = function () { f.remove(); };
    function etape2(pin, fiches) {
      var choix = null, courant = employeCourant();
      fiches = trier(fiches);
      f.querySelector('.gmd-boite').innerHTML = '<h3>📁 Choisir l\'employé(e)</h3>' +
        '<div class="gmd-zl"></div>' +
        '<div class="gmd-g"><div class="gmd-f"><label>Type</label><select class="gmd-type">' + TYPES.map(function (t) { return '<option' + (t === typeDoc ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
        '<div class="gmd-f"><label>Date</label><input type="date" class="gmd-date" value="' + aujourdhui() + '"></div>' +
        '<div class="gmd-f full"><label>Titre</label><input type="text" class="gmd-titre" value="' + esc((opts && opts.titre) || titreSigne(typeDoc || 'Document')) + '"></div></div>' +
        '<div class="gmd-pr"><i></i></div><div class="gmd-msg"></div><div class="gmd-act"><button type="button" class="gmd-b gmd-ann">' + (voir ? 'Fermer' : 'Annuler') + '</button><button type="button" class="gmd-b gmd-voir"' + (voir ? ' style="background:#1a6abf;color:#fff"' : '') + ' disabled>📂 Voir son dossier</button><button type="button" class="gmd-b p gmd-ok" disabled>Enregistrer</button></div>';
      var ok = f.querySelector('.gmd-ok'), vo = f.querySelector('.gmd-voir'), m2 = f.querySelector('.gmd-msg'), pr = f.querySelector('.gmd-pr'), bar = pr.querySelector('i');
      if (voir) { f.querySelector('.gmd-g').style.display = 'none'; ok.style.display = 'none'; }
      function ouvrirDossier() {
        if (!choix) return;
        var bx = f.querySelector('.gmd-boite'); bx.style.maxWidth = '660px';
        bx.innerHTML = '<h3>📂 Dossier de ' + esc(choix.nom_complet || 'l\'employé(e)') + '</h3>' + (choix.poste ? '<p>' + esc(choix.poste) + '</p>' : '') + '<div class="gmd-vue"></div>' +
          '<div class="gmd-act"><button type="button" class="gmd-b gmd-ret">← Autre employé(e)</button><button type="button" class="gmd-b p gmd-fin">Fermer</button></div>';
        section(bx.querySelector('.gmd-vue'), { recordToken: choix.record_token, pin: pin, nomEmploye: choix.nom_complet });
        bx.querySelector('.gmd-fin').onclick = function () { f.remove(); };
        bx.querySelector('.gmd-ret').onclick = function () { bx.style.maxWidth = ''; etape2(pin, fiches); };
      }
      if (vo) vo.onclick = ouvrirDossier;
      f.querySelector('.gmd-ann').onclick = function () { f.remove(); };
      function choisir(k) {
        f.querySelectorAll('.gmd-emp').forEach(function (x) { x.classList.toggle('on', +x.dataset.k === k); });
        choix = fiches[k]; ok.disabled = false; if (vo) vo.disabled = false;
        var mm = f.querySelector('.gmd-boite > .gmd-msg'); if (mm.dataset.avert) { mm.className = 'gmd-msg'; mm.style.cssText = ''; delete mm.dataset.avert; }
      }
      function dessinerListe(sel) {
        var zl = f.querySelector('.gmd-zl');
        zl.innerHTML = (fiches.length ? '<div class="gmd-emps">' + fiches.map(function (x, k) {
            return '<button type="button" class="gmd-emp' + (x.nom_complet ? '' : ' vide') + '" data-k="' + k + '">' + (x.nom_complet ? esc(x.nom_complet) : 'Fiche vide, sans nom' + (x.maj ? ' (' + esc(dateCourte(x.maj)) + ')' : '')) + (x.poste ? ' <span style="color:#5a6a80;font-weight:400;">· ' + esc(x.poste) + '</span>' : '') + '</button>';
          }).join('') + '</div>' : '<p>Aucune fiche d\'employé pour le moment. Ajoutez l\'employé(e) ci-dessous : sa fiche sera créée en même temps.</p>') +
          '<button type="button" class="gmd-plus">➕ Ajouter un(e) employé(e) qui n\'a pas encore de fiche</button><div class="gmd-nz"></div>';
        zl.querySelectorAll('.gmd-emp').forEach(function (b) { b.onclick = function () { choisir(+b.dataset.k); }; });
        zl.querySelector('.gmd-plus').onclick = function () { formNouveau(); };
        if (sel != null) { choisir(sel); var e = zl.querySelector('.gmd-emp.on'); if (e) e.scrollIntoView({ block: 'nearest' }); }
      }
      function formNouveau() {
        var nz = f.querySelector('.gmd-nz'), pr0 = decouper(courant.nom);
        f.querySelector('.gmd-plus').style.display = 'none';
        nz.innerHTML = '<div class="gmd-nouv"><h4>➕ Nouvel(le) employé(e)</h4><div class="gmd-g">' +
          '<div class="gmd-f"><label>Prénom</label><input type="text" class="gmd-np" value="' + esc(pr0[0]) + '"></div>' +
          '<div class="gmd-f"><label>Nom de famille</label><input type="text" class="gmd-nn" value="' + esc(pr0[1]) + '"></div>' +
          '<div class="gmd-f full"><label>Poste</label><input type="text" class="gmd-npo" value="' + esc(courant.poste || '') + '" placeholder="Ex. : Hygiéniste dentaire"></div>' +
          '<div class="gmd-f full"><label>Courriel (facultatif)</label><input type="email" class="gmd-nc" placeholder="courriel@exemple.com"></div></div>' +
          '<p class="gmd-note">Sa « Fiche d\'information employé » est créée avec ces informations. Le reste pourra être rempli plus tard, par vous ou par l\'employé(e).</p>' +
          '<div class="gmd-msg gmd-nm"></div><div class="gmd-act"><button type="button" class="gmd-b gmd-nann">Annuler</button><button type="button" class="gmd-b p gmd-nok">Créer la fiche</button></div></div>';
        var np = nz.querySelector('.gmd-np'), nn = nz.querySelector('.gmd-nn'), npo = nz.querySelector('.gmd-npo'), nc = nz.querySelector('.gmd-nc'), nm = nz.querySelector('.gmd-nm'), nok = nz.querySelector('.gmd-nok');
        setTimeout(function () { (np.value ? nn.value ? npo : nn : np).focus(); }, 30);
        nz.querySelector('.gmd-nann').onclick = function () { nz.innerHTML = ''; f.querySelector('.gmd-plus').style.display = ''; };
        nok.onclick = function () {
          var pre = np.value.trim(), nom = nn.value.trim(), courr = nc.value.trim();
          if (!pre || !nom) { nm.className = 'gmd-msg err gmd-nm'; nm.textContent = 'Inscrivez le prénom et le nom de famille.'; return; }
          if (courr && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(courr)) { nm.className = 'gmd-msg err gmd-nm'; nm.textContent = 'L\'adresse courriel ne semble pas valide.'; return; }
          var complet = pre + ' ' + nom;
          if (fiches.some(function (x) { return norm(x.nom_complet) === norm(complet); }) && !confirm('Une fiche existe déjà au nom de « ' + complet + ' ». Créer une 2e fiche quand même?')) return;
          nok.disabled = true; nm.className = 'gmd-msg ok gmd-nm'; nm.textContent = 'Création de la fiche...';
          var a = new Uint32Array(2); crypto.getRandomValues(a);
          var codeTemp = 'g' + a[0].toString(36) + a[1].toString(36);
          appel('fiche_creer', { p_owner_token: owner, p_code: codeTemp }).then(function (r) {
            if (!r || !r.ok) throw r;
            var det = { f_prenom: pre, f_nom: nom, f_titrePoste: npo.value.trim(), f_courriel: courr };
            return appel('fiche_sauver', { p_record_token: r.record_token, p_code: null, p_pin: pin, p_nom_complet: complet, p_poste: npo.value.trim() || null, p_details: det })
              .then(function (r2) { if (!r2 || !r2.ok) throw r2; return r.record_token; });
          }).then(function (tok) {
            fiches.push({ record_token: tok, nom_complet: complet, poste: npo.value.trim() || null, maj: new Date().toISOString() });
            fiches = trier(fiches);
            var k = -1; fiches.forEach(function (x, i) { if (x.record_token === tok) k = i; });
            dessinerListe(k);
            var m = f.querySelector('.gmd-boite > .gmd-msg'); m.className = 'gmd-msg ok'; m.textContent = '✅ Fiche de ' + complet + ' créée. Vous pouvez maintenant enregistrer le document.';
          }).catch(function (e) { console.error(e); nok.disabled = false; nm.className = 'gmd-msg err gmd-nm'; nm.textContent = msgErr(e); });
        };
      }
      var pre = -1;
      if (courant.nom) fiches.forEach(function (x, i) { if (pre < 0 && norm(x.nom_complet) === norm(courant.nom)) pre = i; });
      dessinerListe(pre >= 0 ? pre : null);
      if (pre < 0 && courant.nom && !fiches.some(function (x) { return norm(x.nom_complet) === norm(courant.nom); })) {
        var m0 = f.querySelector('.gmd-boite > .gmd-msg'); m0.className = 'gmd-msg ok'; m0.style.background = '#fff8e6'; m0.style.color = '#7a4b00'; m0.dataset.avert = '1';
        m0.textContent = 'Aucune fiche au nom de « ' + courant.nom + ' ». Choisissez la bonne fiche ou ajoutez l\'employé(e).';
      }
      ok.onclick = function () {
        if (!choix) return;
        ok.disabled = true; m2.className = 'gmd-msg ok'; m2.textContent = 'Préparation du PDF...'; pr.style.display = 'block'; bar.style.width = '5%';
        var titre = f.querySelector('.gmd-titre').value.trim() || typeDoc, type = f.querySelector('.gmd-type').value, date = f.querySelector('.gmd-date').value;
        f.style.display = 'none';
        genererPdf(opts).then(function (blob) {
          f.style.display = ''; m2.textContent = 'Envoi dans le dossier...';
          return televerser({ recordToken: choix.record_token, pin: pin, blob: blob, type: type, titre: titre, date: date, nomFichier: titre.replace(/[\\/:*?"<>|]/g, '') + '.pdf', source: 'signature' }, function (p) { bar.style.width = Math.round(5 + p * 95) + '%'; });
        }).then(function () {
          f.querySelector('.gmd-boite').innerHTML = '<h3>✅ Document enregistré</h3><p>« ' + esc(titre) + ' » est maintenant dans le dossier de ' + esc(choix.nom_complet || 'l\'employé(e)') + '. Vous le retrouverez dans la « Fiche d\'information employé », section Documents.</p><div class="gmd-act"><button type="button" class="gmd-b p gmd-fin">Fermer</button></div>';
          f.querySelector('.gmd-fin').onclick = function () { f.remove(); };
        }).catch(function (e) {
          console.error(e); f.style.display = ''; ok.disabled = false; m2.className = 'gmd-msg err'; m2.textContent = msgErr(e); pr.style.display = 'none';
        });
      };
    }
    f.querySelector('.gmd-ok').onclick = function () {
      var b = this; if (!pinEl.value) { pinEl.focus(); return; }
      b.disabled = true; msg.className = 'gmd-msg';
      appel('fiche_liste', { p_owner_token: owner, p_pin: pinEl.value }).then(function (r) {
        if (!r || !r.ok) throw r;
        etape2(pinEl.value, r.fiches || []);
      }).catch(function (e) { console.error(e); b.disabled = false; msg.className = 'gmd-msg err'; msg.textContent = msgErr(e); });
    };
    pinEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') f.querySelector('.gmd-ok').click(); });
  }

  GM.dossier = { section: section, versDossier: versDossier, voirDossier: function () { versDossier(null, 'voir'); }, televerser: televerser, lister: lister, lire: lire, genererPdf: genererPdf };

  function ajouterBouton() {
    var type = document.body.getAttribute('data-gm-dossier');
    if (!type) return;
    var go = function () {
      var barre = document.getElementById('gmBarre');
      var b = document.createElement('button'); b.type = 'button'; b.id = 'gmBtnDossier'; b.textContent = '📁 Enregistrer dans le dossier de l\'employé';
      b.addEventListener('click', function () { versDossier(document.body.getAttribute('data-gm-dossier') || type); });
      if (barre) { var p = document.getElementById('gmBtnPrint'); barre.insertBefore(b, p || null); }
      // En bas de l'outil, là où on termine le document : enregistrer et voir le dossier
      var z = document.createElement('div'); z.className = 'gm-ctl no-print gmd-bas'; z.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:22px 0 10px;';
      var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'gmd-b p'; b2.style.cssText = 'padding:12px 20px;font-size:.95rem;';
      b2.textContent = '📁 Enregistrer dans le dossier de l\'employé';
      b2.addEventListener('click', function () { versDossier(document.body.getAttribute('data-gm-dossier') || type); });
      var b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'gmd-b'; b3.style.cssText = 'padding:12px 20px;font-size:.95rem;';
      b3.textContent = '📂 Voir le dossier d\'un(e) employé(e)';
      b3.addEventListener('click', function () { versDossier(null, 'voir'); });
      z.appendChild(b2); z.appendChild(b3);
      if (!barre) b.style.display = 'none';
      var cible = document.querySelector('[data-gm-dossier-bas]');
      if (cible) cible.appendChild(z);
      else {
        var c = document.querySelector('[data-gm-pdf]') || document.querySelector('.container') || document.querySelector('.page-wrap') || document.body;
        var pied = c.querySelector(':scope > .footer-note, :scope > .footer, :scope > footer, :scope > .bas-page, :scope > .copyright');
        if (pied) c.insertBefore(z, pied); else c.appendChild(z);
      }
    };
    setTimeout(go, 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajouterBouton); else ajouterBouton();
})();
