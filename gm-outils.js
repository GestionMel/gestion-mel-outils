/* Gestion Mel : modules partagés des outils
   © Gestion Mel 2026. Tous droits réservés.
   - Listes modulaires : ajouter, retirer, modifier (data-gm-list="sélecteur des éléments")
   - Zone de signature au doigt, au stylet ou à la souris (.gm-sig)
   - Boutons Imprimer / Enregistrer en PDF (data-gm-print ou GM.barre())
   - Code QR et affiche à imprimer (GM.qrCanvas, GM.affiche)
*/
(function () {
  'use strict';
  if (window.GM && window.GM.__ok) return;
  var GM = window.GM = window.GM || {};
  GM.__ok = true;

  var PAGE = location.pathname.split('/').pop() || 'outil';
  var CLE = 'gm_mod_v1:' + PAGE;
  var edition = false;
  var racines = [];
  var modeles = {};

  /* ---------- Styles ---------- */
  var css = '' +
    '.gm-ctl{font-family:inherit}' +
    '.gm-x{display:none;margin-left:8px;border:none;background:#fde8e8;color:#b42318;border-radius:50%;width:22px;height:22px;line-height:22px;font-size:13px;font-weight:700;cursor:pointer;vertical-align:middle;flex:0 0 auto;padding:0;text-align:center}' +
    '.gm-x:hover{background:#b42318;color:#fff}' +
    '.gm-x.gm-x-sec{width:auto;border-radius:6px;padding:0 10px;font-size:12px;float:right}' +
    '.gm-add{display:none;margin:8px 0 4px;border:1.5px dashed #1a6abf;background:#f4f8ff;color:#1a6abf;border-radius:7px;padding:7px 14px;font-size:.84rem;font-weight:600;cursor:pointer}' +
    '.gm-add:hover{background:#e3eefc}' +
    'body.gm-edit .gm-x,body.gm-edit .gm-add{display:inline-block}' +
    'body.gm-edit .gm-txt{outline:1px dashed #9bbbe0;outline-offset:2px;border-radius:3px;cursor:text;min-width:20px;display:inline-block}' +
    'body.gm-edit .gm-txt:focus{outline:2px solid #1a6abf;background:#fffbe6}' +
    '.gm-crayon{display:inline-flex;align-items:center;justify-content:center;margin:0 0 0 6px;width:26px;height:26px;border-radius:50%;border:1.5px solid #f0c040;background:#fff8e1;font-size:12px;line-height:1;cursor:pointer;vertical-align:middle;padding:0;text-indent:0;font-weight:400;text-transform:none;letter-spacing:0;color:#0d1b2a;box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
    '.gm-crayon:hover{background:#f0c040}.gm-crayon.gm-crayon-sec{float:right;margin:0 6px}' +
    '.gm-crayon-menu{position:absolute;z-index:99999;background:#fff;border:1.5px solid #0d1b2a;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:6px;display:flex;flex-direction:column;gap:4px;min-width:230px;font-family:"Segoe UI",Arial,sans-serif}' +
    '.gm-crayon-menu button{text-align:left;border:none;background:#f4f8ff;color:#0d1b2a;border-radius:7px;padding:10px 12px;font-size:.9rem;font-weight:600;cursor:pointer;font-family:inherit}' +
    '.gm-crayon-menu button:hover{background:#e3eefc}.gm-crayon-menu button.r{background:#fdecec;color:#b42318}.gm-crayon-menu button.r:hover{background:#f9d2d2}' +
    'body:not(.gm-edit) .gm-blk-retire{display:none!important}body.gm-edit .gm-blk-retire{opacity:.4;text-decoration:line-through}' +
    'body.gm-edit .gm-blk-ajout{outline:1px dashed #9bbbe0;outline-offset:2px;background:#fffdf3;cursor:text}' +
    '.gm-barre{position:sticky;top:0;z-index:50;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;padding:8px 14px;background:#0d1b2a;color:#fff;font-family:"Segoe UI",Arial,sans-serif;font-size:.84rem}' +
    '.gm-barre .gm-info{margin-right:auto;opacity:.85;flex:1 1 160px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gm-barre button{border:1.5px solid #fff;background:transparent;color:#fff;border-radius:6px;padding:6px 12px;font-size:.82rem;font-weight:600;cursor:pointer;font-family:inherit}' +
    '.gm-barre button.on{background:#f0c040;color:#0d1b2a;border-color:#f0c040}' +
    '.gm-barre button:hover{background:rgba(255,255,255,.15)}' +
    '.gm-aide-edit{display:none;background:#fff8e1;border:1.5px solid #f0c040;color:#6b4e00;border-radius:7px;padding:10px 14px;margin:10px auto;max-width:860px;font-size:.84rem;line-height:1.5;font-family:"Segoe UI",Arial,sans-serif}' +
    'body.gm-edit .gm-aide-edit{display:block}' +
    '.gm-sig{position:relative;border:1.5px solid #d0dff0;border-radius:8px;background:#fff;margin-top:4px}' +
    '.gm-sig canvas{display:block;width:100%;height:130px;touch-action:none;cursor:crosshair;border-radius:8px}' +
    '.gm-sig .gm-sig-ligne{position:absolute;left:16px;right:16px;bottom:30px;border-bottom:1px solid #b8c6d8;pointer-events:none}' +
    '.gm-sig .gm-sig-lbl{position:absolute;left:16px;bottom:8px;font-size:.72rem;color:#8a9ab0;pointer-events:none}' +
    '.gm-sig .gm-sig-eff{position:absolute;right:8px;top:8px;border:1px solid #d0dff0;background:#f4f8ff;color:#1a6abf;border-radius:5px;padding:3px 9px;font-size:.74rem;cursor:pointer}' +
    '.gm-sig-note{font-size:.74rem;color:#8a9ab0;margin-top:4px}' +
    '.gm-sig-hote{border:none!important;padding-top:0!important}' +
    'input.gm-initiales{width:90px;border:none;border-bottom:1.5px solid #0d1b2a;font:inherit;font-weight:700;text-align:center;padding:2px 4px;background:transparent}' +
    '.gm-ta-print{display:none;white-space:pre-wrap;word-wrap:break-word;border:1px solid #c9d6e6;border-radius:6px;padding:8px 10px;line-height:1.6;min-height:60px;font-family:inherit;color:#1a2535;background:#fff}' +
    '@media print{textarea.gm-ta-imp{display:none!important}.gm-ta-print{display:block!important;break-inside:auto}' +
    '.gm-ctl,.gm-x,.gm-add,.gm-barre,.gm-aide-edit,.gm-sig-eff,.gm-sig-note,.no-print,.gm-crayon,.gm-crayon-menu,.gm-blk-retire{display:none!important}.gm-blk-ajout{outline:none!important;background:none!important}' +
    '.gm-txt{outline:none!important;background:none!important}' +
    '.gm-sig{border:none}.gm-sig canvas{height:110px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Utilitaires ---------- */
  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } }
  function ecrire(o) { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) {} }
  function figerValeurs(el) {
    el.querySelectorAll('textarea').forEach(function (t) { t.textContent = t.value; });
    el.querySelectorAll('input').forEach(function (i) {
      if (i.type === 'checkbox' || i.type === 'radio') { if (i.checked) i.setAttribute('checked', ''); else i.removeAttribute('checked'); }
      else if (i.type !== 'file' && i.type !== 'password') i.setAttribute('value', i.value);
    });
    el.querySelectorAll('select').forEach(function (s) {
      Array.prototype.forEach.call(s.options, function (o) { if (o.selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
    });
  }
  function propre(el) {
    if (el.hasAttribute('data-gm-valeurs')) figerValeurs(el); else el.querySelectorAll('[data-gm-valeurs]').forEach(figerValeurs);
    var c = el.cloneNode(true);
    c.querySelectorAll('.gm-x,.gm-add,.gm-ctl,.gm-sig-note,.gm-ta-print,.gm-in-print').forEach(function (n) { n.remove(); });
    c.querySelectorAll('.gm-ta-imp,.gm-a-copie,.gm-vide,.gm-nobreak').forEach(function (n) { n.classList.remove('gm-ta-imp', 'gm-a-copie', 'gm-vide', 'gm-nobreak'); });
    c.querySelectorAll('.gm-sig').forEach(function (n) { n.innerHTML = ''; });
    c.querySelectorAll('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
    return c.innerHTML;
  }
  function estDansCtl(n) { return n.parentElement && n.parentElement.closest('.gm-x,.gm-add,.gm-ctl,.gm-fixe,script,style,button,select,textarea,option'); }

  function envelopperTextes(item) {
    var w = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, null), t, liste = [];
    while ((t = w.nextNode())) {
      if (!t.nodeValue.trim()) continue;
      if (estDansCtl(t)) continue;
      if (t.parentElement.closest('.gm-txt')) continue;
      liste.push(t);
    }
    liste.forEach(function (t) {
      var s = document.createElement('span'); s.className = 'gm-txt';
      t.parentNode.insertBefore(s, t); s.appendChild(t);
    });
    item.querySelectorAll('.gm-txt').forEach(function (s) { s.contentEditable = edition ? 'true' : 'false'; });
  }

  function racineDe(el) {
    var r = el, p = el.parentElement;
    while (p) { if (p.hasAttribute && p.hasAttribute('data-gm-list')) r = p; p = p.parentElement; }
    return r;
  }
  var minuterie = null;
  function sauver() {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () {
      var o = lire();
      racines.forEach(function (r) { o[r.getAttribute('data-gm-id')] = propre(r); });
      ecrire(o);
    }, 300);
  }

  function boutonX(item, conteneur) {
    if (item.querySelector(':scope > .gm-x, :scope > * > .gm-x.gm-direct')) return;
    var b = document.createElement('button'); b.type = 'button';
    var sec = conteneur.getAttribute('data-gm-type') === 'section';
    b.className = 'gm-x' + (sec ? ' gm-x-sec' : '');
    b.title = sec ? 'Retirer cette section' : 'Retirer cet élément';
    b.textContent = sec ? '✕ Retirer la section' : '✕';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      item.remove(); sauver(); renumeroter(conteneur);
      document.dispatchEvent(new CustomEvent('gm:change'));
    });
    var cible = item;
    if (item.tagName === 'TR') cible = item.lastElementChild || item;
    if (sec) { cible.insertBefore(b, cible.firstChild); }
    else cible.appendChild(b);
  }

  function renumeroter(conteneur) {
    var sel = conteneur.getAttribute('data-gm-list');
    var i = 0;
    conteneur.querySelectorAll(':scope > ' + sel).forEach(function (it) {
      i++;
      var n = it.querySelector('[data-gm-num]');
      if (n) n.textContent = i + (n.getAttribute('data-gm-num') || '');
    });
  }

  function boutonAjout(conteneur, id) {
    var deja = conteneur.nextElementSibling;
    if (deja && deja.classList && deja.classList.contains('gm-add') && deja.__pour === conteneur) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gm-add';
    b.__pour = conteneur;
    b.textContent = conteneur.getAttribute('data-gm-ajout') || '+ Ajouter un élément';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var sel = conteneur.getAttribute('data-gm-list');
      var tpl = document.createElement('template'); tpl.innerHTML = conteneur.getAttribute('data-gm-nouveau') || modeles[id];
      var nouv = tpl.content.firstElementChild;
      if (!nouv) return;
      nouv.querySelectorAll('input[type=checkbox],input[type=radio]').forEach(function (i) { i.checked = false; i.removeAttribute('checked'); });
      nouv.querySelectorAll('input[type=text],input:not([type]),input[type=date],input[type=number],textarea').forEach(function (i) { i.value = ''; i.removeAttribute('value'); });
      var txts = nouv.querySelectorAll('.gm-txt');
      if (conteneur.getAttribute('data-gm-nouveau')) txts = [];
      else if (!txts.length) { envelopperTextes(nouv); txts = nouv.querySelectorAll('.gm-txt'); }
      var defaut = conteneur.getAttribute('data-gm-defaut') || 'Nouvel élément (cliquez pour modifier)';
      txts.forEach(function (t, k) { t.textContent = k === 0 ? defaut : (txts.length > 1 && k > 0 ? '' : t.textContent); });
      // retirer les sous-listes clonées : on garde un seul élément vide
      nouv.querySelectorAll('[data-gm-list]').forEach(function (sous) {
        var s2 = sous.getAttribute('data-gm-list');
        var its = sous.querySelectorAll(':scope > ' + s2);
        for (var k = 1; k < its.length; k++) its[k].remove();
        sous.removeAttribute('data-gm-ok');
      });
      nouv.querySelectorAll('.gm-x,.gm-add').forEach(function (n) { n.remove(); });
      var ancre = null;
      var items = conteneur.querySelectorAll(':scope > ' + sel);
      if (items.length) { ancre = items[items.length - 1].nextSibling; }
      conteneur.insertBefore(nouv, ancre);
      preparerItem(nouv, conteneur);
      nouv.querySelectorAll('[data-gm-list]').forEach(initListe);
      renumeroter(conteneur);
      sauver();
      document.dispatchEvent(new CustomEvent('gm:change'));
      var t0 = nouv.querySelector('.gm-txt');
      if (t0) { t0.focus(); try { var r = document.createRange(); r.selectNodeContents(t0); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (er) {} }
    });
    conteneur.parentNode.insertBefore(b, conteneur.nextSibling);
  }

  function preparerItem(item, conteneur) {
    envelopperTextes(item);
    if (!conteneur.hasAttribute('data-gm-texte-seul')) boutonX(item, conteneur);
  }

  var compteur = 0;
  function initListe(conteneur) {
    if (conteneur.getAttribute('data-gm-ok')) return;
    conteneur.setAttribute('data-gm-ok', '1');
    var id = conteneur.getAttribute('data-gm-id');
    if (!id) { id = 'l' + (compteur++); conteneur.setAttribute('data-gm-id', id); }
    var sel = conteneur.getAttribute('data-gm-list');
    var items = conteneur.querySelectorAll(':scope > ' + sel);
    var modeleId = id;
    if (!modeles[modeleId] && items.length) {
      var src = items[items.length - 1].cloneNode(true);
      src.querySelectorAll('.gm-x,.gm-add').forEach(function (n) { n.remove(); });
      modeles[modeleId] = src.outerHTML;
    }
    items.forEach(function (it) { preparerItem(it, conteneur); });
    if (!conteneur.hasAttribute('data-gm-texte-seul')) boutonAjout(conteneur, modeleId);
  }

  function setEdition(on) {
    edition = on;
    if (on && GM.envelopperTextesLibres) GM.envelopperTextesLibres();
    document.body.classList.toggle('gm-edit', on);
    document.querySelectorAll('.gm-txt').forEach(function (s) { s.contentEditable = on ? 'true' : 'false'; });
    var b = document.getElementById('gmBtnEdit');
    if (b) { b.classList.toggle('on', on); b.textContent = on ? '✅ Terminer les modifications' : '✏️ Modifier le contenu'; }
    var c = document.getElementById('gmCtaBtn');
    if (c) { c.classList.toggle('on', on); c.textContent = on ? '✅ Terminer les modifications' : '✏️ Modifier les textes de ce document'; }
    poserCrayons();
  }
  GM.edition = setEdition;

  /* En mode édition, cliquer sur un texte dans une étiquette ne coche pas la case */
  document.addEventListener('click', function (e) {
    if (!edition) return;
    var t = e.target.closest && e.target.closest('.gm-txt');
    if (t && t.closest('label')) e.preventDefault();
  }, true);
  function dansRacineValeurs(t) { var r = t.closest && t.closest('[data-gm-valeurs]'); return !!r; }
  document.addEventListener('input', function (e) {
    if (e.target.closest && (e.target.closest('.gm-txt') || dansRacineValeurs(e.target))) sauver();
    var t = e.target.closest && e.target.closest('.gm-txt-libre');
    if (t && GM.sauverTextes) GM.sauverTextes(t);
  });
  document.addEventListener('change', function (e) { if (dansRacineValeurs(e.target)) sauver(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('gm-txt')) { e.preventDefault(); e.target.blur(); }
  });

  GM.listes = function () {
    var toutes = Array.prototype.slice.call(document.querySelectorAll('[data-gm-list]'));
    if (!toutes.length) return;
    // identifiants stables selon l'ordre dans la page d'origine
    toutes.forEach(function (c, i) { if (!c.getAttribute('data-gm-id')) c.setAttribute('data-gm-id', 'l' + i); });
    compteur = toutes.length;
    racines = toutes.filter(function (c) { return racineDe(c) === c; });
    // modèles avant restauration (contenu d'origine)
    toutes.forEach(function (c) {
      var sel = c.getAttribute('data-gm-list');
      var its = c.querySelectorAll(':scope > ' + sel);
      if (its.length) modeles[c.getAttribute('data-gm-id')] = its[its.length - 1].outerHTML;
    });
    var o = lire();
    racines.forEach(function (r) { var h = o[r.getAttribute('data-gm-id')]; if (typeof h === 'string') r.innerHTML = h; });
    document.querySelectorAll('[data-gm-list]').forEach(function (c) { c.removeAttribute('data-gm-ok'); });
    document.querySelectorAll('[data-gm-list]').forEach(initListe);
    document.querySelectorAll('[data-gm-list]').forEach(renumeroter);
    GM.preparerSignatures();
    document.querySelectorAll('.gm-sig').forEach(function (z) { GM.signature(z); });
    document.dispatchEvent(new CustomEvent('gm:pret'));
  };

  GM.reinitialiser = function () {
    if (!confirm('Revenir au contenu d\'origine de cet outil? Vos ajouts et retraits seront effacés sur cet appareil.')) return;
    try { localStorage.removeItem(CLE); localStorage.removeItem('gm_txt_v1:' + PAGE); localStorage.removeItem('gm_blk_v1:' + PAGE); } catch (e) {}
    location.reload();
  };

  /* ---------- Barre d'outils ---------- */
  GM.barre = function (opts) {
    opts = opts || {};
    if (document.getElementById('gmBarre')) return;
    var b = document.createElement('div'); b.id = 'gmBarre'; b.className = 'gm-barre gm-ctl';
    var h = '<span class="gm-info">' + (opts.info || 'Outil Gestion Mel') + '</span>';
    /* Ma clinique et Employé(e) en premier (11 décembre 2026) */
    if (!GM.__sansProfil) {
      h += '<button type="button" id="gmBtnClinique" title="Informations de la clinique, remplies automatiquement dans tous les outils">🏥 Ma clinique</button>';
      if (GM.__pageRH) h += '<button type="button" id="gmBtnEmp" title="Employé(e) en cours : ses informations se remplissent dans les documents">👤 Employé(e)</button>';
    }
    if (document.querySelector('[data-gm-list],[data-gm-textes]') || opts.edition) {
      h += '<button type="button" id="gmBtnEdit">✏️ Modifier le contenu</button>';
      h += '<button type="button" id="gmBtnReset" title="Revenir au contenu d\'origine">↺ Contenu d\'origine</button>';
    }
    if (!GM.__sansProfil && GM.__parEmploye && !document.body.hasAttribute('data-gm-sans-modele')) h += '<button type="button" id="gmBtnModele" title="Enregistrer ce document comme modèle de base de votre clinique">📌 Modèle</button>';
    h += '<button type="button" id="gmBtnPrint">🖨️ Imprimer</button>';
    h += '<button type="button" id="gmBtnPdf">📄 Enregistrer en PDF</button>';
    h += '<button type="button" id="gmBtnAide" title="Installation, configuration et soutien">❓ Aide</button>';
    b.innerHTML = h;
    document.body.insertBefore(b, document.body.firstChild);
    var aide = document.createElement('div'); aide.className = 'gm-aide-edit';
    aide.innerHTML = '<strong>Mode modification activé.</strong> Cliquez sur le crayon <strong>✏️</strong> au bout d\'un paragraphe pour le modifier, le retirer ou en ajouter un en dessous. Vous pouvez aussi cliquer directement dans un texte encadré. Vos changements sont enregistrés automatiquement sur cet appareil. Cliquez sur « Terminer les modifications » avant de remplir ou d\'imprimer.';
    b.parentNode.insertBefore(aide, b.nextSibling);
    var e = document.getElementById('gmBtnEdit'); if (e) e.addEventListener('click', function () { setEdition(!edition); });
    var bc = document.getElementById('gmBtnClinique'); if (bc) bc.addEventListener('click', function () { GM.panneauProfil('clinique'); });
    var bm = document.getElementById('gmBtnModele'); if (bm) bm.addEventListener('click', GM.panneauModele);
    var be = document.getElementById('gmBtnEmp'); if (be) be.addEventListener('click', function () { GM.panneauProfil('employe'); });
    if (GM.majBoutonEmp) GM.majBoutonEmp();
    var r = document.getElementById('gmBtnReset'); if (r) r.addEventListener('click', GM.reinitialiser);
    var ba = document.getElementById('gmBtnAide'); if (ba) ba.addEventListener('click', GM.aide);
    document.getElementById('gmBtnPrint').addEventListener('click', function () { setEdition(false); GM.imprimer(); });
    document.getElementById('gmBtnPdf').addEventListener('click', function () {
      setEdition(false);
      if (GM.dansApp) return GM.panneauPdf();
      alert('Pour enregistrer en PDF : dans la fenêtre qui va s\'ouvrir, choisissez « Enregistrer au format PDF » (ou « Microsoft Print to PDF ») comme imprimante, puis cliquez sur Enregistrer.');
      window.print();
    });
  };



  /* ---------- Saisie plus facile : téléphones et dates de naissance ---------- */
  function estChampTel(el) {
    if (!el || el.tagName !== 'INPUT' || /^(date|number|email|checkbox|radio|hidden|password)$/i.test(el.type || '')) return false;
    if ((el.type || '').toLowerCase() === 'tel') return true;
    var t = ((el.id || '') + ' ' + (el.name || '') + ' ' + (el.getAttribute('placeholder') || '') + ' ' + libelle(el)).toLowerCase();
    return /t[ée]l[ée]phone|\btel\b|\btél\b|cellulaire|\bcell\b|fax|t[ée]l[ée]copieur/.test(t) && !/poste|ext/.test(libelle(el));
  }
  GM.formaterTel = function (v) {
    var m = String(v).match(/^\s*([+]?[\d\s().-]*)(.*)$/), tete = m[1], reste = m[2];
    var d = tete.replace(/\D/g, ''); if (!d) return v;
    var un = '';
    if (d.length > 10 && d[0] === '1') { un = '1-'; d = d.slice(1); }
    var f = d.length <= 3 ? d : d.length <= 6 ? d.slice(0, 3) + '-' + d.slice(3) : d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6, 10);
    var plus = d.length > 10 ? ' ' + d.slice(10) : '';
    return un + f + plus + (reste ? (/^\s/.test(reste) ? '' : ' ') + reste.replace(/^\s+/, '') : '');
  };
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (GM.__application || !estChampTel(el) || e.inputType === 'deleteContentBackward') return;
    var v = el.value, nv = GM.formaterTel(v);
    if (nv !== v) { el.value = nv; try { el.setSelectionRange(nv.length, nv.length); } catch (x) {} }
  }, true);
  document.addEventListener('blur', function (e) {
    var el = e.target; if (!estChampTel(el)) return;
    var nv = GM.formaterTel(el.value); if (nv !== el.value) { el.value = nv; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  }, true);

  /* Date de naissance : on l'écrit au clavier JJ/MM/AAAA (le calendrier oblige à reculer de plusieurs années) */
  var DESC_VAL = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function versTexte(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  GM.preparerDatesNaissance = function () {
    document.querySelectorAll('input[type=date]').forEach(function (d) {
      if (d.__gmNaiss || d.closest('.gmd-fond')) return;
      var t = ((d.id || '') + ' ' + (d.name || '') + ' ' + libelle(d)).toLowerCase();
      if (!/naissance|n[ée]\(e\) le|birth/.test(t)) return;
      d.__gmNaiss = true;
      var x = document.createElement('input');
      x.type = 'text'; x.className = 'gm-date-txt ' + (d.className || ''); x.setAttribute('inputmode', 'numeric');
      x.placeholder = 'JJ/MM/AAAA'; x.maxLength = 10; x.setAttribute('aria-label', libelle(d) || 'Date de naissance');
      x.style.cssText = d.style.cssText;
      if (d.id) { var lab = document.querySelector('label[for="' + d.id + '"]'); if (lab) lab.htmlFor = d.id + '_txt'; x.id = d.id + '_txt'; }
      x.value = versTexte(DESC_VAL.get.call(d));
      d.style.display = 'none';
      d.parentNode.insertBefore(x, d);
      Object.defineProperty(d, 'value', { configurable: true,
        get: function () { return DESC_VAL.get.call(d); },
        set: function (v) { DESC_VAL.set.call(d, v); if (document.activeElement !== x) x.value = versTexte(DESC_VAL.get.call(d)); } });
      x.addEventListener('input', function (e) {
        var c = x.value.replace(/\D/g, '').slice(0, 8);
        var f = c.length <= 2 ? c : c.length <= 4 ? c.slice(0, 2) + '/' + c.slice(2) : c.slice(0, 2) + '/' + c.slice(2, 4) + '/' + c.slice(4);
        if (e.inputType !== 'deleteContentBackward') x.value = f;
        var iso = '';
        if (c.length === 8) {
          var j = +c.slice(0, 2), m = +c.slice(2, 4), a = +c.slice(4);
          var dt = new Date(a, m - 1, j);
          if (dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === j && a > 1900) iso = c.slice(4) + '-' + c.slice(2, 4) + '-' + c.slice(0, 2);
        }
        x.style.borderColor = c.length === 8 && !iso ? '#c0392b' : '';
        if (c.length === 8 && !iso) return;
        if (c.length !== 8 && c.length !== 0) return;
        DESC_VAL.set.call(d, iso);
        d.dispatchEvent(new Event('input', { bubbles: true }));
        d.dispatchEvent(new Event('change', { bubbles: true }));
      });
      x.addEventListener('blur', function () { x.value = versTexte(DESC_VAL.get.call(d)) || (x.value.replace(/\D/g, '').length ? x.value : ''); });
    });
  };

  /* ---------- Courriel de notification proposé depuis « Ma clinique » ---------- */
  var NOTIF_CLINIQUE = /alerte-dernier-item|opinion-satisfaction|documents-patients/;
  GM.proposerCourrielNotif = function () {
    var p = lireP(CLE_CLI);
    document.querySelectorAll('#notifEmail,#cfgEmail,#prmEmail').forEach(function (i) {
      if (!i.__gmEcoute) { i.__gmEcoute = true; i.addEventListener('input', function (e) { if (e.isTrusted) i.__gmTouche = true; }); }
      if (i.value || i.__gmTouche || i.offsetParent === null || document.activeElement === i) return;
      var v = NOTIF_CLINIQUE.test(PAGE) ? (p.courriel || p.courrielGestion) : (p.courrielGestion || '');
      if (!v) return;
      i.value = v;
      if (i.dataset.gmPropose) return; i.dataset.gmPropose = '1';
      var n = document.createElement('div'); n.className = 'gm-notif-propose';
      n.textContent = 'Adresse proposée à partir de « Ma clinique » (' + (NOTIF_CLINIQUE.test(PAGE) ? 'courriel de la clinique' : 'courriel de la gestionnaire') + ') : cliquez sur Enregistrer pour la confirmer.';
      n.style.cssText = 'font-size:.74rem;color:#0b6e4f;margin-top:4px;width:100%';
      var ligne = i.closest('.ligne') || i.parentNode; ligne.parentNode.insertBefore(n, ligne.nextSibling);
    });
  };

  /* ---------- Repérer les signatures et les initiales à écrire ----------
     Toute case « Signature ... » devient une zone de signature à l'écran (la case texte reste cachée).
     « Initiales : ____ » écrit en texte devient une petite case où l'on peut taper ses initiales. */
  GM.preparerSignatures = function () {
    var NON = /date|nom|ville|lieu|titre|fonction|poste|courriel|t[ée]l[ée]phone|permis/i;
    var EXCLU = '.gm-sig,.gm-ctl,.gm-barre,.no-print,.gmd-fond,script,style,textarea,select,option,button,label';
    function propre(t) {
      return String(t || '').replace(/\((signature\s+)?manuscrite[^)]*\)/ig, '').replace(/:?\s*(signature\s+)?manuscrite.*$/i, '')
        .replace(/_+/g, '').replace(/\s+/g, ' ').replace(/\s*:\s*$/, '').trim();
    }
    function zone(lbl) { var z = document.createElement('div'); z.className = 'gm-sig'; z.setAttribute('data-label', lbl || 'Signature'); return z; }
    function titreProche(n) {
      var b = n.closest('.sfield,.sig-field,.sig-f,.sig-col,.sig-box,.field,.champ') || n.parentElement;
      for (var k = 0; k < 3 && b; k++) {
        var l = b.querySelector('label,.sig-name,.lbl');
        if (l && !/signature/i.test(l.textContent)) return propre(l.textContent);
        if (l) return propre(l.textContent);
        b = b.parentElement;
      }
      return '';
    }
    /* 1. Cases texte « Signature ... » */
    document.querySelectorAll('input').forEach(function (i) {
      var t = (i.getAttribute('type') || 'text').toLowerCase();
      if (t !== 'text' || i.closest(EXCLU)) return;
      if (i.getAttribute('data-gm-sig')) return;  /* déjà transformée : évite les zones en double (20 décembre 2026) */
      var suiv = i.nextElementSibling;
      if (suiv && suiv.classList.contains('gm-sig')) { i.setAttribute('data-gm-sig', '1'); return; }
      var boite = i.closest('.field,.champ,.ff,.sfield,.sig-field,.sig-f,.form-group,.fg,td,li') || i.parentElement;
      var lab = boite ? boite.querySelector('label') : null;
      if (lab && boite.querySelectorAll('input[type=text],input:not([type])').length > 1 && lab.htmlFor !== i.id) lab = null;
      var texte = lab ? lab.textContent : '', ph = i.getAttribute('placeholder') || '', lbl;
      if (/nom/i.test(ph)) return;
      if (/signature/i.test(texte)) { if (NON.test(propre(texte))) return; lbl = propre(texte); }
      else if (/signature/i.test(ph)) { lbl = 'Signature' + (texte ? ' : ' + propre(texte) : ''); }
      else return;
      i.style.display = 'none'; i.setAttribute('data-gm-sig', '1');
      i.parentNode.insertBefore(zone(lbl), i.nextSibling);
    });
    /* 2. Lignes écrites « Signature ______ » */
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, liste = [];
    while ((n = w.nextNode())) if (/signature\s*:?\s*_{4,}/i.test(n.nodeValue) && !n.parentElement.closest(EXCLU)) liste.push(n);
    liste.forEach(function (n) {
      var m = n.nodeValue.match(/signature\s*:?\s*_{4,}/i);
      var apres = n.splitText(m.index); apres.nodeValue = apres.nodeValue.slice(m[0].length).replace(/^\s+/, ' ');
      var t = titreProche(n.parentElement);
      apres.parentNode.insertBefore(zone(/signature/i.test(t) ? t : 'Signature' + (t ? ' : ' + t : '')), apres);
      if (n.parentElement && /sig-line|sig-box/.test(n.parentElement.className)) n.parentElement.classList.add('gm-sig-hote');
    });
    /* 3. Cadres vides « Signature » (ex. : une boîte avec seulement le mot Signature, ou un titre suivi d'une ligne) */
    document.querySelectorAll('.sig-bloc').forEach(function (d) {
      if (d.querySelector('.gm-sig,input') || !/^\s*signature\s*$/i.test(d.textContent)) return;
      var t = titreProche(d); d.innerHTML = ''; d.appendChild(zone(/signature/i.test(t) ? t : 'Signature' + (t ? ' : ' + t : ''))); d.classList.add('gm-sig-hote');
    });
    document.querySelectorAll('.lbl + .ligne').forEach(function (d) {
      var l = d.previousElementSibling;
      if (d.querySelector('.gm-sig') || !/signature/i.test(l.textContent)) return;
      d.appendChild(zone(propre(l.textContent))); d.classList.add('gm-sig-hote');
    });
    /* 4. Initiales écrites en texte (ex. : « Initiales : ________ ») */
    document.querySelectorAll('.initials-footer,.initiales-footer').forEach(function (d) {
      if (d.querySelector('input') || !/initiales/i.test(d.textContent)) return;
      d.innerHTML = 'Initiales : <input type="text" class="gm-initiales" maxlength="8" placeholder="____" aria-label="Initiales">';
    });
  };
  /* Outils qui ajoutent du contenu après le chargement (ex. : gabarits de lettres) */
  GM.surveillerSignatures = function () {
    if (GM.__obsSig || !window.MutationObserver) return;
    var minuterie = null;
    GM.__obsSig = new MutationObserver(function () {
      clearTimeout(minuterie);
      minuterie = setTimeout(function () { GM.preparerSignatures(); document.querySelectorAll('.gm-sig').forEach(GM.signature); }, 200);
    });
    GM.__obsSig.observe(document.body, { childList: true, subtree: true });
  };

  /* ---------- Signature ---------- */
  GM.signature = function (zone) {
    if (zone.__gmsig) return; zone.__gmsig = true;
    var lbl = zone.getAttribute('data-label') || 'Signature';
    zone.innerHTML = '<canvas></canvas><div class="gm-sig-ligne"></div><div class="gm-sig-lbl">' + lbl + '</div><button type="button" class="gm-sig-eff">Effacer</button>';
    var vieille = zone.nextElementSibling; if (vieille && vieille.classList.contains('gm-sig-note')) vieille.remove();
    var note = document.createElement('div'); note.className = 'gm-sig-note';
    note.textContent = 'Signez avec le doigt, un stylet ou la souris. Vous pouvez aussi imprimer et signer à la main.';
    zone.parentNode.insertBefore(note, zone.nextSibling);
    var cv = zone.querySelector('canvas'), ctx = cv.getContext('2d'), dessin = false, vide = true, img = null;
    function taille() {
      var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      if (!r.width) return;
      if (!vide) img = cv.toDataURL();
      cv.width = r.width * d; cv.height = r.height * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0d1b2a';
      if (img) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0, r.width, r.height); }; im.src = img; }
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) { dessin = true; vide = false; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!dessin) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { cv.addEventListener(ev, function () { dessin = false; }); });
    zone.querySelector('.gm-sig-eff').addEventListener('click', function () { ctx.clearRect(0, 0, cv.width, cv.height); vide = true; img = null; });
    setTimeout(taille, 50);
    window.addEventListener('resize', taille);
    zone.estVide = function () { return vide; };
    zone.image = function () { return vide ? null : cv.toDataURL('image/png'); };
  };

  /* ---------- Code QR ---------- */
  function chargerQr(cb) {
    if (window.qrcode) return cb();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
    s.onload = cb; document.head.appendChild(s);
  }
  GM.qrCanvas = function (texte, taille) {
    var qr = window.qrcode(0, 'M'); qr.addData(texte); qr.make();
    var n = qr.getModuleCount(), marge = 4, ech = Math.max(1, Math.floor(taille / (n + marge * 2)));
    var c = document.createElement('canvas'); c.width = c.height = (n + marge * 2) * ech;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect((k + marge) * ech, (r + marge) * ech, ech, ech);
    return c;
  };
  GM.qrDans = function (el, texte, taille) {
    chargerQr(function () { el.innerHTML = ''; var c = GM.qrCanvas(texte, taille || 360); c.style.width = c.style.height = Math.min(taille || 360, 220) + 'px'; el.appendChild(c); });
  };
  GM.telechargerQr = function (texte, nom) {
    chargerQr(function () { var a = document.createElement('a'); a.href = GM.qrCanvas(texte, 1200).toDataURL('image/png'); a.download = nom || 'code-qr.png'; document.body.appendChild(a); a.click(); a.remove(); });
  };
  /* Affiche à imprimer : titre, sous-titre, lien, nom de la clinique */
  GM.affiche = function (o) {
    chargerQr(function () {
      var img = GM.qrCanvas(o.lien, 1000).toDataURL('image/png');
      var w = window.open('', '_blank');
      if (!w) { alert('La fenêtre a été bloquée. Autorisez les fenêtres surgissantes pour ce site, puis réessayez.'); return; }
      var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>' + esc(o.titre) + '</title><style>' +
        '@page{size:letter;margin:14mm}body{font-family:"Segoe UI",Arial,sans-serif;color:#0d1b2a;text-align:center;margin:0}' +
        '.cli{font-size:20px;font-weight:600;color:#1a6abf;margin-top:10px;min-height:24px}' +
        'h1{font-size:40px;margin:18px 0 8px;line-height:1.15}.st{font-size:20px;color:#3a4a5c;margin:0 30px 22px;line-height:1.45}' +
        'img{width:330px;height:330px;border:10px solid #0d1b2a;border-radius:18px;padding:6px}' +
        '.etapes{display:flex;justify-content:center;gap:18px;margin:26px 20px 0;font-size:16px}' +
        '.etapes div{flex:1;max-width:200px;background:#f4f8ff;border:1.5px solid #d0dff0;border-radius:12px;padding:12px 10px}' +
        '.etapes b{display:block;font-size:26px;color:#1a6abf}.conf{margin-top:22px;font-size:15px;color:#3a4a5c}' +
        '.pied{position:fixed;bottom:0;left:0;right:0;font-size:11px;color:#8a9ab0}' +
        '.btn{margin:16px;padding:10px 22px;font-size:15px;border-radius:8px;border:none;background:#1a6abf;color:#fff;cursor:pointer}' +
        '@media print{.btn{display:none}}</style></head><body>' +
        '<button class="btn" onclick="window.print()">🖨️ Imprimer l\'affiche</button>' +
        '<div class="cli" contenteditable="true">' + esc(o.clinique || '') + '</div>' +
        '<h1 contenteditable="true">' + esc(o.titre) + '</h1>' +
        '<p class="st" contenteditable="true">' + esc(o.sousTitre || '') + '</p>' +
        '<img src="' + img + '" alt="Code QR">' +
        '<div class="etapes"><div><b>1</b>Ouvrez l\'appareil photo de votre cellulaire</div><div><b>2</b>Pointez le code QR</div><div><b>3</b>Touchez le lien qui apparaît</div></div>' +
        (o.confidentiel ? '<div class="conf" contenteditable="true">' + esc(o.confidentiel) + '</div>' : '') +
        '<div class="pied">© Gestion Mel ' + new Date().getFullYear() + '. Tous droits réservés.</div>' +
        '</body></html>');
      w.document.close();
    });
  };




  /* =====================================================================
     Impression soignée, textes modifiables partout, profils clinique et employé(e)
     ===================================================================== */
  var css2 = '' +
    '.gm-cta{margin:14px auto;max-width:900px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#fff8e1;border:2px solid #f0c040;border-radius:10px;padding:12px 16px;font-family:"Segoe UI",Arial,sans-serif}' +
    '.gm-cta button{border:none;background:#f0c040;color:#0d1b2a;border-radius:8px;padding:10px 18px;font-size:.95rem;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.gm-cta button.on{background:#1a9e5a;color:#fff}.gm-cta span{font-size:.84rem;color:#5a4300;flex:1;min-width:220px;line-height:1.45}' +
    '.gm-in-print{display:none}' +
    '.gm-prof-fond{position:fixed;inset:0;background:rgba(13,27,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Segoe UI",Arial,sans-serif}' +
    '.gm-prof{background:#fff;border-radius:12px;max-width:520px;width:100%;padding:22px;box-shadow:0 10px 40px rgba(0,0,0,.25);max-height:90vh;overflow:auto;color:#1a2535}' +
    '.gm-prof h3{margin:0 0 6px;font-size:1.05rem;color:#0d1b2a}.gm-prof p{font-size:.84rem;color:#3a4a5c;line-height:1.5;margin:0 0 12px}' +
    '.gm-prof label{display:block;font-size:.72rem;font-weight:600;color:#5a6a80;text-transform:uppercase;letter-spacing:.4px;margin:10px 0 4px}' +
    '.gm-prof input{width:100%;box-sizing:border-box;border:1.5px solid #d0dff0;border-radius:6px;padding:8px 10px;font-size:.9rem;font-family:inherit}' +
    '.gm-sync{border:1.5px solid #d0dff0;border-radius:8px;padding:10px 12px;margin:12px 0 4px;background:#f7faff}.gm-sync h4{margin:0 0 6px;font-size:.92rem;color:#0d1b2a}.gm-sync p{margin:0 0 8px}.gm-sync summary{cursor:pointer;font-size:.84rem;font-weight:600;color:#1a6abf}' +
    '.gm-liste-f{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto}.gm-liste-f button{text-align:left;border:1.5px solid #d0dff0!important;background:#f4f8ff!important;color:#0d1b2a!important}.gm-liste-f button span{color:#5a6a80;font-weight:400}.gm-liste-f button:hover{border-color:#1a6abf!important}' +
    '.gm-lic-bandeau{position:relative;z-index:60;background:#fff8e1;border-bottom:2px solid #f0c040;font-family:"Segoe UI",Arial,sans-serif}.gm-lic-bandeau .gm-lic-in{max-width:1000px;margin:0 auto;padding:10px 44px 10px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
    '.gm-lic-in p{margin:0;flex:1 1 320px;font-size:.86rem;color:#4a3a00;line-height:1.45}.gm-lic-logo{font-weight:800;color:#0d1b2a;font-size:.9rem}.gm-lic-act{display:flex;gap:8px;flex-wrap:wrap}' +
    '.gm-lic-act button{border:1.5px solid #1a6abf;background:#fff;color:#1a6abf;border-radius:6px;padding:8px 12px;font-weight:700;cursor:pointer;font-family:inherit;font-size:.84rem}.gm-lic-act button.p{background:#1a6abf;color:#fff}' +
    '.gm-lic-x{position:absolute;right:10px;top:10px;border:none;background:none;font-size:1rem;cursor:pointer;color:#6b4e00}' +
    'html.gm-lic-ferme body>*:not(#gmLic):not(.gm-prof-fond){display:none!important}.gm-lic-bloc{position:fixed;inset:0;z-index:9998;background:#eef4fb;display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Segoe UI",Arial,sans-serif}' +
    '.gm-lic-bloc .gm-lic-in{background:#fff;border-radius:12px;max-width:520px;padding:26px;box-shadow:0 6px 30px rgba(13,27,42,.14);display:flex;flex-direction:column;gap:14px}.gm-lic-bloc .gm-lic-in p{color:#1a2535;font-size:.95rem}.gm-lic-bloc .gm-lic-logo{font-size:1.1rem}' +
    '.gm-app{display:flex;align-items:center;gap:6px;padding:6px 0;border-top:1px solid #e3ebf5}.gm-app span{flex:1;font-size:.86rem}.gm-app small{display:block;color:#8a9ab0;font-size:.72rem}.gm-app button{padding:4px 8px!important;font-size:.76rem!important}' +
    '@media print{#gmLic{display:none!important}}' +
    '.gm-prof .act{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}' +
    '.gm-prof button{border:1.5px solid #1a6abf;background:#fff;color:#1a6abf;border-radius:6px;padding:8px 14px;font-weight:600;cursor:pointer;font-family:inherit}' +
    '.gm-prof button.p{background:#1a6abf;color:#fff}.gm-prof button.r{border-color:#e0b4b4;color:#b42318}' +
    '@media print{' +
    '.doc-header,.doc-header *,.entete,.entete *,.header,.header *,.page-title,.hero,.hero *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}' +
    'p,li,dd{orphans:3;widows:3}' +
    'h1,h2,h3,h4,h5,.section-title,.sig-title,.article-num,.sec-title,.sc-title,.bloc-titre,.cat-title,.check-section h4{break-after:avoid;page-break-after:avoid}' +
    '.field,.check-item,.check-row,tr,.article,.politique-bloc,.tip-box,.avert-box,.danger-box,.warn-box,.info-box,.note-box,.alert-box,.etape,.step,.kit-item,.chk-item,li,.q-block,.initials-row,.sig-block,.sig-box,.signature-section,.sig-section,.gm-sig,.clause,.gm-nobreak,.parties-box{break-inside:avoid;page-break-inside:avoid}' +
    '.footer-note{break-before:avoid;page-break-before:avoid}' +
    'input.gm-a-copie,textarea.gm-a-copie{display:none!important}' +
    '.gm-in-print{display:inline-block!important;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere;vertical-align:bottom;border-bottom:1px solid #777;padding:2px 2px 1px;min-height:1.3em;line-height:1.35;max-width:100%;box-sizing:border-box;color:#1a2535}' +
    '.gm-in-print.bloc{display:block!important}' +
    'input[type=date].gm-vide,select.gm-vide{color:transparent!important}' +
    'input[type=date].gm-vide::-webkit-datetime-edit{color:transparent!important}' +
    'input[type=date]::-webkit-calendar-picker-indicator{display:none!important}' +
    'select{-webkit-appearance:none;appearance:none;background-image:none!important}' +
    '::placeholder{color:transparent!important}' +
    '}';
  var st2 = document.createElement('style'); st2.textContent = css2; document.head.appendChild(st2);

  /* ---------- Copies d'impression des champs (tout le texte, sans coupure) ---------- */
  function estChampTexte(el) {
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return t === 'text' || t === 'email' || t === 'tel' || t === 'number' || t === 'url' || t === 'search';
  }
  function copieDe(el) {
    if (el.closest('.gm-ctl,.gmd-fond,.gm-prof-fond') || el.type === 'hidden') return;
    if (el.closest('.doc-header') && el.tagName === 'INPUT') { /* titre de la clinique : on garde le champ */ }
    var v = el.value || '';
    var d = el.nextElementSibling;
    var existe = d && d.classList && d.classList.contains('gm-in-print');
    if (!v) { if (existe) d.textContent = ''; el.classList.remove('gm-a-copie'); return; }
    if (!existe) {
      d = document.createElement('span'); d.className = 'gm-in-print';
      el.parentNode.insertBefore(d, el.nextSibling);
    }
    if (d.textContent !== v) d.textContent = v;
    var cs = getComputedStyle(el);
    var bloc = el.tagName === 'TEXTAREA' || cs.display === 'block' || (el.offsetWidth && el.parentNode && el.offsetWidth >= el.parentNode.clientWidth * 0.8);
    d.classList.toggle('bloc', !!bloc);
    if (el.offsetWidth) d.style.minWidth = 'min(' + Math.min(el.offsetWidth, 900) + 'px, 100%)';
    d.style.fontSize = cs.fontSize; d.style.fontWeight = cs.fontWeight; d.style.textAlign = cs.textAlign;
    if (el.tagName === 'TEXTAREA') { d.style.border = '1px solid #c9d6e6'; d.style.borderRadius = '6px'; d.style.padding = '6px 8px'; }
    if (el.closest('.doc-header')) { d.style.color = '#fff'; d.style.borderBottomColor = 'rgba(255,255,255,.6)'; }
    el.classList.add('gm-a-copie');
  }
  function marquerVides() {
    document.querySelectorAll('input[type=date],input[type=time]').forEach(function (d) { d.classList.toggle('gm-vide', !d.value); });
    document.querySelectorAll('select').forEach(function (sl) {
      var o = sl.options[sl.selectedIndex];
      var vide = !o || !sl.value || /^(\s*[-–]+|choisir|sélectionner|selectionner|\(choisir|— )/i.test(o.text || '');
      sl.classList.toggle('gm-vide', !!vide);
    });
  }
  GM.preparerImpression = function () {
    document.querySelectorAll('input,textarea').forEach(function (el) { if (estChampTexte(el)) copieDe(el); });
    marquerVides();
    // petites sections : gardées entières sur une page
    document.querySelectorAll('.section,.card,.bloc,.box').forEach(function (sec) {
      if (sec.offsetHeight && sec.offsetHeight < 380) sec.classList.add('gm-nobreak');
    });
  };
  window.addEventListener('beforeprint', GM.preparerImpression);
  document.addEventListener('input', function (e) { if (estChampTexte(e.target)) copieDe(e.target); else if (e.target.type === 'date') marquerVides(); }, true);
  document.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT' || e.target.type === 'date') marquerVides(); }, true);
  setInterval(function () { if (!document.hidden) GM.preparerImpression(); }, 2500);

  /* ---------- Textes modifiables partout (data-gm-textes) ---------- */
  var CLE_TXT = 'gm_txt_v1:' + PAGE;
  function lireTxt() { try { return JSON.parse(localStorage.getItem(CLE_TXT) || '{}'); } catch (e) { return {}; } }
  function noeudsTexte(racine) {
    var w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, null), t, l = [];
    while ((t = w.nextNode())) {
      if (!t.nodeValue.trim()) continue;
      var p = t.parentElement;
      if (!p || p.closest('script,style,button,select,option,textarea,svg,canvas,.gm-ctl,.gm-x,.gm-add,.gm-in-print,.gm-sig,[data-gm-list],.gm-fixe,.gmd-fond,.gm-blk-ajout')) continue;
      if (p.closest('.gm-txt')) continue;
      l.push(t);
    }
    return l;
  }
  GM.restaurerTextes = function () {
    var m = lireTxt(); if (!Object.keys(m).length) return;
    document.querySelectorAll('[data-gm-textes]').forEach(function (r) {
      noeudsTexte(r).forEach(function (t) {
        var k = t.nodeValue.trim();
        if (Object.prototype.hasOwnProperty.call(m, k)) {
          var debut = t.nodeValue.match(/^\s*/)[0], fin = t.nodeValue.match(/\s*$/)[0];
          t.nodeValue = debut + m[k] + fin;
          t.__gmOrig = k;
        }
      });
    });
  };
  GM.envelopperTextesLibres = function () {
    document.querySelectorAll('[data-gm-textes]').forEach(function (r) {
      noeudsTexte(r).forEach(function (t) {
        var sp = document.createElement('span'); sp.className = 'gm-txt gm-txt-libre';
        sp.setAttribute('data-gm-o', t.__gmOrig || t.nodeValue.trim());
        t.parentNode.insertBefore(sp, t); sp.appendChild(t);
      });
    });
    document.querySelectorAll('.gm-txt').forEach(function (s2) { s2.contentEditable = edition ? 'true' : 'false'; });
  };
  var minTxt = null;
  GM.sauverTextes = function () {
    clearTimeout(minTxt);
    minTxt = setTimeout(function () {
      var m = lireTxt();
      document.querySelectorAll('.gm-txt-libre').forEach(function (sp) {
        var o = sp.getAttribute('data-gm-o'), v = sp.textContent.trim();
        if (v === o) delete m[o]; else m[o] = v;
      });
      try { localStorage.setItem(CLE_TXT, JSON.stringify(m)); } catch (e) {}
    }, 300);
  };

  /* ---------- Profils : clinique et employé(e) en cours ---------- */
  var CLE_CLI = 'gm_profil_clinique_v1', CLE_EMP = 'gm_profil_employe_v1';
  function lireP(c) { try { return JSON.parse(localStorage.getItem(c) || '{}'); } catch (e) { return {}; } }
  function ecrireP(c, o) { try { localStorage.setItem(c, JSON.stringify(o)); } catch (e) {} }
  var CHAMPS = {
    clinique: [['nom', 'Nom de la clinique'], ['adresse', 'Adresse de la clinique'], ['telephone', 'Téléphone de la clinique'], ['courriel', 'Courriel de la clinique'], ['proprietaire', 'Dentiste propriétaire'], ['gestionnaire', 'Gestionnaire'], ['courrielGestion', 'Courriel de la gestionnaire (confidentiel : outils des employés)']],
    employe: [['prenom', 'Prénom'], ['nomFamille', 'Nom de famille'], ['poste', 'Poste'], ['adresse', 'Adresse'], ['telephone', 'Téléphone'], ['courriel', 'Courriel'], ['dateNaissance', 'Date de naissance'], ['dateEmbauche', "Date d'embauche"]]
  };
  function libelle(el) {
    var t = '';
    if (el.id) { var l = document.querySelector('label[for="' + el.id + '"]'); if (l) t = l.textContent; }
    if (!t) { var lb = el.closest('label'); if (lb) t = lb.textContent; }
    if (!t) { var f = el.closest('.field,.form-group,.champ,.gmd-f'); if (f) { var l2 = f.querySelector('label'); if (l2) t = l2.textContent; } }
    if (!t) { var p = el.previousElementSibling; if (p && p.tagName === 'LABEL') t = p.textContent; }
    if (!t) t = el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
    return t.replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function contexte(el) {
    var sec = el.closest('.section,.party,.partie,fieldset,.card');
    var tt = sec ? (sec.querySelector('.section-title,legend,h2,h3,h4') || {}).textContent || '' : '';
    return tt.toLowerCase();
  }
  function cleChamp(el) {
    if (el.closest('.gm-ctl,.gmd-fond,.gm-prof-fond')) return null;
    var dc = el.getAttribute('data-gm-champ');
    if (dc) { var pp = dc.split('.'); if (pp[0] === 'employe' && !GM.__pageRH) return null; return pp; }
    var id = (el.id || '').toLowerCase();
    var l = libelle(el), c = contexte(el);
    if (/signature|date de (la )?signature|^date$|initiales/.test(l)) return null;
    if (/^(f_)?(clinique|cnom|nomclinique|nom_clinique)$/.test(id) || /^(nom de (la )?clinique( dentaire)?|clinique|clinique dentaire)$/.test(l)) return ['clinique', 'nom'];
    if (/adresse (de la )?clinique|adresse de l'employeur/.test(l) || (/^adresse/.test(l) && /clinique|employeur/.test(c) && !/candidat|employ[ée](?!ur)/.test(l))) return ['clinique', 'adresse'];
    if (/t[ée]l[ée]phone (de la )?clinique/.test(l)) return ['clinique', 'telephone'];
    if (/courriel (de la )?clinique/.test(l)) return ['clinique', 'courriel'];
    if (/propri[ée]taire|^repr[ée]sentant\(e\) de l'employeur$/.test(l)) return ['clinique', 'proprietaire'];
    if (/^(nom du \(de la\) gestionnaire|nom de la gestionnaire|nom du gestionnaire|gestionnaire|gestionnaire responsable)$/.test(l)) return ['clinique', 'gestionnaire'];
    if (/^courriel (de la |du )?gestionnaire/.test(l)) return ['clinique', 'courrielGestion'];
    if (/^nom du \(de la\) responsable \/ gestionnaire$|^responsable pour l'employeur$/.test(l)) return ['clinique', 'gestionnaire'];
    if (GM.__pageRH && /^(responsable|responsable de l'int[ée]gration|responsable du suivi|responsable rh.*)$/.test(l) && el.type !== 'date') return ['clinique', 'gestionnaire'];
    if (GM.__pageRH && (/^(f_)?(poste|titreposte)$/i.test(el.id || '') || /^titre du poste$/.test(l))) return ['employe', 'poste'];
    if (GM.__pageRH && el.type === 'date' && (/^f_date(emb|entree)$/i.test(el.id || '') || /^date d'(embauche|entr[ée]e en fonction)$/.test(l))) return ['employe', 'dateEmbauche'];
    if (GM.__pageRH && el.type === 'date' && (/naissance/i.test(el.id || '') || /^date de naissance$/.test(l))) return ['employe', 'dateNaissance'];
    var ctxEmp = /employ[ée]|candidat/.test(c) || /employ[ée]|candidat/.test(l);
    if (!ctxEmp || !GM.__pageRH) return null;
    if (/^pr[ée]nom$/.test(l)) return ['employe', 'prenom'];
    if (/^nom de famille$|^nom$/.test(l)) return ['employe', 'nomFamille'];
    if (/^(nom (et pr[ée]nom|complet)|pr[ée]nom et nom)( de l'employ[ée](\(e\))?| du \(de la\) employ[ée]\(e\))?$|^nom de l'employ[ée](\(e\))?$|^nom du \(de la\) employ[ée]\(e\)$|^employ[ée]\(e\)$|^nom complet de l'employ[ée]\(e\)$/.test(l)) return ['employe', 'nomComplet'];
    if (/^(pr[ée]nom et nom|nom et pr[ée]nom|nom complet)\b/.test(l)) return ['employe', 'nomComplet'];
    if (/^poste/.test(l)) return ['employe', 'poste'];
    if (/^adresse/.test(l)) return ['employe', 'adresse'];
    if (/^t[ée]l[ée]phone|^cellulaire/.test(l)) return ['employe', 'telephone'];
    if (/^courriel/.test(l)) return ['employe', 'courriel'];
    if (/date d'(embauche|entr[ée]e)/.test(l)) return ['employe', 'dateEmbauche'];
    return null;
  }
  function valeurProfil(k) {
    var p = k[0] === 'clinique' ? lireP(CLE_CLI) : lireP(CLE_EMP);
    if (k[1] === 'nomComplet') return [p.prenom, p.nomFamille].filter(Boolean).join(' ');
    return p[k[1]] || '';
  }
  GM.remplirProfils = function (forcer) {
    if (GM.__sansProfil) return;
    document.querySelectorAll('input,textarea').forEach(function (el) {
      if (!estChampTexte(el) && el.type !== 'date') return;
      var k = cleChamp(el); if (!k) return;
      if (k[1] === 'dateEmbauche' && el.type !== 'date') return;
      var v = valeurProfil(k);
      if (v && (!el.value || forcer) && el.value !== v) {
 el.value = v; copieDe(el); el.dispatchEvent(new Event('gm-rempli'));
 /* Prévenir l'outil (ex. : le texte du contrat suit ses champs avec oninput) */
 var avant = GM.__application; GM.__application = true;
 try { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } finally { GM.__application = avant; }
 }
    });
  };
  document.addEventListener('input', function (e) {
    if (GM.__sansProfil || GM.__application) return;
    var el = e.target; if (!(estChampTexte(el) || el.type === 'date')) return;
    var k = cleChamp(el); if (!k) return;
    var c = k[0] === 'clinique' ? CLE_CLI : CLE_EMP, p = lireP(c), v = el.value.trim();
    if (k[1] === 'nomComplet') { var parts = v.split(/\s+/); p.prenom = parts.shift() || ''; p.nomFamille = parts.join(' '); }
    else p[k[1]] = v;
    ecrireP(c, p); if (GM.majBoutonEmp) GM.majBoutonEmp();
  });
  GM.majBoutonEmp = function () {
    var b = document.getElementById('gmBtnEmp'); if (!b) return;
    var p = lireP(CLE_EMP), n = [p.prenom, p.nomFamille].filter(Boolean).join(' ');
    b.textContent = n ? '👤 ' + n : '👤 Employé(e)';
  };
  GM.profilClinique = function () { return lireP(CLE_CLI); };
  GM.panneauProfil = function (type) {
    var c = type === 'clinique' ? CLE_CLI : CLE_EMP, p = lireP(c);
    var f = document.createElement('div'); f.className = 'gm-prof-fond gm-ctl';
    var titre = type === 'clinique' ? '🏥 Ma clinique' : '👤 Employé(e) en cours';
    var texte = type === 'clinique'
      ? 'Ces informations se remplissent automatiquement dans tous les outils, sur tous vos appareils reliés. Vous pouvez toujours les modifier dans un document en particulier.'
      : 'Les informations de l\'employé(e) en cours se remplissent automatiquement dans les documents de sa trousse (embauche, politiques, contrat...). Quand vous avez terminé, cliquez sur « Nouvel(le) employé(e) » : chaque document de la trousse revient au modèle de votre clinique (📌).';
    f.innerHTML = '<div class="gm-prof"><h3>' + titre + '</h3><p>' + texte + '</p>' + CHAMPS[type].map(function (x) {
      return '<label>' + x[1] + '</label><input data-k="' + x[0] + '" type="' + (/^date/.test(x[0]) ? 'date' : (/^telephone$/.test(x[0]) ? 'tel' : (/^courriel/.test(x[0]) ? 'email' : 'text'))) + '" value="' + String(p[x[0]] || '').replace(/"/g, '&quot;') + '">';
    }).join('') + (type === 'clinique' ? '<label>Logo de la clinique (facultatif)</label><div class="gm-logo-zone" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0 6px"><img data-logo-apercu alt="" style="max-height:60px;max-width:180px;border:1px solid #d0dff0;border-radius:6px;padding:4px;background:#fff;' + (p.logo ? '' : 'display:none') + '" src="' + (p.logo || '') + '"><label style="cursor:pointer;background:#f4f8ff;border:1.5px solid #d0dff0;border-radius:6px;padding:6px 10px;font-size:.82rem;margin:0">📁 Choisir une image<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-logo style="display:none"></label><button type="button" data-a="retirerLogo" style="' + (p.logo ? '' : 'display:none') + '">Retirer</button></div><div style="font-size:.76rem;color:#5a6a7a;margin-bottom:8px">Il s\'affiche sur le cahier à colorier et les documents imprimés qui le prévoient.</div>' : '') + '<div class="act">' + (type === 'employe' ? '<button type="button" class="r" data-a="vider">Nouvel(le) employé(e)</button>' : '') +
      '<button type="button" data-a="annuler">Annuler</button><button type="button" class="p" data-a="ok">Enregistrer</button></div></div>';
    document.body.appendChild(f);
    if (GM.__extrasProfil) GM.__extrasProfil(type, f);
    var inLogo = f.querySelector('input[data-logo]');
    function apercuLogo(v) {
      var im = f.querySelector('[data-logo-apercu]'), bt = f.querySelector('[data-a="retirerLogo"]');
      im.src = v || ''; im.style.display = v ? '' : 'none'; bt.style.display = v ? '' : 'none';
    }
    if (inLogo) inLogo.addEventListener('change', function () {
      var fi = inLogo.files && inLogo.files[0]; if (!fi) return;
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          var m = 480, k = Math.min(1, m / Math.max(img.width || m, img.height || m));
          var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round((img.width || m) * k)); cv.height = Math.max(1, Math.round((img.height || m) * k));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          var url = cv.toDataURL('image/png');
          if (url.length > 180000) { var c2 = cv.getContext('2d'); c2.globalCompositeOperation = 'destination-over'; c2.fillStyle = '#fff'; c2.fillRect(0, 0, cv.width, cv.height); url = cv.toDataURL('image/jpeg', 0.85); }
          if (url.length > 250000) { alert('Cette image est trop lourde. Essayez une version plus petite du logo.'); return; }
          f.__logo = url; apercuLogo(url);
        };
        img.onerror = function () { alert('Cette image ne peut pas être lue. Essayez un fichier PNG ou JPG.'); };
        img.src = rd.result;
      };
      rd.readAsDataURL(fi);
    });
    f.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) { if (e.target === f) f.remove(); return; }
      if (a === 'annuler') return f.remove();
      if (a === 'retirerLogo') { f.__logo = ''; var im0 = f.querySelector('[data-logo-apercu]'); im0.src = ''; im0.style.display = 'none'; e.target.style.display = 'none'; return; }
      if (a === 'vider') {
        if (!confirm('Passer à un(e) nouvel(le) employé(e)? Les documents de sa trousse reviendront au modèle de votre clinique (📌), ou à blanc s\'il n\'y a pas de modèle. Pensez à enregistrer les documents signés dans le dossier de l\'employé(e) actuel(le) avant.')) return;
        ecrireP(c, {}); f.remove(); GM.majBoutonEmp(); GM.nouvelEmploye(); return;
      }
      var o = {}; f.querySelectorAll('input[data-k]').forEach(function (i) { if (i.value.trim()) o[i.getAttribute('data-k')] = i.value.trim(); });
      if (type === 'clinique') { var lg = f.__logo !== undefined ? f.__logo : p.logo; if (lg) o.logo = lg; }
      ecrireP(c, o); f.remove(); GM.majBoutonEmp(); GM.remplirProfils(true);
      try { document.dispatchEvent(new Event('gm-profil')); } catch (er) {}
      if (type === 'clinique' && GM.pousser) GM.pousser('clinique', o, 'les informations de votre clinique');
    });
  };


  /* ---------- Modèle de la clinique 📌 et documents par employé(e) ---------- */
  var CLE_MOD = 'gm_modele_v1:' + PAGE, CLE_VAL = 'gm_val_v1:' + PAGE, CLE_GEN = 'gm_emp_gen_v1', CLE_PGEN = 'gm_gen_page_v1:' + PAGE;
  function lireJ(c) { try { return JSON.parse(localStorage.getItem(c) || 'null'); } catch (e) { return null; } }
  function ecrireJ(c, o) { try { if (o === null) localStorage.removeItem(c); else localStorage.setItem(c, JSON.stringify(o)); } catch (e) {} }
  function generation() { try { return localStorage.getItem(CLE_GEN) || '0'; } catch (e) { return '0'; } }
  function champsDoc() {
    return Array.prototype.filter.call(document.querySelectorAll('input,textarea,select'), function (el) {
      if (el.closest('.gm-ctl,.gm-prof-fond,.gmd-fond,[data-gm-valeurs],.gm-crayon-menu,.modal-fond') || el.classList.contains('gm-initiales') || el.classList.contains('gm-date-txt')) return false;
      return !/^(file|password|hidden|button|submit|reset)$/i.test(el.type || '');
    });
  }
  function cleCh(el, i) { return el.id ? '#' + el.id : (el.name && !/^(radio|checkbox)$/.test(el.type) ? 'n:' + el.name : 'i:' + i); }
  function estEmploye(el) { var k = cleChamp(el); return !!(k && k[0] === 'employe'); }
  var RX_INDIV = /salaire|taux|r[ée]mun[ée]ration|\$|vacances|heures|horaire de l|poste|date|naissance|assurance sociale|\bnas\b|institution|transit|compte|banc|signature|initiales|urgence|allerg|sant[ée]|m[ée]dical|candidat|employ[ée]|nom|adresse|t[ée]l[ée]phone|cellulaire|courriel|ville|code postal/;
  function estIndividuel(el) {
    if (el.type === 'date') return true;
    var lab = libelle(el), ph = (el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (ph && lab === ph) lab = '';
    if (/candidat|employ[ée](?!ur)/.test(lab)) return true;
    var k = cleChamp(el); if (k) return k[0] === 'employe';
    var tr = el.closest('tr'); if (tr && tr.cells && tr.cells[0]) lab += ' ' + tr.cells[0].textContent.toLowerCase();
    return RX_INDIV.test(((el.id || '') + ' ' + (el.name || '') + ' ' + lab).toLowerCase());
  }
  function lireValeurs(sansEmploye) {
    var o = {};
    champsDoc().forEach(function (el, i) {
      if (sansEmploye && estIndividuel(el)) return;
      o[cleCh(el, i)] = /^(radio|checkbox)$/.test(el.type) ? !!el.checked : el.value;
    });
    return o;
  }
  function poser(el, v) {
    if (/^(radio|checkbox)$/.test(el.type)) { if (el.checked === !!v) return; el.checked = !!v; }
    else { if (el.value === v) return; el.value = v; }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function appliquerValeurs(o, viderAbsents) {
    GM.__application = true;
    try {
      champsDoc().forEach(function (el, i) {
        var k = cleCh(el, i);
        if (Object.prototype.hasOwnProperty.call(o, k)) poser(el, o[k]);
        else if (viderAbsents && el.tagName !== 'SELECT') poser(el, /^(radio|checkbox)$/.test(el.type) ? false : '');
      });
      document.querySelectorAll('.gm-sig .gm-sig-eff').forEach(function (b) { if (viderAbsents) b.click(); });
    } finally { GM.__application = false; }
    if (GM.preparerImpression) GM.preparerImpression();
  }
  var pagePropre = false, minVal = null;
  function memoriserPage() {
    ecrireJ(CLE_PGEN, generation());
    if (pagePropre) return;
    clearTimeout(minVal);
    minVal = setTimeout(function () { ecrireJ(CLE_VAL, { gen: generation(), v: lireValeurs(false) }); }, 400);
  }
  function completerModele(o) {
    GM.__application = true;
    try {
      champsDoc().forEach(function (el, i) {
        var k = cleCh(el, i); if (!Object.prototype.hasOwnProperty.call(o, k)) return;
        if (/^(radio|checkbox)$/.test(el.type)) { if (o[k] && !el.checked) poser(el, true); }
        else if (!el.value && o[k]) poser(el, o[k]);
      });
    } finally { GM.__application = false; }
    memoriserPage();
  }
  /* Pages qui gardent leur propre structure (clauses du contrat, articles du code de conduite) :
     le modèle 📌 garde aussi cette structure (m.etat). On l'écrit dans la page, on recharge,
     puis on applique les valeurs du modèle et on vide les renseignements de l'employé(e). */
  var CLE_APRES = 'gm_apres_modele:' + PAGE;
  GM.remettreAuModele = function (apresRecharge) {
    var m = lireJ(CLE_MOD);
    if (!apresRecharge && m && m.etat && window.gmEtatModele && gmEtatModele.ecrire) {
      try {
        gmEtatModele.ecrire(m.etat);
        sessionStorage.setItem(CLE_APRES, '1');
        ecrireJ(CLE_PGEN, generation());
        setTimeout(function () { location.reload(); }, 60);
        return;
      } catch (e) {}
    }
    appliquerValeurs(m ? m.v : {}, true);
    GM.remplirProfils(true);
    if (window.gmEtatModele && gmEtatModele.apres) { try { gmEtatModele.apres(); } catch (e) {} }
    memoriserPage();
  };
  GM.demarrerParEmploye = function () {
    if (!GM.__parEmploye) return;
    pagePropre = Array.prototype.some.call(document.scripts, function (s) { return !s.src && /localStorage\.setItem/.test(s.textContent); });
    var gen = generation(), sv = lireJ(CLE_VAL), m = lireJ(CLE_MOD), pg = lireJ(CLE_PGEN), apres = false;
    try { apres = sessionStorage.getItem(CLE_APRES) === '1'; sessionStorage.removeItem(CLE_APRES); } catch (e) {}
    if (apres) {
      GM.remettreAuModele(true);
    } else if (pagePropre) {
      if (pg !== null && pg !== gen) GM.remettreAuModele();
    } else if (sv && sv.gen === gen) {
      appliquerValeurs(sv.v, false); GM.remplirProfils(false);
    } else if (sv || m) {
      GM.remettreAuModele();
    }
    ecrireJ(CLE_PGEN, gen);
    document.addEventListener('input', function (e) { if (!GM.__application && e.target.closest && !e.target.closest('.gm-ctl,.gm-prof-fond,.gmd-fond')) memoriserPage(); });
    document.addEventListener('change', function (e) { if (!GM.__application && e.target.closest && !e.target.closest('.gm-ctl,.gm-prof-fond,.gmd-fond')) memoriserPage(); });
  };
  GM.nouvelEmploye = function () {
    try { localStorage.setItem(CLE_GEN, String(Date.now())); } catch (e) {}
    if (GM.__parEmploye) GM.remettreAuModele();
  };
  GM.panneauModele = function () {
    var m = lireJ(CLE_MOD);
    var f = document.createElement('div'); f.className = 'gm-prof-fond gm-ctl';
    f.innerHTML = '<div class="gm-prof"><h3>📌 Modèle de ma clinique</h3>' +
      '<p>Remplissez ce document avec ce qui est <strong>pareil pour tous vos employés</strong> (horaires, vacances, avantages, probation...), puis enregistrez-le comme modèle. ' +
      'Chaque fois que vous cliquerez sur « Nouvel(le) employé(e) » (👤), ce document reviendra à ce modèle, avec les informations du nouvel employé remplies automatiquement. ' +
      '<strong>Jamais gardés dans le modèle :</strong> le salaire, le taux, les semaines de vacances, les heures, le poste, les dates et tous les renseignements personnels de l\'employé(e). Ils restent à remplir pour chaque personne.</p>' +
      '<p style="margin-top:8px"><strong>' + (m ? '✅ Modèle enregistré le ' + new Date(m.date).toLocaleDateString('fr-CA') : 'Aucun modèle enregistré pour ce document.') + '</strong><br><span style="font-size:.78rem">Le modèle est gardé en ligne : il se retrouve sur tous les appareils reliés à votre clinique (voir « 🏥 Ma clinique »).</span></p>' +
      '<div class="act" style="flex-wrap:wrap">' +
      (m ? '<button type="button" class="r" data-a="suppr">Supprimer le modèle</button><button type="button" data-a="revenir">↩️ Revenir au modèle</button>' : '') +
      '<button type="button" data-a="annuler">Fermer</button><button type="button" class="p" data-a="ok">📌 Enregistrer ce document comme modèle</button></div></div>';
    document.body.appendChild(f);
    f.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) { if (e.target === f) f.remove(); return; }
      if (a === 'annuler') return f.remove();
      if (a === 'ok') { var mo = { date: Date.now(), v: lireValeurs(true) }; if (window.gmEtatModele && gmEtatModele.lire) { try { mo.etat = gmEtatModele.lire(); } catch (er) {} } ecrireJ(CLE_MOD, mo); f.remove(); GM.pousser('modele:' + PAGE, mo, 'ce modèle').then(function (enLigne) { if (enLigne && GM.avantagesEnLigne && GM.avantagesEnLigne()) GM.pousser('avantages', GM.avantagesEnLigne(), 'les avantages sociaux'); if (enLigne) alert('📌 Modèle enregistré, aussi en ligne pour tous vos appareils. Ce document reviendra à ce modèle pour chaque nouvel(le) employé(e).'); }); return; }
      if (a === 'revenir') { if (!confirm('Remplacer le contenu actuel par le modèle de votre clinique?')) return; f.remove(); GM.remettreAuModele(); return; }
      if (a === 'suppr') { if (!confirm('Supprimer le modèle de ce document? Le contenu actuel ne change pas.')) return; ecrireJ(CLE_MOD, null); f.remove(); GM.pousser('modele:' + PAGE, null, 'la suppression du modèle'); }
    });
  };

  /* ---------- En ligne : Ma clinique, modèles 📌, appareils reliés, fiches d'employés ---------- */
  var URL_SB = 'https://ghwlhrhigkiuyhfbwnzh.supabase.co', CLE_SBK = 'sb_publishable_yhHJZkTrKuKawiX1JGOY8g_-V9eite5';
  var CLE_JETON = 'gestionmel_clinique_token', CLE_SYNC = 'gm_sync_v1', clientSb = null, pinMemo = null;
  function chargerSb() {
    return new Promise(function (ok, ko) {
      if (window.supabase && window.supabase.createClient) return ok();
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('chargement')); }; document.head.appendChild(s);
    });
  }
  GM.rpc = function (nom, args) {
    return chargerSb().then(function () {
      if (!clientSb) clientSb = window.supabase.createClient(URL_SB, CLE_SBK);
      return clientSb.rpc(nom, args);
    }).then(function (r) { if (r.error) throw r.error; return r.data; });
  };
  GM.jeton = function () { try { var t = localStorage.getItem(CLE_JETON); return t && /^[0-9a-f-]{36}$/i.test(t) ? t : null; } catch (e) { return null; } };

  /* ---------- PDF, impression et « 📤 Envoyer à la clinique », aussi dans l'application Thinkific (20 décembre 2026) ----------
     Dans l'application, l'impression et les fenêtres d'alerte sont bloquées : on crée le PDF nous-mêmes. */
  var UA = navigator.userAgent || '';
  GM.dansApp = /; wv\)|Thinkific/i.test(UA) || (/iPhone|iPad|iPod/.test(UA) && !/Safari\//.test(UA)) ||
    (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1 && !/Safari\//.test(UA));
  var impressionVue = false, printOrig = window.print;
  window.addEventListener('beforeprint', function () { impressionVue = true; });
  GM.imprimer = function () {
    impressionVue = false;
    if (GM.dansApp || !printOrig) { GM.panneauPdf(); return; }
    var t0 = Date.now();
    try { printOrig.call(window); } catch (e) { GM.panneauPdf(); return; }
    setTimeout(function () { if (!impressionVue && Date.now() - t0 < 3000) GM.panneauPdf(); }, 1200);
  };
  try { window.print = GM.imprimer; } catch (e) {}
  GM.titreDocument = function () {
    var h = document.querySelector('.doc-header h1, .container h1, h1');
    var t = (h ? h.textContent : document.title) || 'Document';
    return t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 140) || 'Document';
  };
  function chargerScript(src, test) {
    return new Promise(function (ok, ko) {
      if (test()) return ok();
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { test() ? ok() : ko(new Error('chargement')); }; s.onerror = function () { ko(new Error('chargement')); };
      document.head.appendChild(s);
    });
  }
  /* Crée le PDF de la page (comme l'impression), retourne un Blob */
  GM.genererPdf = function (leger) {
    return chargerScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', function () { return !!window.html2pdf; }).then(function () {
      if (GM.edition) GM.edition(false);
      GM.preparerImpression();
      document.body.classList.add('gm-capture');
      var txt = '';
      Array.prototype.forEach.call(document.styleSheets, function (sh) {
        var regles; try { regles = sh.cssRules; } catch (e) { return; }
        Array.prototype.forEach.call(regles || [], function (r) {
          if (r.media && /print/.test(r.media.mediaText || '') && r.cssRules) Array.prototype.forEach.call(r.cssRules, function (x) { txt += x.cssText + '\n'; });
        });
      });
      txt += '.gm-capture ::placeholder{color:transparent!important;opacity:0!important}.gm-capture ::-webkit-input-placeholder{color:transparent!important}\n';
      var simu = document.createElement('style'); simu.textContent = txt; document.head.appendChild(simu);
      var nettoyer = function () { document.body.classList.remove('gm-capture'); simu.remove(); };
      var cible = document.querySelector('[data-gm-pdf]') || document.querySelector('.container') || document.body;
      var opt = { margin: [8, 8, 10, 8], filename: 'document.pdf', image: { type: 'jpeg', quality: leger ? 0.8 : 0.92 },
        html2canvas: { scale: leger ? 1.35 : 1.6, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.gm-sig', 'tr', '.sig-block', '.signature-section'] } };
      return window.html2pdf().set(opt).from(cible).outputPdf('blob').then(function (b) { nettoyer(); return new Blob([b], { type: 'application/pdf' }); },
        function (e) { nettoyer(); throw e; });
    });
  };
  function nomFichier(t) { return String(t || 'document').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) + '.pdf'; }
  GM.telechargerPdf = function (blob, nom) {
    nom = nomFichier(nom);
    try {
      var fi = new File([blob], nom, { type: 'application/pdf' });
      if ((GM.dansApp || navigator.maxTouchPoints > 1) && navigator.canShare && navigator.canShare({ files: [fi] })) return navigator.share({ files: [fi], title: nom }).catch(function () {});
    } catch (e) {}
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nom;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  };
  function enBase64(blob) {
    return new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = ko; r.readAsDataURL(blob); });
  }
  function aDesSignatures() {
    return Array.prototype.some.call(document.querySelectorAll('.gm-sig'), function (z) { return z.offsetParent !== null && !z.closest('.gm-ctl,[hidden]'); });
  }
  /* Fenêtre « Imprimer ou enregistrer » : remplace l'impression quand elle est bloquée */
  GM.panneauPdf = function () {
    var vieux = document.querySelector('.gm-panneau-pdf'); if (vieux) vieux.remove();
    var patient = !GM.dossier, sig = aDesSignatures();
    var f = boiteSimple('<h3>📄 Imprimer ou enregistrer ce document</h3>' +
      '<p>' + (GM.dansApp ? 'Dans l\'application, l\'impression n\'est pas offerte. ' : 'L\'impression ne s\'est pas ouverte. ') + 'Choisissez plutôt :</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
      (patient ? '<button type="button" class="p" data-a="clin">📤 Envoyer à la clinique</button><div style="font-size:.76rem;color:#5a6a80;margin:-4px 0 4px">Le PDF' + (sig ? ' signé' : '') + ' arrive à l\'ordinateur de la clinique, dans l\'outil Documents patients à distance, onglet « 📥 Documents reçus ».</div>' : '') +
      (GM.dossier ? '<button type="button" class="p" data-a="dos">📁 Enregistrer dans le dossier de l\'employé(e)</button>' : '') +
      '<button type="button" data-a="tel">⬇️ Créer le PDF sur cet appareil</button>' +
      '<p class="gm-pmsg" style="margin:4px 0 0;font-size:.8rem"></p></div>' +
      '<div class="act"><button type="button" data-a="n">Fermer</button></div>');
    f.classList.add('gm-panneau-pdf');
    var m = f.querySelector('.gm-pmsg');
    function fermer() { f.remove(); try { window.dispatchEvent(new Event('afterprint')); } catch (e) {} }
    f.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'n') return fermer();
      if (a === 'clin') { fermer(); return GM.envoyerClinique(); }
      if (a === 'dos') { fermer(); var b = document.getElementById('gmBtnDossier'); if (b) b.click(); else if (GM.dossier.versDossier) GM.dossier.versDossier(); return; }
      if (a === 'tel') {
        e.target.disabled = true; m.style.color = '#5a6a80'; m.textContent = 'Création du PDF...';
        GM.genererPdf(false).then(function (blob) {
          GM.telechargerPdf(blob, GM.titreDocument());
          m.style.color = '#0b6e4f';
          m.textContent = '✅ PDF créé. Si rien ne s\'ouvre sur cet appareil, utilisez plutôt ' + (patient ? '« Envoyer à la clinique »' : '« Enregistrer dans le dossier »') + '.';
          e.target.disabled = false;
        }, function (er) { console.error(er); m.style.color = '#b42318'; m.textContent = 'Le PDF n\'a pas pu être créé. Vérifiez la connexion Internet et réessayez.'; e.target.disabled = false; });
      }
    });
  };
  /* Envoyer le document (signé) en PDF dans « Documents reçus » de la clinique */
  GM.envoyerClinique = function () {
    if (!GM.jeton()) { var f0 = boiteSimple('<h3>📤 Envoyer à la clinique</h3><p>' + messageJeton() + '</p><div class="act"><button type="button" class="p" data-a="n">OK</button></div>'); f0.querySelector('[data-a=n]').onclick = function () { f0.remove(); }; return; }
    var sigs = Array.prototype.filter.call(document.querySelectorAll('.gm-sig'), function (z) { return z.offsetParent !== null && !z.closest('.gm-ctl,[hidden]'); });
    var vides = sigs.filter(function (z) { return z.estVide && z.estVide(); }).length;
    var f = boiteSimple('<h3>📤 Envoyer à la clinique</h3>' +
      '<p>Une copie PDF de ce document' + (sigs.length ? ', avec les signatures,' : '') + ' sera envoyée dans l\'outil Documents patients à distance, onglet « 📥 Documents reçus ». La secrétaire pourra l\'ouvrir à son ordinateur et la transférer au dossier du patient.' +
      (vides ? '<br><strong style="color:#b42318">⚠️ ' + vides + ' zone' + (vides > 1 ? 's' : '') + ' de signature vide' + (vides > 1 ? 's' : '') + '.</strong>' : '') + '</p>' +
      '<label>Nom du patient</label><input type="text" class="gm-e1" placeholder="Prénom et nom">' +
      '<label>Date de naissance du patient</label><input type="date" class="gm-e2">' +
      '<label>Titre du document</label><input type="text" class="gm-e3">' +
      '<p class="gm-pmsg" style="margin:8px 0 0"></p>' +
      '<div class="act"><button type="button" data-a="n">Annuler</button><button type="button" class="p" data-a="o">📤 Envoyer</button></div>');
    var m = f.querySelector('.gm-pmsg'), bo = f.querySelector('[data-a=o]');
    f.querySelector('.gm-e3').value = GM.titreDocument();
    f.querySelector('[data-a=n]').onclick = function () { f.remove(); };
    bo.onclick = function () {
      var nom = f.querySelector('.gm-e1').value.trim(), nais = f.querySelector('.gm-e2').value.trim(), titre = f.querySelector('.gm-e3').value.trim() || GM.titreDocument();
      m.style.color = '#b42318';
      if (!nom) return (m.textContent = 'Inscrivez le nom du patient.');
      var jma = nais.match(/^(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{4})$/);
      if (jma) nais = jma[3] + '-' + ('0' + jma[2]).slice(-2) + '-' + ('0' + jma[1]).slice(-2);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nais) || isNaN(new Date(nais + 'T12:00:00'))) return (m.textContent = 'Inscrivez la date de naissance du patient (jour/mois/année).');
      bo.disabled = true; m.style.color = '#5a6a80'; m.textContent = 'Création du PDF...';
      f.style.visibility = 'hidden';
      GM.genererPdf(true).then(function (blob) {
        f.style.visibility = '';
        if (blob.size > 2900000) throw { erreur: 'trop_gros' };
        m.textContent = 'Envoi en cours...';
        return enBase64(blob).then(function (b64) {
          return GM.rpc('dp_deposer_outil', { p_owner_token: GM.jeton(), p_appareil: GM.appareil(), p_titre: titre, p_nom: nom, p_naissance: nais, p_pdf: b64 });
        });
      }).then(function (r) {
        if (!r || !r.ok) throw r || {};
        f.querySelector('.gm-prof').innerHTML = '<h3>✅ Envoyé à la clinique</h3><p>Le document de <strong>' + escH(nom) + '</strong> est dans l\'outil Documents patients à distance, onglet « 📥 Documents reçus ». À l\'ordinateur, ouvrez-le, enregistrez le PDF dans le dossier du patient de votre logiciel dentaire, puis cliquez sur « Marquer comme transféré ».</p><div class="act"><button type="button" class="p">OK</button></div>';
        f.querySelector('.gm-prof button').onclick = function () { f.remove(); };
      }).catch(function (e) {
        console.error(e); f.style.visibility = ''; bo.disabled = false; m.style.color = '#b42318';
        var er = e && e.erreur;
        m.textContent = er === 'appareil' ? 'Cet appareil n\'est pas relié à la clinique. Reliez-le dans « 🏥 Ma clinique », section « Mes appareils ».'
          : er === 'trop_gros' ? 'Ce document est trop volumineux pour être envoyé. Enregistrez-le à l\'ordinateur.'
          : er === 'trop_envois' ? 'Limite d\'envois atteinte pour l\'heure. Réessayez plus tard.'
          : (e && (e.code === 'PGRST202' || /dp_deposer_outil/.test(e.message || ''))) ? 'Cette fonction n\'est pas encore activée pour votre clinique. Communiquez avec Gestion Mel.'
          : 'Envoi impossible. Vérifiez la connexion Internet et réessayez.';
      });
    };
  };
  /* Bouton « 📤 Envoyer à la clinique » dans la barre des outils signés qui ne sont pas des documents d'employés */
  GM.boutonClinique = function () {
    if (GM.dossier || document.getElementById('gmBtnClin') || document.body.hasAttribute('data-gm-sans-envoi')) return;
    var barre = document.querySelector('.gm-barre'); if (!barre || !aDesSignatures()) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'gmBtnClin'; b.textContent = '📤 Envoyer à la clinique';
    b.title = 'Envoyer ce document signé à l\'ordinateur de la clinique (Documents reçus)';
    b.addEventListener('click', function () { if (GM.edition) GM.edition(false); GM.envoyerClinique(); });
    var p = document.getElementById('gmBtnPrint'); barre.insertBefore(b, p || null);
  };
  function boiteSimple(html) {
    var f = document.createElement('div'); f.className = 'gm-prof-fond gm-ctl'; f.style.zIndex = '10001';
    f.innerHTML = '<div class="gm-prof">' + html + '</div>'; document.body.appendChild(f); return f;
  }
  function escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* Mot de passe gestionnaire (gardé seulement le temps de la page) */
  GM.demanderPin = function (texte) {
    if (pinMemo) return Promise.resolve(pinMemo);
    var jt = GM.jeton(); if (!jt) return Promise.reject({ erreur: 'jeton' });
    return new Promise(function (ok, ko) {
      var f = boiteSimple('<h3>🔐 Mot de passe gestionnaire</h3><p>' + (texte || '') + '</p><label>Mot de passe</label><input type="password" class="gm-pin" autocomplete="current-password"><p class="gm-pmsg" style="color:#b42318;margin:8px 0 0"></p><div class="act"><button type="button" data-a="n">Annuler</button><button type="button" class="p" data-a="o">Continuer</button></div>');
      var inp = f.querySelector('.gm-pin'), m = f.querySelector('.gm-pmsg'); setTimeout(function () { inp.focus(); }, 50);
      function valider() {
        if (!inp.value) return inp.focus();
        m.style.color = '#5a6a80'; m.textContent = 'Vérification...';
        GM.rpc('fiche_liste', { p_owner_token: jt, p_pin: inp.value }).then(function (r) {
          if (!r || !r.ok) {
            m.style.color = '#b42318';
            m.textContent = r && r.erreur === 'bloque' ? 'Trop d\'essais. Réessayez dans ' + (r.minutes || 15) + ' minutes.'
              : r && r.erreur === 'pas_de_mot_de_passe' ? 'Cet appareil n\'est pas encore relié à votre clinique : votre mot de passe ne peut pas fonctionner ici. Fermez cette fenêtre, ouvrez « 🏥 Ma clinique », section « Mes appareils », et reliez-le avec le courriel de la licence et ce mot de passe.'
              : 'Mot de passe incorrect.';
            inp.select(); return;
          }
          pinMemo = inp.value; GM.__fiches = r.fiches || []; f.remove(); ok(pinMemo);
        }).catch(function () { m.style.color = '#b42318'; m.textContent = 'Impossible de vérifier. Vérifiez votre connexion Internet.'; });
      }
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') valider(); });
      f.addEventListener('click', function (e) { var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (a === 'n') { f.remove(); ko({ erreur: 'annule' }); } else if (a === 'o') valider(); });
    });
  };
  function syncMeta() { return lireJ(CLE_SYNC) || {}; }
  function messageJeton() { return 'Cet appareil n\'est pas encore relié à votre clinique. Dans « 🏥 Ma clinique », section « Mes appareils », reliez-le avec le courriel de la licence et le mot de passe gestionnaire. Si votre clinique n\'a pas encore de mot de passe, ouvrez une fois l\'outil « Fiches et dossiers des employés ».'; }
  /* Envoyer en ligne (avec le mot de passe) */
  GM.pousser = function (cle, valeur, quoi) {
    if (!GM.jeton()) { alert('Enregistré sur cet appareil seulement.\n\n' + messageJeton()); return Promise.resolve(false); }
    return GM.demanderPin('Pour enregistrer ' + (quoi || 'ces informations') + ' en ligne, pour tous les appareils de votre clinique.').then(function (pin) {
      return GM.rpc('donnees_ecrire', { p_owner_token: GM.jeton(), p_pin: pin, p_cle: cle, p_valeur: valeur });
    }).then(function (r) {
      if (!r || !r.ok) throw r;
      var m = syncMeta(); m[cle] = r.maj || new Date().toISOString(); ecrireJ(CLE_SYNC, m); return true;
    }).catch(function (e) {
      if (e && e.erreur === 'annule') { alert('Enregistré sur cet appareil seulement.'); return false; }
      if (e && e.erreur === 'mot_de_passe') pinMemo = null;
      alert('Enregistré sur cet appareil, mais pas en ligne (' + (e && e.erreur === 'mot_de_passe' ? 'mot de passe refusé' : 'connexion impossible') + '). Réessayez plus tard.');
      return false;
    });
  };
  /* Recevoir ce qui a changé en ligne */
  GM.tirer = function () {
    var jt = GM.jeton(); if (!jt || GM.__sansProfil) return Promise.resolve();
    return GM.rpc('donnees_lire', { p_owner_token: jt }).then(function (r) {
      if (!r || !r.ok) return;
      var d = r.donnees || {}, m = syncMeta(), chg = false;
      var cli = d.clinique;
      if (cli && cli.maj !== m.clinique) { ecrireP(CLE_CLI, cli.v || {}); m.clinique = cli.maj; chg = true; GM.remplirProfils(false); try { document.dispatchEvent(new Event('gm-profil')); } catch (er) {} }
      var av = d.avantages;
      if (av && av.maj !== m.avantages) { m.avantages = av.maj; chg = true; if (GM.recevoirAvantages) GM.recevoirAvantages(av.v); }
      var mo = d['modele:' + PAGE];
      if (mo && mo.maj !== m['modele:' + PAGE]) {
        var avant = lireJ(CLE_MOD); ecrireJ(CLE_MOD, mo.v); m['modele:' + PAGE] = mo.maj; chg = true;
        if (GM.__parEmploye && !GM.__touche && !avant && mo.v && mo.v.v) {
          var sv = lireJ(CLE_VAL);
          if (!pagePropre && (!sv || sv.gen !== generation())) GM.remettreAuModele();
          else if (pagePropre && mo.v.etat && window.gmEtatModele && !(gmEtatModele.enCours && gmEtatModele.enCours())) GM.remettreAuModele();
          else completerModele(mo.v.v);
        }
      } else if (!mo && m['modele:' + PAGE]) { ecrireJ(CLE_MOD, null); delete m['modele:' + PAGE]; chg = true; }
      if (chg) ecrireJ(CLE_SYNC, m);
    }).catch(function (e) { console.warn('Gestion Mel : synchronisation impossible', e); });
  };
  document.addEventListener('input', function (e) { if (e.isTrusted && e.target.closest && !e.target.closest('.gm-ctl,.gm-prof-fond,.gmd-fond')) GM.__touche = true; }, true);
  /* Relier un appareil */
  function blocAppareils(f) {
    var jt0 = GM.jeton();
    var tmp = document.createElement('div'); tmp.className = 'gm-sync'; tmp.innerHTML = '<h4>📱 Mes appareils</h4><p>Vérification...</p>';
    var act0 = f.querySelector('.act'); act0.parentNode.insertBefore(tmp, act0);
    var pret = function (relie) { tmp.remove(); blocAppareils2(f, relie ? jt0 : null); };
    if (!jt0) return pret(false);
    GM.rpc('fiche_etat', { p_owner_token: jt0 }).then(function (r) { if (r && r.ok && !r.configure) { tmp.innerHTML = '<h4>📱 Mes appareils</h4><p><strong>✅ Cet appareil est relié à votre clinique.</strong> Prochaine étape : créez le mot de passe gestionnaire dans l\'outil « Fiche d\'information employé ». C\'est ce mot de passe qui servira à relier vos autres appareils.</p>'; return; } pret(!!(r && r.ok && r.configure)); }).catch(function () { pret(true); });
  }
  function blocAppareils2(f, jt) {
    var d = document.createElement('div'); d.className = 'gm-sync';
    d.innerHTML = '<h4>📱 Mes appareils</h4>' +
      (jt ? '<p>Cet appareil est relié à votre clinique. « Ma clinique » et vos modèles 📌 sont gardés en ligne et se retrouvent sur tous vos appareils reliés.</p><button type="button" data-s="code">Relier un autre appareil (tablette, ordinateur)</button> <button type="button" data-s="liste">Voir mes appareils</button><div class="gm-code"></div><div class="gm-apps"></div>'
        : '<p><strong>Cet appareil n\'est pas encore relié à votre clinique.</strong> ' + TXT_SEPARE + '</p>' + blocMdpHtml()) +
      '<details><summary>' + (jt ? 'Relier cet appareil à une autre clinique (code)' : '🔑 J\'ai plutôt un code') + '</summary>' + (jt ? '' : '<p style="font-size:.8rem;margin:6px 0 0">' + TXT_CODE + '</p>') + '<input type="text" class="gm-code-in" placeholder="Ex. : ABCD-2345" maxlength="12" style="text-transform:uppercase;margin-top:6px"><input type="text" class="gm-code-nom" placeholder="Nom de cet appareil (ex. : Tablette, Salle 3)" style="margin-top:6px"><button type="button" data-s="util" style="margin-top:6px">Relier cet appareil</button><p class="gm-cmsg" style="margin:6px 0 0"></p></details>';
    var act = f.querySelector('.act'); act.parentNode.insertBefore(d, act);
    d.addEventListener('click', function (e) {
      var s = e.target.getAttribute && e.target.getAttribute('data-s'); if (!s) return;
      if (s === 'code') {
        GM.demanderPin('Pour afficher un code qui reliera un autre appareil à votre clinique.').then(function (pin) {
          return GM.rpc('appareil_code_creer', { p_owner_token: GM.jeton(), p_pin: pin });
        }).then(function (r) {
          if (!r || !r.ok) throw r;
          d.querySelector('.gm-code').innerHTML = '<div style="font-size:1.6rem;font-weight:800;letter-spacing:4px;color:#0d1b2a;margin:10px 0 4px">' + r.code.slice(0, 4) + '-' + r.code.slice(4) + '</div><p>Sur l\'autre appareil, dans votre portail, ouvrez un outil, cliquez sur « 🏥 Ma clinique », puis entrez ce code. Il est valide 15 minutes, une seule fois.</p>';
        }).catch(function (e2) { if (!(e2 && e2.erreur === 'annule')) alert('Impossible de créer le code pour le moment.'); });
      }
      if (s === 'util') {
        var v = d.querySelector('.gm-code-in').value, m = d.querySelector('.gm-cmsg');
        if (!v.trim()) return;
        if (jt && !confirm('Cet appareil est déjà relié à une clinique. Le relier plutôt à la clinique de ce code?')) return;
        m.style.color = '#5a6a80'; m.textContent = 'Vérification...';
        GM.lierAvecCode(v, (d.querySelector('.gm-code-nom') || {}).value).then(function () {
          m.style.color = '#1a7f45'; m.textContent = '✅ Appareil relié! Les informations de votre clinique arrivent...';
          GM.tirer().then(function () { setTimeout(function () { f.remove(); GM.panneauProfil('clinique'); }, 900); });
        }).catch(function (er) { m.style.color = '#b42318'; m.textContent = GM.__msgLien(er); });
      }
      if (s === 'liste') GM.mesAppareils(d.querySelector('.gm-apps'));
      if (s === 'mdp') validerMdp(d, function () { GM.verifierLicence(); GM.tirer().then(function () { setTimeout(function () { f.remove(); GM.panneauProfil('clinique'); }, 900); }); });
    });
  }
  var TXT_SEPARE = 'Reliez-le une seule fois avec le courriel de votre licence et le mot de passe gestionnaire. <span style="font-size:.78rem">C\'est normal aussi sur votre ordinateur habituel si vous ouvrez les outils d\'une autre façon (dans l\'Académie ou directement) : le navigateur garde une mémoire séparée pour chaque façon.</span>';
  var TXT_CODE = 'Le code ne s\'affiche jamais tout seul : sur un appareil déjà relié, ouvrez « 🏥 Ma clinique », section « Mes appareils », et cliquez sur « Relier un autre appareil ».';
  function blocMdpHtml() {
    var p = lireP(CLE_CLI);
    return '<div class="gm-mdp-rel"><label>Courriel de votre licence (achat dans l\'Académie)</label><input type="email" class="gm-rm-c" autocomplete="username" value="' + escH(p.courriel || '') + '">' +
      '<label>Mot de passe gestionnaire</label><input type="password" class="gm-rm-p" autocomplete="current-password">' +
      '<label>Nom de cet appareil</label><input type="text" class="gm-rm-n" placeholder="Ex. : Bureau, Réception 2, Tablette">' +
      '<button type="button" class="p" data-s="mdp" style="margin-top:8px">Relier cet appareil</button><p class="gm-rm-m" style="margin:6px 0 0"></p></div>';
  }
  function validerMdp(zone, apres) {
    var c = zone.querySelector('.gm-rm-c').value.trim(), pw = zone.querySelector('.gm-rm-p').value, m = zone.querySelector('.gm-rm-m');
    if (!c || !pw) { m.style.color = '#b42318'; m.textContent = 'Entrez le courriel et le mot de passe.'; return; }
    m.style.color = '#5a6a80'; m.textContent = 'Vérification...';
    GM.lierAvecMdp(c, pw, zone.querySelector('.gm-rm-n').value).then(function () {
      m.style.color = '#1a7f45'; m.textContent = '✅ Appareil relié!'; apres();
    }).catch(function (er) {
      m.style.color = '#b42318';
      m.textContent = er && er.erreur === 'introuvable' ? 'Courriel ou mot de passe incorrect. Utilisez le courriel de la licence et le mot de passe gestionnaire (celui des fiches d\'employés). Si rien ne fonctionne, écrivez à info@gestionmel.com.'
        : er && er.erreur === 'bloque' ? 'Trop d\'essais. Réessayez dans ' + (er.minutes || 15) + ' minutes.' : msgLien(er);
    });
  }
  /* ---------- Licence par clinique et appareils autorisés ---------- */
  var CLE_APP = 'gm_appareil_v1';
  GM.appareil = function () {
    try {
      var a = localStorage.getItem(CLE_APP);
      if (!a || !/^[0-9a-f-]{36}$/i.test(a)) { a = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); })); localStorage.setItem(CLE_APP, a); }
      return a;
    } catch (e) { return null; }
  };
  /* Relier cet appareil avec un code de « Ma clinique » (compte dans les postes de la licence) */
  GM.lierAvecCode = function (code, nom) {
    return GM.rpc('appareil_relier', { p_code: code, p_appareil: GM.appareil(), p_nom: nom || '' }).then(function (r) {
      if (!r || !r.ok) throw r || {};
      try { localStorage.setItem(CLE_JETON, r.owner_token); localStorage.removeItem(CLE_SYNC); } catch (er) {}
      pinMemo = null;
      return r;
    });
  };
  /* Relier cet appareil avec le courriel de la licence et le mot de passe gestionnaire */
  GM.lierAvecMdp = function (courriel, pin, nom) {
    return GM.rpc('appareil_relier_mdp', { p_courriel: courriel, p_pin: pin, p_appareil: GM.appareil(), p_nom: nom || '' }).then(function (r) {
      if (!r || !r.ok) throw r || {};
      try { localStorage.setItem(CLE_JETON, r.owner_token); localStorage.removeItem(CLE_SYNC); } catch (er) {}
      pinMemo = pin;
      return r;
    });
  };
  function msgLien(e) {
    return e && e.erreur === 'limite' ? 'Le nombre maximal d\'appareils de votre licence est atteint (' + e.max + '). Retirez un appareil dans « 🏥 Ma clinique », section « Mes appareils », ou écrivez à info@gestionmel.com.'
      : e && e.erreur === 'code' ? 'Code invalide ou expiré. Demandez un nouveau code.'
      : 'Connexion impossible. Vérifiez votre connexion Internet.';
  }
  GM.__msgLien = msgLien;
  function exemptLicence() {
    if (document.body.hasAttribute('data-gm-sans-licence')) return true;
    try { var q = new URLSearchParams(location.search); if ((q.get('clinique') && !window.gmAcces) || q.get('p') === '1' || q.get('s')) return true;
      if (q.get('v') && /sondage-equipe-rh\.html$/.test(location.pathname)) return true;  // vote des employés
      if ((q.get('e') || q.get('r')) && /consolidation-equipe-rh\.html$/.test(location.pathname)) return true;  // questionnaire des employés
    } catch (e) {}  // liens et QR des employés et des patients (les outils protégés par 🔑 Accès ajoutent ?clinique= eux-mêmes : ils restent vérifiés)
    return /licences\.html$/.test(location.pathname);
  }
  var etatLic = null;
  GM.verifierLicence = function () {
    if (exemptLicence()) return Promise.resolve();
    return GM.rpc('licence_etat', { p_owner_token: GM.jeton(), p_appareil: GM.appareil() }).then(function (r) {
      if (!r || !r.ok) return;
      etatLic = r;
      var probleme = r.statut === 'aucune' ? 'aucune' : r.statut === 'suspendue' ? 'suspendue' : r.statut === 'en_attente' ? 'attente' : (!r.appareil_ok ? 'appareil' : null);
      var old = document.getElementById('gmLic'); if (old) old.remove();
      if (!probleme) return;
      afficherLicence(probleme, r, r.mode === 'blocage');
    }).catch(function (e) { console.warn('Gestion Mel : vérification de licence impossible', e); });
  };
  function afficherLicence(pb, r, bloquer) {
    var txt = {
      aucune: '<strong>Activez votre licence gratuitement.</strong> Vos outils Gestion Mel sont liés à votre clinique : activez la licence une seule fois, sur le premier appareil de la clinique.',
      attente: '<strong>Votre demande de licence est envoyée.</strong> Elle sera activée très bientôt par Gestion Mel (habituellement dans la journée).',
      appareil: '<strong>Cet appareil n\'est pas encore enregistré pour la licence de ' + escH(r.clinique || 'votre clinique') + '</strong> (' + r.nb + ' appareil' + (r.nb > 1 ? 's' : '') + ' sur ' + r.max + '). Reliez-le avec le courriel de la licence et le mot de passe gestionnaire, ou avec un code.',
      suspendue: '<strong>La licence de votre clinique est suspendue.</strong> Écrivez à info@gestionmel.com pour la réactiver.'
    }[pb];
    var btn = pb === 'aucune' ? '<button type="button" data-l="activer" class="p">Activer ma licence gratuitement</button><button type="button" data-l="mdp">Ma clinique a déjà une licence : relier cet appareil</button>'
      : pb === 'appareil' ? '<button type="button" data-l="mdp" class="p">🔐 Relier avec le mot de passe</button><button type="button" data-l="code">🔑 J\'ai un code</button>' : '';
    var d = document.createElement('div'); d.id = 'gmLic'; d.className = 'gm-ctl ' + (bloquer && pb !== 'attente' ? 'gm-lic-bloc' : (bloquer ? 'gm-lic-bloc' : 'gm-lic-bandeau'));
    d.innerHTML = '<div class="gm-lic-in"><div class="gm-lic-logo">Gestion Mel</div><p>' + txt + '</p><div class="gm-lic-act">' + btn + '</div>' +
      (bloquer ? '' : '<button type="button" class="gm-lic-x" data-l="fermer" title="Masquer pour l\'instant">✕</button>') + '</div>';
    document.body.insertBefore(d, document.body.firstChild);
    if (bloquer) document.documentElement.classList.add('gm-lic-ferme');
    if (pb === 'aucune' || pb === 'appareil') commencerIci(pb);
    d.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-l'); if (!a) return;
      if (a === 'fermer') d.remove();
      if (a === 'activer') formulaireLicence();
      if (a === 'code') formulaireCode();
      if (a === 'mdp') formulaireMdp();
    });
  }
  /* Fenêtre « Besoin d'aide? » (bouton ❓ Aide de la barre) */
  GM.aide = function () {
    var outil = (document.title || '').replace(/\s*[|·:–-]\s*(Académie )?Gestion Mel.*$/i, '').trim();
    var mail = function (sujet) { return 'mailto:info@gestionmel.com?subject=' + encodeURIComponent(sujet); };
    var guide = 'https://gestionmel.github.io/gestion-mel-outils/guide-outils.html?outil=' + encodeURIComponent(outil) + '&f=' + encodeURIComponent((location.pathname.split('/').pop() || '').replace(/\.html$/, ''));
    var b = boiteSimple('<h3 style="margin-top:0">❓ Besoin d\'aide?</h3>' +
      '<p><a href="' + guide + '" target="_blank" rel="noopener" style="display:inline-block;background:#27ABC2;color:#fff;font-weight:600;text-decoration:none;padding:9px 16px;border-radius:8px">📘 Voir comment fonctionne cet outil</a></p>' +
      '<p style="font-size:.85rem;color:#5a6a80;margin-top:-4px">Le Guide des outils s\'ouvre dans un nouvel onglet : installation, boutons communs et fiche de chaque outil.</p>' +
      '<p><strong>Vous préférez qu\'on s\'occupe de tout?</strong> Gestion Mel peut installer et configurer vos outils à distance, par visioconférence (195 $ l\'heure, facturé par tranches de 30 minutes, soit 97,50 $ par demi-heure), ou directement dans votre clinique.</p>' +
      '<p><strong>Un outil ne fonctionne pas comme prévu?</strong> Écrivez en décrivant le problème (une capture d\'écran aide beaucoup). La correction d\'un bogue est gratuite.</p>' +
      '<p><strong>Un changement n\'apparaît pas?</strong> Rechargez la page au complet : <strong>Ctrl + Maj + R</strong> sur ordinateur (Cmd + Maj + R sur Mac).</p>' +
      '<p style="font-size:.82rem;color:#5a6a80;margin:0 0 6px">Courriel : <strong>info@gestionmel.com</strong></p>' +
      '<div class="act" style="flex-wrap:wrap"><button type="button" data-a="n">Fermer</button>' +
      '<a class="gm-btn-lien" href="' + mail('Signaler un problème : ' + outil) + '" style="text-decoration:none"><button type="button">🐞 Signaler un problème</button></a>' +
      '<a class="gm-btn-lien" href="' + mail('Mise en route de mon portail Gestion Mel') + '" style="text-decoration:none"><button type="button" class="p">📅 Réserver ma mise en route</button></a></div>');
    b.id = 'gmAide';
    b.addEventListener('click', function (e) { if (e.target.getAttribute && e.target.getAttribute('data-a') === 'n') b.remove(); });
  };
  /* Fenêtre « Commencez ici » : s'ouvre une fois par session sur un appareil pas encore relié */
  function commencerIci(pb) {
    try { if (sessionStorage.getItem('gm_commencer_ici')) return; sessionStorage.setItem('gm_commencer_ici', '1'); } catch (e) {}
    if (document.getElementById('gmCommencer')) return;
    var b = boiteSimple('<h3 style="margin-top:0">👋 Commencez ici : reliez cet appareil à votre clinique</h3>' +
      '<p>Avant d\'utiliser les outils sur cet appareil, reliez-le à votre clinique. <strong>Ça prend 10 secondes, une seule fois par appareil</strong>, et ensuite tous vos outils fonctionnent ici.</p>' +
      '<ol style="margin:8px 0 12px 20px;padding:0;line-height:1.6">' +
      '<li>Cliquez sur <strong>« 🔐 Relier avec le mot de passe »</strong>.</li>' +
      '<li>Entrez le <strong>courriel de la licence</strong> de la clinique et le <strong>mot de passe gestionnaire</strong>.</li>' +
      '<li>Donnez un nom à l\'appareil (ex. : Réception 2, Tablette), puis cliquez sur Relier.</li></ol>' +
      '<p style="font-size:.82rem;color:#5a6a80;margin:0 0 6px">Vous n\'avez pas le mot de passe gestionnaire? Demandez un <strong>code</strong> à votre gestionnaire : sur un appareil déjà relié, « 🏥 Ma clinique », « Mes appareils », « Relier un autre appareil ».</p>' +
      (pb === 'aucune' ? '<p style="font-size:.82rem;color:#5a6a80;margin:0 0 6px">Première utilisation des outils dans votre clinique? Choisissez plutôt « Activer la licence de ma clinique ».</p>' : '') +
      '<p style="font-size:.82rem;color:#5a6a80;margin:0 0 6px">📘 Étapes illustrées : <a href="https://gestionmel.github.io/gestion-mel-outils/guide-outils.html#demarrer" target="_blank" rel="noopener">Guide des outils, Bien démarrer</a>.</p>' +
      '<p style="font-size:.82rem;color:#5a6a80;margin:0 0 6px">Besoin d\'aide pour l\'installation? Gestion Mel peut faire la <strong>mise en place à distance</strong> avec vous : écrivez à <strong>info@gestionmel.com</strong>, ou cliquez plus tard sur « ❓ Aide » dans la barre du haut.</p>' +
      '<div class="act" style="flex-wrap:wrap">' +
      '<button type="button" data-c="plus">Plus tard</button>' +
      (pb === 'aucune' ? '<button type="button" data-c="activer">Activer la licence de ma clinique</button>' : '') +
      '<button type="button" data-c="code">🔑 J\'ai un code</button>' +
      '<button type="button" class="p" data-c="mdp">🔐 Relier avec le mot de passe</button></div>');
    b.id = 'gmCommencer'; b.style.zIndex = '10002';
    b.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-c'); if (!a) return;
      b.remove();
      if (a === 'mdp') formulaireMdp();
      if (a === 'code') formulaireCode();
      if (a === 'activer') formulaireLicence();
    });
  }
  function formulaireMdp() {
    var b = boiteSimple('<h3>🔐 Relier cet appareil à votre clinique</h3><p>' + TXT_SEPARE + '</p>' + blocMdpHtml() + '<p style="font-size:.8rem;margin:10px 0 0"><a href="#" data-a="code">J\'ai plutôt un code</a></p><div class="act"><button type="button" data-a="n">Fermer</button></div>');
    b.addEventListener('click', function (e) {
      if (e.target.getAttribute && e.target.getAttribute('data-s') === 'mdp') return validerMdp(b, function () { GM.tirer(); setTimeout(function () { b.remove(); apresLicence(); }, 900); });
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'n') return b.remove();
      if (a === 'code') { e.preventDefault(); b.remove(); return formulaireCode(); }
    });
  }
  function apresLicence() { document.documentElement.classList.remove('gm-lic-ferme'); var o = document.getElementById('gmLic'); if (o) o.remove(); GM.verifierLicence(); }
  function formulaireCode() {
    var b = boiteSimple('<h3>🔑 Relier cet appareil à votre clinique</h3><p>Sur un appareil déjà relié : « 🏥 Ma clinique », section « Mes appareils », « Relier un autre appareil ». Entrez le code affiché.</p>' +
      '<label>Code</label><input type="text" class="gm-lc" placeholder="Ex. : ABCD-2345" style="text-transform:uppercase"><label>Nom de cet appareil</label><input type="text" class="gm-ln" placeholder="Ex. : Réception 2, Salle 3, Tablette">' +
      '<p class="gm-lm" style="margin:8px 0 0"></p><div class="act"><button type="button" data-a="n">Annuler</button><button type="button" class="p" data-a="o">Relier cet appareil</button></div>');
    b.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'n') return b.remove();
      var c = b.querySelector('.gm-lc').value, m = b.querySelector('.gm-lm'); if (!c.trim()) return;
      m.style.color = '#5a6a80'; m.textContent = 'Vérification...';
      GM.lierAvecCode(c, b.querySelector('.gm-ln').value).then(function () {
        m.style.color = '#1a7f45'; m.textContent = '✅ Appareil relié!';
        GM.tirer(); setTimeout(function () { b.remove(); apresLicence(); }, 900);
      }).catch(function (er) { m.style.color = '#b42318'; m.textContent = msgLien(er); });
    });
  }
  function formulaireLicence() {
    var p = lireP(CLE_CLI);
    var opts = ''; for (var i = 1; i <= 12; i++) opts += '<option' + (i === 5 ? ' selected' : '') + '>' + i + '</option>';
    var b = boiteSimple('<h3>Activer ma licence gratuitement</h3><p>À faire une seule fois, sur le premier appareil. Votre licence est activée tout de suite.</p>' +
      '<p style="background:#fff8e1;border-radius:6px;padding:8px 10px;font-size:.82rem;margin:8px 0">Votre clinique a déjà une licence? Ne remplissez pas ce formulaire : <a href="#" data-a="relier">reliez plutôt cet appareil</a>.</p>' +
      '<label>Type de licence</label><div class="gm-type-lic" style="display:flex;gap:8px;flex-wrap:wrap"><label style="text-transform:none;font-size:.88rem;color:#1a2535;margin:0;display:flex;gap:6px;align-items:center"><input type="radio" name="gmTypeLic" value="clinique" checked style="width:auto"> Clinique dentaire</label><label style="text-transform:none;font-size:.88rem;color:#1a2535;margin:0;display:flex;gap:6px;align-items:center"><input type="radio" name="gmTypeLic" value="perso" style="width:auto"> Personnelle (à la maison)</label></div>' +
      '<label class="gm-l1">Nom de la clinique</label><input type="text" class="gm-f1" value="' + escH(p.nom || '') + '">' +
      '<label class="gm-l2">Nom de la gestionnaire</label><input type="text" class="gm-f2" value="' + escH(p.gestionnaire || '') + '">' +
      '<label>Courriel utilisé pour votre achat dans l\'Académie Gestion Mel</label><input type="email" class="gm-f3" value="' + escH(p.courriel || '') + '">' +
      '<div class="gm-postes"><label>Nombre de postes (ordinateurs et tablettes)</label><select class="gm-f4" style="width:100%;padding:8px;border:1.5px solid #d0dff0;border-radius:6px;font-size:.9rem">' + opts + '</select>' +
      '<p style="font-size:.78rem;margin:4px 0 0;line-height:1.45"><strong>Un poste, c\'est chaque ordinateur et chaque tablette</strong> où les outils seront utilisés : réception, bureau, salles, <strong>sans oublier la tablette</strong> pour les signatures. Les cellulaires des employés qui scannent les codes QR ne comptent pas. Plus de 12 postes? Écrivez à info@gestionmel.com.</p></div>' +
      '<p class="gm-perso-note" style="display:none;font-size:.78rem;margin:8px 0 0">Licence personnelle : 1 ordinateur et 1 tablette, pour votre usage à vous seulement.</p>' +
      '<label>Nom de cet appareil</label><input type="text" class="gm-f5" placeholder="Ex. : Bureau de la gestionnaire, Tablette">' +
      '<p class="gm-lm" style="margin:8px 0 0"></p><div class="act"><button type="button" data-a="n">Annuler</button><button type="button" class="p" data-a="o">Activer ma licence</button></div>');
    b.addEventListener('change', function (e) {
      if (e.target.name !== 'gmTypeLic') return;
      var perso = e.target.value === 'perso';
      b.querySelector('.gm-l1').textContent = perso ? 'Votre nom' : 'Nom de la clinique';
      b.querySelector('.gm-l2').textContent = perso ? 'Votre emploi ou votre formation (facultatif)' : 'Nom de la gestionnaire';
      b.querySelector('.gm-postes').style.display = perso ? 'none' : '';
      b.querySelector('.gm-perso-note').style.display = perso ? '' : 'none';
    });
    b.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'n') return b.remove();
      if (a === 'relier') { e.preventDefault(); b.remove(); return formulaireMdp(); }
      var v = function (k) { return b.querySelector(k).value.trim(); }, m = b.querySelector('.gm-lm');
      var perso = (b.querySelector('input[name=gmTypeLic]:checked') || {}).value === 'perso';
      if (!v('.gm-f1') || (!perso && !v('.gm-f2')) || !v('.gm-f3')) { m.style.color = '#b42318'; m.textContent = perso ? 'Remplissez votre nom et votre courriel.' : 'Remplissez le nom de la clinique, votre nom et votre courriel.'; return; }
      var jt = GM.jeton();
      if (!jt) { jt = GM.appareil() ? (crypto.randomUUID ? crypto.randomUUID() : null) : null; try { if (jt) localStorage.setItem(CLE_JETON, jt); } catch (er) {} }
      m.style.color = '#5a6a80'; m.textContent = 'Envoi...';
      GM.rpc('licence_demander', { p_owner_token: jt, p_appareil: GM.appareil(), p_nom_appareil: v('.gm-f5') || 'Appareil 1', p_clinique: (perso ? 'Personnelle : ' : '') + v('.gm-f1'), p_gestionnaire: perso ? (v('.gm-f2') || 'Usage personnel') : v('.gm-f2'), p_courriel: v('.gm-f3'), p_postes: perso ? 2 : +v('.gm-f4') })
        .then(function (r) {
          if (!r || !r.ok) throw r;
          b.querySelector('.gm-prof').innerHTML = '<h3>✅ Licence activée</h3><p>Merci! Vos outils sont prêts. Pour vos autres postes : « 🏥 Ma clinique », section « Mes appareils », « Relier un autre appareil ».</p><div class="act"><button type="button" class="p" data-a="n">Fermer</button></div>';
          apresLicence();
        }).catch(function (er) { m.style.color = '#b42318'; m.textContent = er && er.erreur === 'deja' ? 'Votre clinique a déjà une licence : reliez plutôt cet appareil avec un code.' : er && er.erreur === 'courriel_existe' ? 'Une licence existe déjà avec ce courriel : reliez plutôt cet appareil (lien jaune en haut de ce formulaire).' : 'Envoi impossible. Vérifiez votre connexion Internet.'; });
    });
  }
  /* Liste des appareils (dans « Ma clinique ») */
  GM.mesAppareils = function (zone) {
    GM.demanderPin('Pour voir et gérer les appareils de votre clinique.').then(function (pin) {
      return GM.rpc('appareils_liste', { p_owner_token: GM.jeton(), p_pin: pin }).then(function (r) {
        if (!r || !r.ok) throw r;
        var moi = GM.appareil(), l = r.appareils || [];
        zone.innerHTML = '<p style="margin:8px 0 4px"><strong>' + l.length + ' appareil' + (l.length > 1 ? 's' : '') + (r.max ? ' sur ' + r.max : '') + '</strong></p>' +
          l.map(function (a) {
            return '<div class="gm-app"><span>' + escH(a.nom) + (a.id === moi ? ' <em>(cet appareil)</em>' : '') + '<small>Vu le ' + new Date(a.vu_le).toLocaleDateString('fr-CA') + '</small></span>' +
              '<button type="button" data-ren="' + a.id + '">Renommer</button><button type="button" class="r" data-ret="' + a.id + '">Retirer</button></div>';
          }).join('') + (l.length ? '' : '<p>Aucun appareil enregistré. Les appareils s\'enregistrent avec l\'activation de la licence ou avec un code.</p>');
        zone.onclick = function (e) {
          var ren = e.target.getAttribute('data-ren'), ret = e.target.getAttribute('data-ret');
          if (ren) { var n = prompt('Nouveau nom de cet appareil :'); if (!n) return; GM.rpc('appareil_modifier', { p_owner_token: GM.jeton(), p_pin: pin, p_appareil: ren, p_nom: n, p_retirer: false }).then(function () { GM.mesAppareils(zone); }); }
          if (ret) { if (!confirm('Retirer cet appareil? Il ne pourra plus ouvrir les outils de la clinique sans un nouveau code.')) return; GM.rpc('appareil_modifier', { p_owner_token: GM.jeton(), p_pin: pin, p_appareil: ret, p_nom: null, p_retirer: true }).then(function () { GM.mesAppareils(zone); }); }
        };
      });
    }).catch(function (e) { if (!(e && e.erreur === 'annule')) zone.innerHTML = '<p style="color:#b42318">Impossible d\'afficher les appareils pour le moment.</p>'; });
  };

  /* Choisir l'employé(e) dans les fiches d'information */
  function choisirFiche(f) {
    if (!GM.jeton()) { alert(messageJeton()); return; }
    GM.demanderPin('Pour afficher la liste de vos employés (fiches d\'information).').then(function (pin) {
      return (GM.__fiches ? Promise.resolve({ ok: true, fiches: GM.__fiches }) : GM.rpc('fiche_liste', { p_owner_token: GM.jeton(), p_pin: pin })).then(function (r) {
        if (!r || !r.ok) throw r;
        var l = r.fiches || [];
        var b = boiteSimple('<h3>📋 Choisir l\'employé(e)</h3>' + (l.length ? '<p>Ses informations se rempliront dans tous les documents de sa trousse.</p><div class="gm-liste-f">' + l.map(function (x, k) { return '<button type="button" data-k="' + k + '">' + escH(x.nom_complet || '(Nom non précisé)') + (x.poste ? ' <span>· ' + escH(x.poste) + '</span>' : '') + '</button>'; }).join('') + '</div>' : '<p>Aucune fiche pour le moment. Créez-la dans l\'outil « Fiche d\'information employé ».</p>') + '<p class="gm-fmsg" style="margin:8px 0 0"></p><div class="act"><button type="button" data-a="n">Annuler</button></div>');
        b.addEventListener('click', function (e) {
          if (e.target.getAttribute && e.target.getAttribute('data-a') === 'n') return b.remove();
          var bt = e.target.closest && e.target.closest('button[data-k]'); if (!bt) return;
          var x = l[+bt.getAttribute('data-k')], msg = b.querySelector('.gm-fmsg'); msg.textContent = 'Chargement...';
          GM.rpc('fiche_lire', { p_record_token: x.record_token, p_code: null, p_pin: pin }).then(function (r2) {
            if (!r2 || !r2.ok) throw r2;
            var dd = r2.details || {};
            var adr = [dd.f_adresse, dd.f_ville, [dd.f_province, dd.f_codePostal].filter(Boolean).join(' ')].filter(function (s2) { return s2 && String(s2).trim(); }).join(', ');
            var o = { prenom: dd.f_prenom || '', nomFamille: dd.f_nom || '', poste: dd.f_titrePoste || x.poste || '', adresse: adr, telephone: dd.f_telPrincipal || '', courriel: dd.f_courriel || '', dateEmbauche: dd.f_dateEntree || '' };
            if (!o.prenom && !o.nomFamille && x.nom_complet) { var pp = x.nom_complet.split(/\s+/); o.prenom = pp.shift(); o.nomFamille = pp.join(' '); }
            Object.keys(o).forEach(function (k) { if (!o[k]) delete o[k]; });
            b.remove();
            f.querySelectorAll('input[data-k]').forEach(function (i) { var k = i.getAttribute('data-k'); i.value = o[k] || ''; });
            var n = f.querySelector('.gm-choisi'); if (n) n.textContent = '✅ ' + [o.prenom, o.nomFamille].filter(Boolean).join(' ') + ' : vérifiez, puis cliquez sur Enregistrer.';
          }).catch(function () { msg.style.color = '#b42318'; msg.textContent = 'Impossible d\'ouvrir cette fiche pour le moment.'; });
        });
      });
    }).catch(function (e) { if (!(e && e.erreur === 'annule')) alert('Impossible d\'afficher les fiches pour le moment.'); });
  }
  GM.__extrasProfil = function (type, f) {
    if (type === 'clinique') blocAppareils(f);
    else {
      var d = document.createElement('div'); d.className = 'gm-sync';
      d.innerHTML = '<button type="button" class="p" data-s="fiche" style="width:100%">📋 Choisir dans les fiches d\'information</button><p class="gm-choisi" style="margin:6px 0 0;color:#1a7f45;font-weight:600"></p>';
      var p = f.querySelector('.gm-prof > p'); p.parentNode.insertBefore(d, p.nextSibling);
      d.querySelector('[data-s=fiche]').addEventListener('click', function () { choisirFiche(f); });
    }
  };

  /* ---------- Crayon ✏️ à chaque paragraphe (mode modification) ---------- */
  var CLE_BLK = 'gm_blk_v1:' + PAGE;
  var SEL_BLOC = 'p,li,h1,h2,h3,h4,h5,h6,td,th,dt,dd,label,div,section,blockquote';
  var EXCL_CR = '.article-num,.clause-num,.footer-note,.brand,.no-print,.gm-aide-edit,.gm-sig-note,.gm-ctl,.bank,.fields-bar,.initials-footer,.sig-line-wrap';
  var TAGS_MOD = /^(P|LI|H2|H3|H4|H5|H6|DIV|DD|DT|BLOCKQUOTE|SECTION)$/;
  function lireBlk() { var o = {}; try { o = JSON.parse(localStorage.getItem(CLE_BLK) || '{}'); } catch (e) {} o.ret = o.ret || {}; o.ajt = o.ajt || {}; return o; }
  function ecrireBlk(o) { try { localStorage.setItem(CLE_BLK, JSON.stringify(o)); } catch (e) {} }
  function blocDe(n, racine) {
    var el = n.nodeType === 3 ? n.parentElement : n;
    var b = el.closest(SEL_BLOC);
    if (!b || !racine.contains(b) && b !== racine) b = racine;
    return b;
  }
  function peutRetirer(el) { return TAGS_MOD.test(el.tagName) && !el.classList.contains('doc-header') && !el.querySelector('input,textarea,select,canvas,.gm-sig,table,[data-gm-list],.doc-header'); }
  function peutAjouter(el) { return TAGS_MOD.test(el.tagName) && !el.classList.contains('doc-header') && !el.closest('.doc-header'); }
  function nouveauBloc(ref, txt, cle) {
    var tag = ref.tagName === 'LI' ? 'LI' : (/^(P|DD|BLOCKQUOTE)$/.test(ref.tagName) ? ref.tagName : 'P');
    var n = document.createElement(tag);
    n.className = ((ref.tagName === tag ? ref.className : '') || '').replace(/\bgm-\S+/g, '').trim() + ' gm-blk-ajout';
    n.setAttribute('data-gm-ancre', cle);
    n.textContent = txt;
    n.contentEditable = edition ? 'true' : 'false';
    return n;
  }
  function groupesLibres(depart) {
    // depart : true au chargement (noeuds texte), false en mode modification (spans)
    var m = new Map();
    document.querySelectorAll('[data-gm-textes]').forEach(function (r) {
      var parts = depart ? noeudsTexte(r) : Array.prototype.slice.call(r.querySelectorAll('.gm-txt-libre'));
      parts.forEach(function (x) {
        if ((x.nodeType === 3 ? x.parentElement : x).closest('.gm-blk-ajout')) return;
        var b = blocDe(x, r); if (b === document.body) return;
        if (!depart) { var propre2 = b.closest('.clause,.article,li'); if (propre2 && propre2.querySelector('.ctl,.art-tools,.lctl')) return; }
        if (!depart && (b.tagName === 'LABEL' || b.closest(EXCL_CR) || (b.textContent || '').replace(/[\s✏️]/g, '').length < 4)) return;
        var cle = depart ? (x.__gmOrig || x.nodeValue.trim()) : x.getAttribute('data-gm-o');
        if (depart && !x.__gmOrig) x.__gmOrig = cle;
        var o = m.get(b); if (!o) { o = { el: b, p: [] }; m.set(b, o); } o.p.push(cle);
      });
    });
    return Array.from(m.values()).map(function (o) { return { el: o.el, cle: o.p.join('|') }; });
  }
  GM.restaurerBlocs = function () {
    var o = lireBlk(); if (!Object.keys(o.ret).length && !Object.keys(o.ajt).length) return;
    groupesLibres(true).forEach(function (g) {
      if (o.ret[g.cle]) g.el.classList.add('gm-blk-retire');
      var a = o.ajt[g.cle];
      if (a && a.length) { var dernier = g.el; a.forEach(function (t) { var n = nouveauBloc(g.el, t, g.cle); dernier.parentNode.insertBefore(n, dernier.nextSibling); dernier = n; }); }
    });
  };
  var minBlk = null;
  function sauverAjouts() {
    clearTimeout(minBlk);
    minBlk = setTimeout(function () {
      var o = lireBlk(); o.ajt = {};
      document.querySelectorAll('.gm-blk-ajout').forEach(function (n) {
        var k = n.getAttribute('data-gm-ancre'), c = n.cloneNode(true);
        c.querySelectorAll('.gm-ctl').forEach(function (x) { x.remove(); });
        (o.ajt[k] = o.ajt[k] || []).push(c.textContent.trim());
      });
      ecrireBlk(o);
    }, 250);
  }
  function placerCurseur(el, toutSel) {
    if (!el) return;
    el.focus();
    try {
      var r = document.createRange(), s = getSelection();
      var cible = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild : el;
      r.selectNodeContents(cible); if (!toutSel) r.collapse(false);
      s.removeAllRanges(); s.addRange(r);
    } catch (e) {}
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  var menuCr = null;
  function fermerMenu() { if (menuCr) { menuCr.remove(); menuCr = null; } }
  function ouvrirMenu(btn, actions) {
    fermerMenu();
    menuCr = document.createElement('div'); menuCr.className = 'gm-crayon-menu gm-ctl';
    actions.forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = a[0];
      if (a[2]) b.className = a[2];
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fermerMenu(); a[1](); });
      menuCr.appendChild(b);
    });
    document.body.appendChild(menuCr);
    var r = btn.getBoundingClientRect(), w = menuCr.offsetWidth || 230;
    menuCr.style.top = (window.scrollY + r.bottom + 6) + 'px';
    menuCr.style.left = Math.max(8, Math.min(window.scrollX + r.right - w, window.scrollX + document.documentElement.clientWidth - w - 8)) + 'px';
  }
  document.addEventListener('click', function (e) { if (menuCr && !menuCr.contains(e.target) && !(e.target.closest && e.target.closest('.gm-crayon'))) fermerMenu(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermerMenu(); });
  function crayon(onclic) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gm-crayon gm-ctl';
    b.contentEditable = 'false'; b.title = 'Modifier, retirer ou ajouter'; b.textContent = '✏️';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); onclic(b); });
    return b;
  }
  function actionsItem(it, c) {
    var l = [['✏️ Modifier ce texte', function () { placerCurseur(it.querySelector('.gm-txt')); }]];
    if (!c.hasAttribute('data-gm-texte-seul')) {
      l.push(['➕ Ajouter en dessous', function () {
        var add = c.nextElementSibling;
        while (add && !(add.classList.contains('gm-add') && add.__pour === c)) add = add.nextElementSibling;
        if (!add) return;
        add.click();
        var sel = c.getAttribute('data-gm-list'), its = c.querySelectorAll(':scope > ' + sel), nouv = its[its.length - 1];
        if (nouv && nouv !== it) { c.insertBefore(nouv, it.nextSibling); renumeroter(c); sauver(); }
        poserCrayons(); placerCurseur(nouv && nouv.querySelector('.gm-txt'), true);
      }]);
      l.push(['🗑️ Retirer', function () { var x = it.querySelector('.gm-x'); if (x) x.click(); poserCrayons(); }, 'r']);
    }
    return l;
  }
  function actionsLibre(g) {
    var el = g.el, l = [];
    if (el.classList.contains('gm-blk-retire')) {
      return [['↩️ Remettre ce texte', function () { var o = lireBlk(); delete o.ret[g.cle]; ecrireBlk(o); el.classList.remove('gm-blk-retire'); }]];
    }
    l.push(['✏️ Modifier ce texte', function () { placerCurseur(el.querySelector('.gm-txt-libre')); }]);
    if (peutAjouter(el)) l.push(['➕ Ajouter un paragraphe en dessous', function () {
      var n = nouveauBloc(el, 'Nouveau texte (écrivez ici)', g.cle); el.parentNode.insertBefore(n, el.nextSibling);
      sauverAjouts(); poserCrayons(); placerCurseur(n, true);
    }]);
    if (peutRetirer(el)) l.push(['🗑️ Retirer', function () { var o = lireBlk(); o.ret[g.cle] = 1; ecrireBlk(o); el.classList.add('gm-blk-retire'); poserCrayons(); }, 'r']);
    return l;
  }
  function actionsAjout(n) {
    return [
      ['✏️ Modifier ce texte', function () { placerCurseur(n); }],
      ['➕ Ajouter un paragraphe en dessous', function () { var m = nouveauBloc(n, 'Nouveau texte (écrivez ici)', n.getAttribute('data-gm-ancre')); n.parentNode.insertBefore(m, n.nextSibling); sauverAjouts(); poserCrayons(); placerCurseur(m, true); }],
      ['🗑️ Retirer', function () { n.remove(); sauverAjouts(); }, 'r']
    ];
  }
  function poserCrayons() {
    fermerMenu();
    document.querySelectorAll('.gm-crayon').forEach(function (n) { n.remove(); });
    document.querySelectorAll('.gm-blk-ajout').forEach(function (n) { n.contentEditable = edition ? 'true' : 'false'; });
    if (!edition) return;
    document.querySelectorAll('[data-gm-list]').forEach(function (c) {
      var sel = c.getAttribute('data-gm-list');
      c.querySelectorAll(':scope > ' + sel).forEach(function (it) {
        var b = crayon(function (btn) { ouvrirMenu(btn, actionsItem(it, c)); });
        var cible = it.tagName === 'TR' ? (it.lastElementChild || it) : it;
        if (c.getAttribute('data-gm-type') === 'section') { var x = it.querySelector(':scope > .gm-x'); cible.insertBefore(b, x ? x.nextSibling : cible.firstChild); b.classList.add('gm-crayon-sec'); }
        else { var x2 = cible.querySelector(':scope > .gm-x'); cible.insertBefore(b, x2 || null); }
      });
    });
    groupesLibres(false).forEach(function (g) {
      g.el.appendChild(crayon(function (btn) { ouvrirMenu(btn, actionsLibre(g)); }));
    });
    document.querySelectorAll('.gm-blk-ajout').forEach(function (n) {
      n.appendChild(crayon(function (btn) { ouvrirMenu(btn, actionsAjout(n)); }));
    });
  }
  GM.poserCrayons = poserCrayons;
  document.addEventListener('gm:change', function () { if (edition) setTimeout(poserCrayons, 0); });
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('.gm-blk-ajout')) sauverAjouts(); });
  document.addEventListener('keydown', function (e) {
    var n = e.target.closest && e.target.closest('.gm-blk-ajout');
    if (n && e.key === 'Enter') { e.preventDefault(); n.blur(); }
  });

  /* ---------- Bouton bien visible pour modifier les textes ---------- */
  GM.boutonModifier = function () {
    if (document.getElementById('gmCta') || !document.querySelector('[data-gm-list],[data-gm-textes]')) return;
    if (document.body.hasAttribute('data-gm-sans-profil') || document.body.classList.contains('mode-employe') || exemptLicence()) return;
    var d = document.createElement('div'); d.id = 'gmCta'; d.className = 'gm-cta gm-ctl';
    d.innerHTML = '<button type="button" id="gmCtaBtn">✏️ Modifier les textes de ce document</button><span>Adaptez le document à votre clinique : cliquez sur ce bouton, puis sur le crayon <strong>✏️</strong> au bout d\'un paragraphe pour le <strong>modifier</strong>, le <strong>retirer</strong> ou en <strong>ajouter</strong> un en dessous. Vos changements restent enregistrés sur cet appareil et les crayons ne s\'impriment pas.</span>';
    var h = document.querySelector('.doc-header');
    if (h && h.parentNode) h.parentNode.insertBefore(d, h.nextSibling);
    else { var c = document.querySelector('.container') || document.body; c.insertBefore(d, c.firstChild); }
    document.getElementById('gmCtaBtn').addEventListener('click', function () { setEdition(!edition); if (edition) d.scrollIntoView({ block: 'nearest' }); });
  };
  /* ---------- Adresses : toujours sur toute la largeur ---------- */
  GM.adressesLarges = function () {
    document.querySelectorAll('input[type=text],input:not([type]),textarea').forEach(function (el) {
      if (el.closest('.gm-ctl,.gm-prof-fond,.gmd-fond,table')) return;
      if (!/adresse/.test(libelle(el))) return;
      var f = el.closest('.field,.form-group,.champ') || el.parentElement;
      var g = f && f.parentElement;
      if (g && getComputedStyle(g).display === 'grid') f.style.gridColumn = '1 / -1';
      el.style.width = '100%';
    });
  };

  /* ---------- Textes modifiables automatiquement (outils sans data-gm-textes) ---------- */
  GM.marquerTextesAuto = function () {
    if (document.querySelector('[data-gm-textes],[data-gm-list]') || document.body.hasAttribute('data-gm-sans-textes') || document.body.hasAttribute('data-gm-sans-profil')) return 0;
    var racine = document.querySelector('.container') || document.body, n = 0;
    var EXCL = 'script,style,button,select,textarea,input,canvas,svg,label,th,thead,header,nav,.page-header,.doc-header,.nav-tabs,.tab-btn,.actions,.footer-note,.gm-ctl,.gmd-fond,.gma-fond,.gm-prof-fond,.no-gm-txt,[onclick]';
    function admissible(e) {
      if (e.id || e.matches(EXCL) || e.querySelector('[id],input,select,textarea,button,canvas,svg,[onclick]')) return false;
      return (e.textContent || '').replace(/\s+/g, ' ').trim().length >= 20;
    }
    (function visiter(el) {
      Array.prototype.forEach.call(el.children, function (c) {
        if (c.matches(EXCL) && !c.matches('header,nav')) return;
        if (c.matches('header,nav,.page-header,.doc-header,.nav-tabs,.actions,.footer-note')) return;
        if (admissible(c)) { c.setAttribute('data-gm-textes', ''); n++; }
        else visiter(c);
      });
    })(racine);
    return n;
  };

  /* ---------- Démarrage ---------- */
  function demarrer() {
    GM.__sansProfil = !!document.querySelector('script[src*="supabase"]') || document.body.hasAttribute('data-gm-sans-profil');
    GM.__pageRH = document.body.hasAttribute('data-gm-rh');
    GM.__parEmploye = document.body.hasAttribute('data-gm-par-employe') && !GM.__sansProfil;
    GM.listes();
    GM.marquerTextesAuto();
    GM.restaurerTextes();
    GM.restaurerBlocs();
    GM.remplirProfils(false);
    /* Remettre le texte du document à jour avec les cases déjà remplies (ex. : contrat enregistré avant) */
    document.querySelectorAll('input[oninput*="sync"],select[onchange*="sync"],input[onchange*="sync"]').forEach(function (el) {
      if (!el.value) return;
      var avant = GM.__application; GM.__application = true;
      try { if (el.oninput) el.oninput(); if (el.onchange) el.onchange(); } catch (e) {} finally { GM.__application = avant; }
    });
    GM.preparerSignatures();
    document.querySelectorAll('.gm-sig').forEach(GM.signature);
    GM.surveillerSignatures();
    setTimeout(function () { try { GM.boutonClinique(); } catch (e) {} }, 900);
    GM.preparerDatesNaissance();
    setInterval(function () { try { GM.preparerDatesNaissance(); GM.proposerCourrielNotif(); } catch (e) {} }, 1500);
    if (document.body.hasAttribute('data-gm-barre')) GM.barre({ info: document.body.getAttribute('data-gm-barre') || undefined });
    GM.boutonModifier();
    GM.adressesLarges();
    /* Boutons flottants « 🏥 Ma clinique » et « ❓ Aide » sur les outils sans barre (pas sur les liens des employés et des patients) */
    if (!exemptLicence() && !document.body.hasAttribute('data-gm-sans-aide')) {
      var styleB = 'display:block;width:100%;margin-top:6px;background:#0d1b2a;color:#fff;border:none;border-radius:20px;padding:8px 14px;font:600 .8rem "Segoe UI",Arial,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer;text-align:center';
      var pile = document.createElement('div'); pile.id = 'gmFlottant'; pile.className = 'gm-ctl';
      pile.style.cssText = 'position:fixed;right:16px;bottom:64px;z-index:9989;display:flex;flex-direction:column;align-items:stretch';
      if (!document.getElementById('gmBtnClinique')) {
        var fc = document.createElement('button'); fc.type = 'button'; fc.id = 'gmBtnClinique'; fc.textContent = '🏥 Ma clinique';
        fc.title = 'Informations de la clinique et appareils reliés'; fc.style.cssText = styleB;
        fc.addEventListener('click', function () { GM.panneauProfil('clinique'); }); pile.appendChild(fc);
      }
      if (!document.getElementById('gmBtnAide')) {
        var fa = document.createElement('button'); fa.type = 'button'; fa.id = 'gmBtnAide'; fa.textContent = '❓ Aide';
        fa.title = 'Installation, configuration et soutien'; fa.style.cssText = styleB;
        fa.addEventListener('click', GM.aide); pile.appendChild(fa);
      }
      if (pile.children.length) document.body.appendChild(pile);
    }
    if (!GM.__sansProfil) setTimeout(function () { GM.tirer(); }, 300);
    setTimeout(function () { GM.verifierLicence(); }, 900);
    if (GM.__parEmploye) { if (document.readyState === 'complete') setTimeout(GM.demarrerParEmploye, 60); else window.addEventListener('load', function () { setTimeout(GM.demarrerParEmploye, 60); }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();

/* ===== File d'attente des nouveaux employés (formulaire d'embauche → anniversaires, liste téléphonique) =====
   GM.fileEquipe(outil, conteneur, ajouter) : affiche un bandeau proposant d'ajouter les nouveaux employés.
   outil = 'anniv' ou 'tel' ; ajouter(employe) doit retourner true si l'ajout a été fait. */
(function(){
  if (!window.GM) return;
  var F = 'gm_file_equipe_v1';
  function lire(){ try { return JSON.parse(localStorage.getItem(F) || '[]').filter(function(e){ return Date.now() - (e.ts||0) < 90*864e5; }); } catch(e){ return []; } }
  function ecrire(q){ try { localStorage.setItem(F, JSON.stringify(q)); } catch(e){} }
  GM.fileEquipe = function(outil, conteneur, ajouter){
    var q = lire().filter(function(e){ return !e['fait_'+outil]; });
    var vieux = document.getElementById('gmFileEquipe'); if (vieux) vieux.remove();
    if (!q.length || !conteneur) return;
    var b = document.createElement('div'); b.id = 'gmFileEquipe'; b.className = 'no-print';
    b.style.cssText = 'background:#e8f7ef;border:1.5px solid #1a7a45;border-radius:10px;padding:12px 16px;margin:0 0 16px;font-size:.9rem;color:#1f2937';
    var t = document.createElement('div'); t.style.marginBottom = '8px';
    t.textContent = '📥 ' + (q.length === 1 ? 'Un nouvel employé vient' : q.length + ' nouveaux employés viennent') + ' du formulaire d’embauche. Voulez-vous l’ajouter ici?';
    b.appendChild(t);
    q.forEach(function(e){
      var l = document.createElement('div'); l.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0';
      var n = document.createElement('strong'); n.textContent = [e.prenom, e.nom].filter(Boolean).join(' ') + (e.poste ? ' (' + e.poste + ')' : ''); n.style.flex = '1';
      var oui = document.createElement('button'); oui.type = 'button'; oui.textContent = 'Ajouter';
      oui.style.cssText = 'background:#1a7a45;color:#fff;border:none;border-radius:6px;padding:6px 14px;cursor:pointer;font-weight:600';
      var non = document.createElement('button'); non.type = 'button'; non.textContent = 'Ignorer';
      non.style.cssText = 'background:#fff;color:#374151;border:1px solid #cbd5e1;border-radius:6px;padding:6px 12px;cursor:pointer';
      function marquer(){ var all = lire(); all.forEach(function(x){ if (x.ts === e.ts && x.prenom === e.prenom && x.nom === e.nom) x['fait_'+outil] = 1; }); ecrire(all); GM.fileEquipe(outil, conteneur, ajouter); }
      oui.onclick = function(){ if (ajouter(e) !== false) marquer(); };
      non.onclick = marquer;
      l.appendChild(n); l.appendChild(oui); l.appendChild(non); b.appendChild(l);
    });
    conteneur.insertBefore(b, conteneur.firstChild);
  };
})();

/* Suggestions (placeholder) très pâles et en italique, pour ne pas les confondre avec une réponse ;
   NAS mis en forme automatiquement (123 456 789). © Gestion Mel 2026 */
(function () {
  try {
    var st = document.createElement('style');
    st.textContent = 'input::placeholder,textarea::placeholder{color:#c3cad3!important;opacity:1!important;font-style:italic!important}' +
      '@media print{input::placeholder,textarea::placeholder{color:transparent!important}}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  function estNAS(el) {
    if (!el || el.tagName !== 'INPUT' || (el.type && el.type !== 'text')) return false;
    var id = (el.id || '') + ' ' + (el.name || '');
    if (/(^|[_\s-])nas($|[_\s-])/i.test(id)) return true;
    var l = el.id && document.querySelector('label[for="' + el.id + '"]');
    var t = (l ? l.textContent : '') + ' ' + (el.getAttribute('aria-label') || '');
    if (!l && el.parentElement) { var pl = el.parentElement.querySelector('label'); if (pl) t += ' ' + pl.textContent; }
    return /assurance sociale|\bNAS\b/i.test(t);
  }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!estNAS(el)) return;
    var d = el.value.replace(/\D/g, '').slice(0, 9);
    var f = d.replace(/^(\d{3})(\d{1,3})?(\d{1,3})?$/, function (m, a, b, c) { return a + (b ? ' ' + b : '') + (c ? ' ' + c : ''); });
    if (f !== el.value) { el.value = f; try { el.setSelectionRange(f.length, f.length); } catch (x) {} }
  }, true);
})();

