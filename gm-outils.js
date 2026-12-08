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
    '.gm-ta-print{display:none;white-space:pre-wrap;word-wrap:break-word;border:1px solid #c9d6e6;border-radius:6px;padding:8px 10px;line-height:1.6;min-height:60px;font-family:inherit;color:#1a2535;background:#fff}' +
    '@media print{textarea.gm-ta-imp{display:none!important}.gm-ta-print{display:block!important;break-inside:auto}' +
    '.gm-ctl,.gm-x,.gm-add,.gm-barre,.gm-aide-edit,.gm-sig-eff,.gm-sig-note,.no-print{display:none!important}' +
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
    if (el.hasAttribute('data-gm-valeurs')) figerValeurs(el);
    var c = el.cloneNode(true);
    c.querySelectorAll('.gm-x,.gm-add,.gm-ctl,.gm-sig-note,.gm-ta-print').forEach(function (n) { n.remove(); });
    c.querySelectorAll('.gm-ta-imp').forEach(function (n) { n.classList.remove('gm-ta-imp'); });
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
    document.body.classList.toggle('gm-edit', on);
    document.querySelectorAll('.gm-txt').forEach(function (s) { s.contentEditable = on ? 'true' : 'false'; });
    var b = document.getElementById('gmBtnEdit');
    if (b) { b.classList.toggle('on', on); b.textContent = on ? '✅ Terminer les modifications' : '✏️ Modifier le contenu'; }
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
    document.querySelectorAll('.gm-sig').forEach(function (z) { GM.signature(z); });
    document.dispatchEvent(new CustomEvent('gm:pret'));
  };

  GM.reinitialiser = function () {
    if (!confirm('Revenir au contenu d\'origine de cet outil? Vos ajouts et retraits seront effacés sur cet appareil.')) return;
    try { localStorage.removeItem(CLE); } catch (e) {}
    location.reload();
  };

  /* ---------- Barre d'outils ---------- */
  GM.barre = function (opts) {
    opts = opts || {};
    if (document.getElementById('gmBarre')) return;
    var b = document.createElement('div'); b.id = 'gmBarre'; b.className = 'gm-barre gm-ctl';
    var h = '<span class="gm-info">' + (opts.info || 'Outil Gestion Mel') + '</span>';
    if (document.querySelector('[data-gm-list]') || opts.edition) {
      h += '<button type="button" id="gmBtnEdit">✏️ Modifier le contenu</button>';
      h += '<button type="button" id="gmBtnReset" title="Revenir au contenu d\'origine">↺ Contenu d\'origine</button>';
    }
    h += '<button type="button" id="gmBtnPrint">🖨️ Imprimer</button>';
    h += '<button type="button" id="gmBtnPdf">📄 Enregistrer en PDF</button>';
    b.innerHTML = h;
    document.body.insertBefore(b, document.body.firstChild);
    var aide = document.createElement('div'); aide.className = 'gm-aide-edit';
    aide.innerHTML = '<strong>Mode modification activé.</strong> Cliquez sur un texte encadré pour le modifier. Utilisez <strong>✕</strong> pour retirer un élément et <strong>+ Ajouter</strong> pour en créer un. Vos changements sont enregistrés automatiquement sur cet appareil. Cliquez sur « Terminer les modifications » avant de remplir ou d\'imprimer.';
    b.parentNode.insertBefore(aide, b.nextSibling);
    var e = document.getElementById('gmBtnEdit'); if (e) e.addEventListener('click', function () { setEdition(!edition); });
    var r = document.getElementById('gmBtnReset'); if (r) r.addEventListener('click', GM.reinitialiser);
    document.getElementById('gmBtnPrint').addEventListener('click', function () { setEdition(false); window.print(); });
    document.getElementById('gmBtnPdf').addEventListener('click', function () {
      setEdition(false);
      alert('Pour enregistrer en PDF : dans la fenêtre qui va s\'ouvrir, choisissez « Enregistrer au format PDF » (ou « Microsoft Print to PDF ») comme imprimante, puis cliquez sur Enregistrer.');
      window.print();
    });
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

  /* ---------- Impression des zones de texte : tout le texte, format normal ---------- */
  GM.preparerImpression = function () {
    document.querySelectorAll('textarea').forEach(function (t) {
      if (t.closest('.gm-ctl')) return;
      var d = t.nextElementSibling;
      if (!(d && d.classList.contains('gm-ta-print'))) { d = document.createElement('div'); d.className = 'gm-ta-print'; t.parentNode.insertBefore(d, t.nextSibling); }
      d.textContent = t.value;
      var cs = getComputedStyle(t);
      d.style.fontSize = cs.fontSize;
      t.classList.add('gm-ta-imp');
    });
  };
  window.addEventListener('beforeprint', GM.preparerImpression);

  /* ---------- Démarrage ---------- */
  function demarrer() {
    GM.listes();
    document.querySelectorAll('.gm-sig').forEach(GM.signature);
    if (document.body.hasAttribute('data-gm-barre')) GM.barre({ info: document.body.getAttribute('data-gm-barre') || undefined });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