/* Numéros de téléphone mis en forme automatiquement (581-849-7425). © Gestion Mel 2026 */
(function () {
  function libelle(el) {
    var l = el.id && document.querySelector('label[for="' + el.id + '"]');
    var t = (l ? l.textContent : '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.placeholder || '');
    if (!l && el.parentElement) { var pl = el.parentElement.querySelector('label'); if (pl) t += ' ' + pl.textContent; }
    return t;
  }
  function estTel(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var ty = (el.type || 'text').toLowerCase();
    if (ty === 'tel') return true;
    if (ty !== 'text') return false;
    var t = libelle(el);
    return /t[ée]l[ée]phone|cellulaire|\bcell\b|\bt[ée]l\.?\b/i.test(t) && !/poste|extension|courriel/i.test(t);
  }
  function former(v) {
    if (/[a-z]/i.test(v)) return v;
    var d = v.replace(/\D/g, ''), p = '';
    if (d.length > 10 && d[0] === '1') { p = '1-'; d = d.slice(1); }
    if (d.length > 10) return v;
    var f = d.length > 6 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : d.length > 3 ? d.slice(0, 3) + '-' + d.slice(3) : d;
    return p + f;
  }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!estTel(el) || (e.inputType || '').indexOf('delete') === 0) return;
    var f = former(el.value);
    if (f !== el.value) { el.value = f; try { el.setSelectionRange(f.length, f.length); } catch (x) {} }
  }, true);
  document.addEventListener('change', function (e) {
    var el = e.target; if (!estTel(el)) return;
    var f = former(el.value); if (f !== el.value) el.value = f;
  }, true);
})();

/* ---------- Avantages sociaux partagés (21 décembre 2026) ----------
   Lettre d'offre d'emploi, Contrat de travail (4.3) et Guide de l'employé (section 7) :
   ce qu'on coche dans l'un se remplit dans les autres. Gardé sur l'appareil, et en ligne
   avec le 📌 Modèle (toutes les tablettes reliées). */
(function () {
  if (!window.GM) return;
  var CLE = 'gm_avantages_v1', enCours = false;
  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || 'null') || { a: {} }; } catch (e) { return { a: {} }; } }
  function ecrire(o) { o.maj = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) {} }
  function norm(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim(); }
  function lignes() {
    var L = [];
    document.querySelectorAll('#benBody tr').forEach(function (tr) {
      var n = tr.querySelector('td.bn'); if (!n || n.querySelector('input')) return;
      L.push({ k: norm(n.textContent), cb: tr.querySelector('input[type=checkbox]'), d: tr.querySelector('input[type=text], textarea'), c: null });
    });
    document.querySelectorAll('.benefits-table tbody tr').forEach(function (tr) {
      var td = tr.cells && tr.cells[0]; if (!td || td.querySelector('input,textarea')) return;
      var t = tr.querySelectorAll('textarea, input[type=text]');
      L.push({ k: norm(td.textContent), cb: tr.querySelector('input[type=checkbox]'), c: t[0] || null, d: t[1] || null });
    });
    return L.filter(function (x) { return x.k && x.cb; });
  }
  function selectGuide() {
    var s = null;
    document.querySelectorAll('.field').forEach(function (f) { var l = f.querySelector('label'); if (l && /assurances collectives offertes/i.test(l.textContent)) s = f.querySelector('select'); });
    return s;
  }
  function poser(el, v, prop) {
    if (!el) return;
    if (prop === 'checked') { if (el.checked === v) return; el.checked = v; }
    else { if (el.value === v) return; el.value = v; }
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  GM.appliquerAvantages = function () {
    var st = lire().a; if (!Object.keys(st).length) return;
    enCours = true;
    try {
      lignes().forEach(function (x) {
        var e = st[x.k]; if (!e) return;
        poser(x.cb, !!e.o, 'checked');
        if (x.d && !x.d.value.trim() && e.d) poser(x.d, e.d);
        if (x.c && !x.c.value.trim() && e.c) poser(x.c, e.c);
      });
      var s = selectGuide(), a = st['assurance collective'];
      if (s && a) { if (a.o && s.value === 'Non') poser(s, 'Oui'); else if (!a.o) poser(s, 'Non'); }
    } finally { enCours = false; }
  };
  function noter(e) {
    if (enCours || GM.__application) return;
    var t = e.target; if (!t || !t.closest) return;
    var o = lire(), chg = false;
    if (t.closest('#benBody, .benefits-table')) {
      lignes().forEach(function (x) {
        if (!x.cb.closest('tr').contains(t)) return;
        var v = o.a[x.k] || {};
        v.o = x.cb.checked;
        if (x.d) v.d = x.d.value.trim();
        if (x.c) v.c = x.c.value.trim();
        o.a[x.k] = v; chg = true;
      });
    } else if (t.tagName === 'SELECT' && t === selectGuide()) {
      if (t.value === 'Oui' || t.value === 'Non') { var v = o.a['assurance collective'] || {}; v.o = t.value === 'Oui'; o.a['assurance collective'] = v; chg = true; }
    }
    if (chg) ecrire(o);
  }
  GM.avantagesEnLigne = function () { var o = lire(); return Object.keys(o.a).length ? o : null; };
  GM.recevoirAvantages = function (v) { if (!v || !v.a) return; try { localStorage.setItem(CLE, JSON.stringify(v)); } catch (e) {} GM.appliquerAvantages(); };
  function demarrer() {
    if (!lignes().length && !selectGuide()) return;
    document.addEventListener('change', noter, true);
    document.addEventListener('input', noter, true);
    setTimeout(GM.appliquerAvantages, 500);
  }
  if (document.readyState === 'complete') demarrer(); else window.addEventListener('load', demarrer);
})();
