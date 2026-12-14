(function(){
  var KW = /^(public|private|class|static|void|package|new|final|return|true|false|this|null)$/;
  var TY = /^(int|double|boolean|String|char|long|float)$/;

  function esc(s){
    return s.replace(/[&<>]/g, function(ch){
      return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : '&gt;';
    });
  }

  var RE = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g;

  function highlight(src){
    var out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(src)) !== null){
      out += esc(src.slice(last, m.index));
      var tok = m[0];
      if (m[1])            out += '<span class="c">' + esc(tok) + '</span>';
      else if (m[2] || m[3]) out += '<span class="s">' + esc(tok) + '</span>';
      else if (m[4])       out += '<span class="n">' + esc(tok) + '</span>';
      else if (KW.test(tok)) out += '<span class="k">' + tok + '</span>';
      else if (TY.test(tok)) out += '<span class="t">' + tok + '</span>';
      else                 out += esc(tok);
      last = m.index + tok.length;
    }
    return out + esc(src.slice(last));
  }

  var blocks = document.querySelectorAll('pre.code > code');
  for (var i = 0; i < blocks.length; i++){
    blocks[i].innerHTML = highlight(blocks[i].textContent);
  }

  // highlight the contents entry for whatever section is on screen
  var links = {};
  var anchors = document.querySelectorAll('nav.toc a');
  for (var j = 0; j < anchors.length; j++){
    links[anchors[j].getAttribute('href').slice(1)] = anchors[j];
  }

  var targets = document.querySelectorAll('section[id], h3[id]');
  if ('IntersectionObserver' in window){
    var seen = {};
    var obs = new IntersectionObserver(function(entries){
      for (var k = 0; k < entries.length; k++){
        seen[entries[k].target.id] = entries[k].isIntersecting;
      }
      var current = null;
      for (var m2 = 0; m2 < targets.length; m2++){
        if (seen[targets[m2].id]) { current = targets[m2].id; break; }
      }
      for (var id in links) links[id].classList.remove('on');
      if (current && links[current]) links[current].classList.add('on');
    }, { rootMargin: '-10% 0px -70% 0px' });
    for (var n = 0; n < targets.length; n++) obs.observe(targets[n]);
  }
})();

// ---------- Lesson 6: letter strips, compare figures and the String lab ----------
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // o: {edges, from, to, marks:[i..], mlen, diff, ghost}
  function strip(word, o){
    o = o || {};
    var s = el('div', 'strip' + (o.edges ? ' edges' : ''));
    var n = Math.max(word.length, o.ghost || 0);
    for (var i = 0; i < n; i++){
      var ch = i < word.length ? word.charAt(i) : '';
      var c = el('div', 'cell', ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch === '\t' ? '⇥' : ch);
      if (ch === ' ' || ch === '\n' || ch === '\t') c.classList.add('sp');
      if (i >= word.length) c.classList.add('ghost');
      if (o.from !== undefined && i >= o.from && i < o.to) c.classList.add('in');
      if (o.marks){
        for (var m = 0; m < o.marks.length; m++){
          if (i >= o.marks[m] && i < o.marks[m] + (o.mlen || 1)) c.classList.add('hit');
        }
      }
      if (o.diff === i) c.classList.add('diff');
      if (o.bad && o.bad.indexOf(i) !== -1) c.classList.add('diff');
      if (i < word.length){
        var ix = el('span', 'ix', String(i));
        if (o.edges && (i === o.from || i === o.to)) ix.classList.add('on');
        if (!o.edges && o.from !== undefined && i >= o.from && i < o.to) ix.classList.add('on');
        c.appendChild(ix);
        if (o.edges && i === word.length - 1){
          var end = el('span', 'ix end', String(word.length));
          if (o.from === word.length || o.to === word.length) end.classList.add('on');
          c.appendChild(end);
        }
      }
      s.appendChild(c);
    }
    if (o.edges && o.from !== undefined){
      [o.from, o.to].forEach(function(k){
        var f = el('span', 'fence');
        f.style.setProperty('--k', k);
        s.appendChild(f);
      });
    }
    return s;
  }

  function num(v){ return v === undefined || v === '' ? undefined : parseInt(v, 10); }

  var strips = document.querySelectorAll('.strip-wrap[data-word]');
  for (var i = 0; i < strips.length; i++){
    var d = strips[i].dataset, cap = strips[i].querySelector('.strip-cap');
    strips[i].textContent = '';
    strips[i].appendChild(strip(d.word, {
      edges: d.edges !== undefined,
      from: num(d.from), to: num(d.to),
      marks: d.marks ? d.marks.split(',').map(Number) : null,
      mlen: num(d.mlen)
    }));
    if (cap) strips[i].appendChild(cap);
  }

  // Java's String.compareTo, step by step
  function compare(a, b){
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++){
      if (a.charCodeAt(i) !== b.charCodeAt(i)) return { value: a.charCodeAt(i) - b.charCodeAt(i), at: i };
    }
    return { value: a.length - b.length, at: -1 };
  }

  function q(s){ return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }

  // what Java stores for the text typed between two quote marks
  function unescape(lit){
    var v = '';
    for (var i = 0; i < lit.length; i++){
      var ch = lit.charAt(i);
      if (ch === '"') return { error: 'will not compile — the " at index ' + i + ' ends the String early. Write \\" instead.' };
      if (ch !== '\\'){ v += ch; continue; }
      if (i + 1 >= lit.length) return { error: 'will not compile — unclosed string literal: the last \\ turns the closing " into a character.' };
      var nx = lit.charAt(++i);
      if (nx === 'n') v += '\n';
      else if (nx === 't') v += '\t';
      else if (nx === '"') v += '"';
      else if (nx === '\\') v += '\\';
      else if ('rbfs\'01234567u'.indexOf(nx) !== -1) return { error: 'Java knows \\' + nx + ', but it is not one of our four escapes: \\n \\t \\" \\\\' };
      else return { error: 'will not compile — illegal escape character: \\' + nx };
    }
    return { value: v };
  }
  function show(ch){ return ch === ' ' ? 'space' : "'" + ch + "'"; }

  function explain(a, b, r){
    if (r.at >= 0){
      var x = a.charAt(r.at), y = b.charAt(r.at);
      return 'First difference at index ' + r.at + ': ' + show(x) + ' is ' + x.charCodeAt(0) +
        ', ' + show(y) + ' is ' + y.charCodeAt(0) + '. ' + x.charCodeAt(0) + ' − ' + y.charCodeAt(0) + ' = ';
    }
    if (a.length === b.length) return 'Same length, no letter differs. The answer is ';
    return 'No letter differs until one word runs out, so Java subtracts the lengths: ' +
      a.length + ' − ' + b.length + ' = ';
  }

  function cmpFig(host, a, b){
    host.textContent = '';
    var r = compare(a, b), n = Math.max(a.length, b.length);
    var r1 = el('div', 'row'); r1.appendChild(el('span', 'who', q(a).length > 10 ? 'this' : q(a)));
    r1.appendChild(strip(a, { diff: r.at, ghost: n }));
    var r2 = el('div', 'row'); r2.appendChild(el('span', 'who', q(b).length > 10 ? 'other' : q(b)));
    r2.appendChild(strip(b, { diff: r.at, ghost: n }));
    host.appendChild(r1); host.appendChild(r2);
    var v = el('p', 'verdict', explain(a, b, r));
    v.appendChild(el('b', null, String(r.value)));
    host.appendChild(v);
    return r;
  }

  var figs = document.querySelectorAll('.cmpfig[data-a]');
  for (var f = 0; f < figs.length; f++) cmpFig(figs[f], figs[f].dataset.a, figs[f].dataset.b);

  // the lab
  var labs = document.querySelectorAll('.lab[data-mode="index"], .lab[data-mode="sub"], .lab[data-mode="esc"], .lab[data-mode="pass"], .lab[data-mode="cmp"]');
  for (var l = 0; l < labs.length; l++) (function(lab){
    var mode = lab.dataset.mode;
    var inputs = lab.querySelectorAll('input');
    var view = lab.querySelector('.lab-view');
    var code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out');

    function val(id){ return lab.querySelector('[data-f="' + id + '"]'); }

    function render(){
      view.textContent = '';
      out.textContent = '';
      var word = val('word').value;
      if (mode === 'index'){
        var part = val('part').value;
        var at = word.indexOf(part);
        view.appendChild(strip(word, { marks: at >= 0 ? [at] : null, mlen: part.length }));
        code.textContent = 'String word = ' + q(word) + ';\nSystem.out.println(word.length());\nSystem.out.println(word.indexOf(' + q(part) + '));';
        out.textContent = word.length + '\n' + at;
      } else if (mode === 'sub'){
        var b = parseInt(val('from').value, 10);
        var two = val('two').checked;
        val('to').disabled = !two;
        var e = two ? parseInt(val('to').value, 10) : word.length;
        if (isNaN(b)) b = 0;
        if (isNaN(e)) e = word.length;
        var bad = b < 0 || e > word.length || b > e;
        var ok = !bad;
        view.appendChild(strip(word, ok ? { edges: true, from: b, to: e } : { edges: true }));
        code.textContent = 'String word = ' + q(word) + ';\nSystem.out.println(word.substring(' + b + (two ? ', ' + e : '') + '));';
        if (ok){
          out.textContent = word.slice(b, e);
          if (b === e) out.appendChild(el('span', 'bad', '(an empty line — the empty String "")'));
        } else {
          out.appendChild(el('span', 'bad', 'Exception in thread "main" java.lang.StringIndexOutOfBoundsException: Range [' + b + ', ' + e + ') out of bounds for length ' + word.length));
        }
      } else if (mode === 'esc'){
        var r = unescape(word);
        code.textContent = 'String s = "' + word + '";\nSystem.out.println(s);\nSystem.out.println(s.length());';
        if (r.error){
          out.appendChild(el('span', 'bad', r.error));
        } else {
          view.appendChild(strip(r.value));
          out.textContent = r.value + '\n' + r.value.length;
        }
      } else if (mode === 'pass'){
        var U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', L = 'abcdefghijklmnopqrstuvwxyz', S = '!@#$%^&*';
        var cu = 0, cl = 0, cs = 0, ok = [], bad = [];
        for (var p = 0; p < word.length; p++){
          var ch = word.charAt(p);
          if (U.indexOf(ch) !== -1) cu++;
          if (L.indexOf(ch) !== -1) cl++;
          if (S.indexOf(ch) !== -1) cs++;
          if ((U + L + S).indexOf(ch) !== -1) ok.push(p); else bad.push(p);
        }
        var why = word.length < 6 ? 'too short (' + word.length + ' characters, need 6 to 12)'
          : word.length > 12 ? 'too long (' + word.length + ' characters, need 6 to 12)'
          : cu === 0 ? 'needs a capital letter'
          : cl === 0 ? 'needs a small letter'
          : cs === 0 ? 'needs a symbol from !@#$%^&*'
          : cu + cl + cs !== word.length ? 'counts add up to ' + (cu + cl + cs) + ', length is ' + word.length + ': something is in no group'
          : 'every rule holds';
        view.appendChild(strip(word, { marks: ok, mlen: 1, bad: bad }));
        view.appendChild(el('p', 'lab-why', 'countUpper = ' + cu + ' · countLower = ' + cl + ' · countSymbol = ' + cs + ' · length = ' + word.length + ' — ' + why));
        code.textContent = 'System.out.println(isValid(' + q(word) + '));';
        out.textContent = String(why === 'every rule holds');
      } else if (mode === 'cmp'){
        var other = val('other').value;
        var r = cmpFig(view, word, other);
        code.textContent = 'String a = ' + q(word) + ';\nString b = ' + q(other) + ';\nSystem.out.println(a.equals(b));\nSystem.out.println(a.compareTo(b));';
        out.textContent = (word === other) + '\n' + r.value;
      }
    }
    for (var k = 0; k < inputs.length; k++){
      inputs[k].addEventListener('input', render);
      inputs[k].addEventListener('change', render);
    }
    render();
  })(labs[l]);

  var codes = document.querySelectorAll('.codes[data-on]');
  for (var c = 0; c < codes.length; c++){
    var on = codes[c].dataset.on;
    var cells = codes[c].querySelectorAll('div');
    for (var z = 0; z < cells.length; z++){
      if (on.indexOf(cells[z].querySelector('b').textContent) !== -1) cells[z].classList.add('on');
    }
  }
})();

// ---------- Lesson 6: a window sliding along a word, one row per pass ----------
(function(){
  var hosts = document.querySelectorAll('.slides[data-word]');
  for (var h = 0; h < hosts.length; h++){
    var d = hosts[h].dataset, word = d.word, w = parseInt(d.w || '1', 10);
    var back = d.back !== undefined, want = d.want, over = d.over !== undefined;
    var last = over ? word.length - w + 1 : word.length - w;
    var idx = [];
    for (var i = 0; i <= last; i++) idx.push(i);
    if (back) idx.reverse();
    hosts[h].textContent = '';
    idx.forEach(function(i){
      var row = document.createElement('div'); row.className = 'row';
      var who = document.createElement('span'); who.className = 'who'; who.textContent = 'i = ' + i;
      var s = document.createElement('div'); s.className = 'strip';
      var n = Math.max(word.length, i + w);
      for (var k = 0; k < n; k++){
        var c = document.createElement('div');
        c.className = 'cell';
        var ch = k < word.length ? word.charAt(k) : '';
        c.textContent = ch === ' ' ? '␣' : ch;
        if (ch === ' ') c.classList.add('sp');
        if (k >= word.length) c.classList.add('ghost');
        if (k >= i && k < i + w) c.classList.add(want && word.substr(i, w) === want ? 'hit' : 'in');
        s.appendChild(c);
      }
      var got = document.createElement('span'); got.className = 'got';
      if (i + w > word.length){
        row.classList.add('boom');
        got.textContent = 'substring(' + i + ', ' + (i + w) + ') → exception';
      } else {
        var part = word.substr(i, w);
        got.textContent = 'substring(' + i + ', ' + (i + w) + ') → "' + part + '"';
        if (want && part === want){ var b = document.createElement('b'); b.textContent = '  count++'; got.appendChild(b); }
      }
      row.appendChild(who); row.appendChild(s); row.appendChild(got);
      hosts[h].appendChild(row);
    });
  }
})();

// ---------- Lesson 8: the inch grid, a Student object lab, a Height object lab ----------
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // Java's int division and % (both round toward zero, like JS trunc and %)
  function idiv(a, b){ return Math.trunc(a / b); }
  function jd(x){ return Number.isInteger(x) ? x.toFixed(1) : String(x); }
  function q(s){ return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }

  // n inches drawn in rows of 12 — every full row is one foot
  function inchGrid(n){
    var g = el('div', 'inchgrid');
    if (n < 0 || n > 240){
      g.appendChild(el('div', 'sum', n + ' inches → ' + n + ' / 12 = ' + idiv(n, 12) + ' ft, ' + n + ' % 12 = ' + (n % 12) + ' inc.'));
      return g;
    }
    for (var r = 0; r * 12 < n; r++){
      var left = Math.min(12, n - r * 12);
      var row = el('div', 'ir' + (left === 12 ? ' full' : ''));
      var cells = el('div', 'cells');
      for (var k = 0; k < left; k++) cells.appendChild(el('span', 'i'));
      row.appendChild(cells);
      row.appendChild(el('span', 'lbl', left === 12 ? '12 inc. = 1 ft' : left + ' inc. left over'));
      g.appendChild(row);
    }
    g.appendChild(el('div', 'sum', n + ' inches → ' + n + ' / 12 = ' + idiv(n, 12) + ' ft, ' + n + ' % 12 = ' + (n % 12) + ' inc.'));
    return g;
  }
  var grids = document.querySelectorAll('.inchgrid-host[data-n]');
  for (var i = 0; i < grids.length; i++){
    var cap = grids[i].querySelector('.strip-cap');
    grids[i].insertBefore(inchGrid(parseInt(grids[i].dataset.n, 10)), grids[i].firstChild);
  }

  // one object card: rows = [[field, value, state]]
  function card(name, type, rows){
    var c = el('div', 'obj');
    var h = el('div', 'obj-h'); h.appendChild(el('b', null, name)); h.appendChild(el('span', null, type));
    c.appendChild(h);
    rows.forEach(function(r){
      var f = el('div', 'f' + (r[2] ? ' ' + r[2] : ''));
      f.appendChild(el('span', 'k', r[0]));
      f.appendChild(el('span', 'v' + (r[1] === 'null' ? ' nul' : ''), r[1]));
      c.appendChild(f);
    });
    return c;
  }

  var labs = document.querySelectorAll('.lab[data-mode="student"], .lab[data-mode="height"]');
  for (var l = 0; l < labs.length; l++) (function(lab){
    var mode = lab.dataset.mode;
    var view = lab.querySelector('.lab-view');
    var code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out');
    var pick = lab.querySelector('[data-f="method"]');
    var arg = lab.querySelector('[data-f="arg"]');
    var s, lines, outs, mark, extra;

    function reset(){
      s = mode === 'student' ? { name: null, birthYear: 0, email: null, average: 0 } : { feet: 0, inches: 0 };
      lines = [mode === 'student' ? 'Student stu1 = new Student();' : 'Height h = new Height();'];
      outs = []; mark = {}; extra = null;
    }
    function say(t, bad){ outs.push({ t: t, bad: bad }); }

    function student(m, raw){
      var v = raw.trim();
      if (m === 'direct'){
        lines.push('stu1.birthYear = ' + v + ';');
        say('error: birthYear has private access in Student — nothing runs until this line is removed', true);
        mark = { birthYear: 'bad' };
        return;
      }
      if (m === 'print'){
        lines.push('stu1.printStudentInfos();');
        say('*****STUDENT INFOS=====');
        say("Student's name: " + s.name);
        say("Student's age: " + (2026 - s.birthYear));
        say("Student's mail: " + s.email);
        say("Student's average: " + jd(s.average));
        return;
      }
      if (m === 'setName' || m === 'setMail'){
        lines.push('stu1.' + m + '(' + q(raw) + ');');
        if (m === 'setName'){
          if (raw.length === 0){ say('Invalid name!'); mark = { name: 'bad' }; }
          else { s.name = raw; mark = { name: 'new' }; }
        } else {
          if (raw.length === 0 || raw.indexOf('@') <= 0){ say('Invalid mail!'); mark = { email: 'bad' }; }
          else { s.email = raw; mark = { email: 'new' }; }
        }
        return;
      }
      lines.push('stu1.' + m + '(' + v + ');');
      if (m === 'setYear'){
        if (!/^-?\d{1,9}$/.test(v)){ say('will not compile — setYear needs an int, like 2009', true); return; }
        var y = parseInt(v, 10);
        if (y > 1900 && y <= 2026){ s.birthYear = y; mark = { birthYear: 'new' }; }
        else { say('Invalid value!'); mark = { birthYear: 'bad' }; }
      } else {
        if (!/^-?\d{1,6}(\.\d{1,6})?$/.test(v)){ say('will not compile — setAvg needs a number, like 88.5', true); return; }
        var a = parseFloat(v);
        if (a < 0 || a > 100){ say('Invalid value!'); mark = { average: 'bad' }; }
        else { s.average = a; mark = { average: 'new' }; }
      }
    }

    function height(m, raw){
      var v = raw.trim();
      if (m === 'printHeight'){ lines.push('h.printHeight();'); say(s.feet + ' ft. ' + s.inches + ' inc.'); return; }
      lines.push('h.' + m + '(' + v + ');');
      if (!/^-?\d{1,4}$/.test(v)){ say('will not compile — ' + m + ' needs an int', true); return; }
      var n = parseInt(v, 10);
      if (m === 'setFeet'){
        if (n > 0){ s.feet = n; mark = { feet: 'new' }; } else mark = { feet: 'bad' };
        return;
      }
      var before = s.inches;
      if (m === 'setInches'){ if (n > 0) s.inches = n; else mark = { inches: 'bad' }; }
      else s.inches += n;
      // simplify()
      extra = s.inches;
      s.feet += idiv(s.inches, 12);
      s.inches = s.inches % 12;
      if (!(m === 'setInches' && n <= 0)) mark = { feet: 'new', inches: 'new' };
    }

    function render(){
      view.textContent = '';
      var row = el('div', 'objs');
      if (mode === 'student'){
        row.appendChild(card('stu1', 'Student', [
          ['name', s.name === null ? 'null' : q(s.name), mark.name],
          ['birthYear', String(s.birthYear), mark.birthYear],
          ['email', s.email === null ? 'null' : q(s.email), mark.email],
          ['average', jd(s.average), mark.average]
        ]));
      } else {
        row.appendChild(card('h', 'Height', [
          ['feet', String(s.feet), mark.feet],
          ['inches', String(s.inches), mark.inches]
        ]));
      }
      view.appendChild(row);
      if (mode === 'height' && extra !== null){
        view.appendChild(el('p', 'lab-why', 'simplify() saw inches = ' + extra + ':'));
        view.appendChild(inchGrid(extra));
      }
      code.textContent = lines.join('\n');
      out.textContent = '';
      outs.forEach(function(o){
        out.appendChild(o.bad ? el('span', 'bad', o.t) : document.createTextNode(o.t));
        out.appendChild(document.createTextNode('\n'));
      });
    }

    function run(m){
      mark = {}; extra = null;
      if (mode === 'student') student(m, arg.value); else height(m, arg.value);
      render();
    }

    lab.querySelector('[data-act="run"]').addEventListener('click', function(){ run(pick.value); });
    arg.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); run(pick.value); } });
    var more = lab.querySelectorAll('[data-act="call"]');
    for (var b = 0; b < more.length; b++) (function(btn){
      btn.addEventListener('click', function(){ run(btn.dataset.m); });
    })(more[b]);
    lab.querySelector('[data-act="reset"]').addEventListener('click', function(){ reset(); render(); });

    // open in a working state: the first lines of the class file
    reset();
    var seed = (lab.dataset.seed || '').split('|');
    for (var z = 0; z + 1 < seed.length; z += 2){
      mark = {}; extra = null;
      if (mode === 'student') student(seed[z], seed[z + 1]); else height(seed[z], seed[z + 1]);
    }
    render();
  })(labs[l]);
})();

/* ---------- Lesson 10: the reference lab (Lesson30 step by step) and the bank lab (static fields) ---------- */
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function jd(x){ return Number.isInteger(x) && Math.abs(x) < 1e7 ? x.toFixed(1) : String(x); }
  function card(name, type, rows, cls){
    var c = el('div', 'obj' + (cls ? ' ' + cls : ''));
    var h = el('div', 'obj-h'); h.appendChild(el('b', null, name)); h.appendChild(el('span', null, type));
    c.appendChild(h);
    rows.forEach(function(r){
      var f = el('div', 'f' + (r[2] ? ' ' + r[2] : ''));
      f.appendChild(el('span', 'k', r[0]));
      f.appendChild(el('span', 'v' + (r[1] === 'null' ? ' nul' : ''), r[1]));
      c.appendChild(f);
    });
    return c;
  }

  /* ----- reference lab: every line of Lesson30's main, one click at a time ----- */
  var STEPS = [
    { code: 'Height a = new Height(3,9);', note: 'new makes object #1. The variable a does not hold the object, it holds the way to it: an arrow to #1.' },
    { code: 'Height b = new Height(5,3);', note: 'A second object, #2, and a second arrow.' },
    { code: 'a.printHeight();\nb.printHeight();', note: 'Each arrow leads to a different object, so two different heights.' },
    { code: 'a = b ;', note: 'The arrow in b is copied into a. No Height is copied. #1 has no arrow left: nobody can ever reach it again.' },
    { code: 'a.printHeight();\nb.printHeight();', note: 'Two names, one object: both lines print #2.' },
    { code: 'b.add(2);', note: 'Changed through b ...' },
    { code: 'a.printHeight();\nb.printHeight();', note: '... and a sees it too, because there is only one object.' },
    { code: 'a.add(3);', note: 'Changed through a this time. Still the same object #2.' },
    { code: 'a.printHeight();\nb.printHeight();', note: 'Both 5 ft 8.' },
    { code: 'Height c = a ;', note: 'c gets a copy of the arrow in a. Three names for #2 now, and still no new object.' },
    { code: 'b.add(3);', note: 'One change, through b.' },
    { code: 'a.printHeight();\nb.printHeight();\nc.printHeight();', note: 'All three names print the same object.' },
    { code: 'a = new Height();', note: 'A brand-new object #3 (99 ft 11, the no-argument constructor). Only a moves; b and c still point at #2.' },
    { code: 'int x = 8 ;\nint y = 4 ;', note: 'Primitive variables: the number itself is in the box. No arrows.' },
    { code: 'x = y ;', note: 'The value 4 is copied into x.' },
    { code: 'y = 9 ;', note: 'y changes, x does not. Two boxes, two separate numbers.' }
  ];

  function refState(n){
    var s = { vars: {}, order: [], objs: {}, next: 1, out: [], moved: {}, changed: {} };
    function mk(f, i){ var id = s.next++; s.objs[id] = { f: f, i: i }; return id; }
    function setv(k, v){ if (s.order.indexOf(k) === -1) s.order.push(k); s.vars[k] = v; }
    function add(id, inc){ var o = s.objs[id]; o.i += inc; o.f += Math.floor(o.i / 12); o.i = o.i % 12; }
    function pr(k){ var o = s.objs[s.vars[k].ref]; s.out.push(o.f + ' ft. ' + o.i + ' inc.'); }
    for (var k = 0; k < n; k++){
      s.moved = {}; s.changed = {};
      switch (k){
        case 0: setv('a', { ref: mk(3, 9) }); s.moved.a = 1; break;
        case 1: setv('b', { ref: mk(5, 3) }); s.moved.b = 1; break;
        case 2: case 4: case 6: case 8: pr('a'); pr('b'); break;
        case 3: setv('a', { ref: s.vars.b.ref }); s.moved.a = 1; break;
        case 5: add(s.vars.b.ref, 2); s.changed[s.vars.b.ref] = 1; break;
        case 7: add(s.vars.a.ref, 3); s.changed[s.vars.a.ref] = 1; break;
        case 9: setv('c', { ref: s.vars.a.ref }); s.moved.c = 1; break;
        case 10: add(s.vars.b.ref, 3); s.changed[s.vars.b.ref] = 1; break;
        case 11: pr('a'); pr('b'); pr('c'); break;
        case 12: setv('a', { ref: mk(99, 11) }); s.moved.a = 1; break;
        case 13: setv('x', { val: 8 }); setv('y', { val: 4 }); s.moved.x = 1; s.moved.y = 1; break;
        case 14: s.vars.x = { val: s.vars.y.val }; s.moved.x = 1; break;
        case 15: s.vars.y = { val: 9 }; s.moved.y = 1; break;
      }
    }
    return s;
  }

  var rl = document.querySelectorAll('.lab[data-mode="refs"]');
  for (var r = 0; r < rl.length; r++) (function(lab){
    var view = lab.querySelector('.lab-view');
    var code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out');
    var stepLbl = lab.querySelector('.lab-step');
    var why = lab.querySelector('.lab-why');
    var n = 0;
    function render(){
      var s = refState(n);
      view.textContent = '';
      var mem = el('div', 'mem');
      var left = el('div'); left.appendChild(el('p', 'mem-lbl', 'variables'));
      var vars = el('div', 'vars');
      if (!s.order.length) vars.appendChild(el('div', 'lab-step', '(nothing yet)'));
      s.order.forEach(function(k){
        var v = s.vars[k], prim = v.val !== undefined;
        var box = el('div', 'var' + (prim ? ' prim' : '') + (s.moved[k] ? ' moved' : ''));
        box.appendChild(el('b', null, (prim ? 'int ' : 'Height ') + k));
        box.appendChild(el('span', 'to', prim ? String(v.val) : '→ #' + v.ref));
        vars.appendChild(box);
      });
      left.appendChild(vars);
      var right = el('div'); right.appendChild(el('p', 'mem-lbl', 'objects'));
      var heap = el('div', 'heap');
      Object.keys(s.objs).forEach(function(id){
        var o = s.objs[id];
        var names = s.order.filter(function(k){ return s.vars[k].ref === +id; });
        var c = card('#' + id, 'Height', [
          ['feet', String(o.f), s.changed[id] ? 'new' : null],
          ['inches', String(o.i), s.changed[id] ? 'new' : null]
        ], names.length ? null : 'gone');
        c.appendChild(el('div', 'who', names.length ? 'arrows from: ' + names.join(', ') : 'no arrows · garbage'));
        heap.appendChild(c);
      });
      if (!Object.keys(s.objs).length) heap.appendChild(el('div', 'lab-step', '(no objects yet)'));
      right.appendChild(heap);
      mem.appendChild(left); mem.appendChild(right);
      view.appendChild(mem);
      var lines = [];
      STEPS.forEach(function(st, i){
        st.code.split('\n').forEach(function(line){
          lines.push((i === n - 1 ? '→ ' : i < n ? '  ' : '  ') + (i < n ? line : '// ' + line));
        });
      });
      code.textContent = lines.join('\n');
      out.textContent = s.out.join('\n');
      stepLbl.textContent = 'step ' + n + ' of ' + STEPS.length;
      why.textContent = n ? STEPS[n - 1].note : 'Press Next to run the first line of Lesson30.main.';
    }
    lab.querySelector('[data-act="next"]').addEventListener('click', function(){ if (n < STEPS.length){ n++; render(); } });
    lab.querySelector('[data-act="prev"]').addEventListener('click', function(){ if (n > 0){ n--; render(); } });
    lab.querySelector('[data-act="reset"]').addEventListener('click', function(){ n = 0; render(); });
    render();
  })(rl[r]);

  /* ----- bank lab: BankAccount with its three static fields ----- */
  var bl = document.querySelectorAll('.lab[data-mode="bank"]');
  for (var b = 0; b < bl.length; b++) (function(lab){
    var view = lab.querySelector('.lab-view');
    var code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out');
    var fName = lab.querySelector('[data-f="name"]');
    var fBal = lab.querySelector('[data-f="bal"]');
    var pick = lab.querySelector('[data-f="acc"]');
    var fAmt = lab.querySelector('[data-f="amt"]');
    var st, lines, outs, mark;
    function reset(){
      st = { count: 0, fees: 0, accs: [] };
      lines = []; outs = []; mark = {};
    }
    function say(t, bad){ outs.push({ t: t, bad: bad }); }
    function q(s){ return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
    function money(raw){
      var v = raw.trim();
      if (!/^-?\d{1,6}(\.\d{1,2})?$/.test(v)) return null;
      return parseFloat(v);
    }
    function open(nameRaw, balRaw){
      if (st.accs.length >= 4){ say('(this lab keeps at most four accounts — press start over)', true); return; }
      var v = 'acc' + (st.accs.length + 1);
      var hasBal = balRaw.trim() !== '';
      var amt = hasBal ? money(balRaw) : 0;
      lines.push('BankAccount ' + v + ' = new BankAccount(' + q(nameRaw) + (hasBal ? ', ' + balRaw.trim() : '') + ');');
      if (amt === null){ say('will not compile — the balance must be a number, like 5000', true); lines.pop(); return; }
      var a = { v: v, first: null, last: null, bal: 0 };
      var i = nameRaw.indexOf(' ');
      if (i !== -1){ a.first = nameRaw.substring(0, i); a.last = nameRaw.substring(i + 1); }
      else say('Invalid name');
      if (amt > 0) a.bal = amt;
      st.accs.push(a);
      st.count++;
      mark = { count: 1, acc: v };
    }
    function fee(a, amount){ var f = amount * 0.05; st.fees += f; a.bal -= f; }
    function move(kind){
      var a = st.accs[+pick.value];
      if (!a){ say('make an account first', true); return; }
      var raw = fAmt.value.trim();
      lines.push(a.v + '.' + kind + '(' + raw + ');');
      var amount = money(raw);
      if (amount === null){ say('will not compile — ' + kind + ' needs a number', true); return; }
      if (kind === 'deposit'){
        if (amount > 0){ a.bal += amount; fee(a, amount); say('Current balance: ' + jd(a.bal)); mark = { fees: 1, acc: a.v }; }
        else say('Amount must be positive!');
      } else {
        if (amount > 0 && amount <= a.bal){ a.bal -= amount; fee(a, amount); say('Current balance: ' + jd(a.bal)); mark = { fees: 1, acc: a.v }; }
        else say('Invalid amount!');
      }
    }
    function render(){
      view.textContent = '';
      var share = el('div', 'share');
      share.appendChild(card('BankAccount', 'static · one copy for all', [
        ['bankName', '"Garanti"'],
        ['customersCount', String(st.count), mark.count ? 'new' : null],
        ['totalFees', jd(st.fees), mark.fees ? 'new' : null]
      ], 'static'));
      if (st.accs.length){
        share.appendChild(el('div', 'down', '↓ every object reads and writes this one box ↓'));
        var row = el('div', 'objs');
        st.accs.forEach(function(a){
          row.appendChild(card(a.v, 'one per object', [
            ['firstName', a.first === null ? 'null' : q(a.first)],
            ['lastName', a.last === null ? 'null' : q(a.last)],
            ['balance', jd(a.bal), mark.acc === a.v ? 'new' : null]
          ]));
        });
        share.appendChild(row);
      }
      view.appendChild(share);
      var keep = pick.value;
      pick.textContent = '';
      st.accs.forEach(function(a, i){ var o = el('option', null, a.v); o.value = i; pick.appendChild(o); });
      if (keep !== '' && +keep < st.accs.length) pick.value = keep;
      else if (st.accs.length) pick.value = st.accs.length - 1;
      code.textContent = lines.length ? lines.join('\n') : '// make an account';
      out.textContent = '';
      outs.forEach(function(o){
        out.appendChild(o.bad ? el('span', 'bad', o.t) : document.createTextNode(o.t));
        out.appendChild(document.createTextNode('\n'));
      });
    }
    lab.querySelector('[data-act="open"]').addEventListener('click', function(){ mark = {}; open(fName.value, fBal.value); render(); });
    lab.querySelector('[data-act="deposit"]').addEventListener('click', function(){ mark = {}; move('deposit'); render(); });
    lab.querySelector('[data-act="withdrawal"]').addEventListener('click', function(){ mark = {}; move('withdrawal'); render(); });
    lab.querySelector('[data-act="count"]').addEventListener('click', function(){ mark = {}; lines.push('BankAccount.printCount();'); say(String(st.count)); render(); });
    lab.querySelector('[data-act="fees"]').addEventListener('click', function(){ mark = {}; lines.push('BankAccount.printTotalFees();'); say(jd(st.fees)); render(); });
    lab.querySelector('[data-act="reset"]').addEventListener('click', function(){ reset(); render(); });
    reset();
    open('Selin Kavas', '5000');
    open('Ceyda Yazıcı', '');
    mark = {};
    render();
  })(bl[b]);
})();

/* ---------- Lesson 11: the call lab (frames of main and of the method, step by step) ---------- */
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function H(f, i){ return { type: 'Height', rows: [['feet', String(f)], ['inches', String(i)]] }; }
  function S(v){ return { type: 'String', rows: [['letters', '"' + v + '"']] }; }

  /* each step: line (index into code), main/meth: [type, name, value or '#id'], objs: {id: obj}, out, note,
     moved: names just changed, changed: object ids just changed. meth === null: no method running. */
  var SCEN = {
    int: {
      name: 'increment',
      code: ['public static void increment(int number) {', '    number++;', '    System.out.println("In method: " + number);', '}', '', '// in main:', 'int number = 9;', 'increment(number);', 'System.out.println("After method: " + number);'],
      steps: [
        { line: 6, main: [['int', 'number', 9]], meth: null, objs: {}, moved: ['number'], note: 'main has one variable, number, with 9 inside.' },
        { line: 7, main: [['int', 'number', 9]], meth: [['int', 'number', 9]], objs: {}, moved: ['m:number'], note: 'The call: a new frame for increment, with its own variable number. The value 9 is copied into it (number = a).' },
        { line: 1, main: [['int', 'number', 9]], meth: [['int', 'number', 10]], objs: {}, moved: ['m:number'], note: "number++ changes the method's own number. main's number is in a different frame." },
        { line: 2, main: [['int', 'number', 9]], meth: [['int', 'number', 10]], objs: {}, out: ['In method: 10'], note: "The method prints its own number: 10." },
        { line: 3, main: [['int', 'number', 9]], meth: 'ended', objs: {}, note: 'The method ends. Its frame, with the 10 inside, is thrown away.' },
        { line: 8, main: [['int', 'number', 9]], meth: null, objs: {}, out: ['After method: 9'], note: "main's number was never touched: 9." }
      ]
    },
    obj: {
      name: 'increment',
      code: ['public static void increment(Height ht) {', '    ht.add(1);', '}', '', '// in main:', 'Height h = new Height(4,2);', 'increment(h);', 'h.printHeight();'],
      steps: [
        { line: 5, main: [['Height', 'h', 1]], meth: null, objs: { 1: H(4, 2) }, moved: ['h'], note: 'new makes object #1; h holds an arrow to it.' },
        { line: 6, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1]], objs: { 1: H(4, 2) }, moved: ['m:ht'], note: 'The call copies the value in h, which is an arrow, into ht (ht = h). Two arrows, one object.' },
        { line: 1, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1]], objs: { 1: H(4, 3) }, changed: [1], note: 'ht.add(1) follows the arrow and changes the object itself.' },
        { line: 2, main: [['Height', 'h', 1]], meth: 'ended', objs: { 1: H(4, 3) }, note: 'The frame is thrown away, ht with it. The object is not in the frame, so it stays, changed.' },
        { line: 7, main: [['Height', 'h', 1]], meth: null, objs: { 1: H(4, 3) }, out: ['4 ft. 3 inc.'], note: 'h still leads to #1, which now has 3 inches.' }
      ]
    },
    'new': {
      name: 'increment2',
      code: ['public static void increment2(Height ht) {', '    int ft = ht.getFeet();', '    int inc = ht.getInches();', '    ht = new Height(ft, inc+1);', '}', '', '// in main, h is 4 ft. 3 inc. here', 'increment2(h);', 'h.printHeight();'],
      start: { main: [['Height', 'h', 1]], objs: { 1: H(4, 3) }, note: 'h already leads to a 4 ft 3 Height. Press Next to make the call.' },
      steps: [
        { line: 7, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1]], objs: { 1: H(4, 3) }, moved: ['m:ht'], note: 'ht gets a copy of the arrow in h.' },
        { line: 1, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1], ['int', 'ft', 4]], objs: { 1: H(4, 3) }, moved: ['m:ft'], note: 'The getter gives back a copy of the number 4. ft has no connection to the object.' },
        { line: 2, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1], ['int', 'ft', 4], ['int', 'inc', 3]], objs: { 1: H(4, 3) }, moved: ['m:inc'], note: 'The same for the inches: a copy of 3.' },
        { line: 3, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 2], ['int', 'ft', 4], ['int', 'inc', 3]], objs: { 1: H(4, 3), 2: H(4, 4) }, moved: ['m:ht'], changed: [2], note: "A new object #2, 4 ft 4. Its arrow goes into ht, the method's own variable. h is in another frame and still leads to #1." },
        { line: 4, main: [['Height', 'h', 1]], meth: 'ended', objs: { 1: H(4, 3), 2: H(4, 4) }, note: 'The frame is thrown away. Nothing leads to #2 any more: garbage. #1 was only read.' },
        { line: 8, main: [['Height', 'h', 1]], meth: null, objs: { 1: H(4, 3), 2: H(4, 4) }, out: ['4 ft. 3 inc.'], note: 'h prints #1, unchanged.' }
      ]
    },
    mix: {
      name: 'change',
      code: ['public static void change(Height ht) {', '    ht.add(1);', '    ht = new Height(1, 0);', '    ht.add(5);', '}', '', '// in main:', 'Height h = new Height(4, 3);', 'change(h);', 'h.printHeight();'],
      steps: [
        { line: 7, main: [['Height', 'h', 1]], meth: null, objs: { 1: H(4, 3) }, moved: ['h'], note: 'h leads to #1, 4 ft 3.' },
        { line: 8, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1]], objs: { 1: H(4, 3) }, moved: ['m:ht'], note: 'ht is a copy of the arrow: both lead to #1.' },
        { line: 1, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 1]], objs: { 1: H(4, 4) }, changed: [1], note: "ht.add(1) happens while ht still leads to h's object. This change counts." },
        { line: 2, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 2]], objs: { 1: H(4, 4), 2: H(1, 0) }, moved: ['m:ht'], changed: [2], note: 'The line to draw a line under: ht moves to a new object. From here on, nothing reaches #1.' },
        { line: 3, main: [['Height', 'h', 1]], meth: [['Height', 'ht', 2]], objs: { 1: H(4, 4), 2: H(1, 5) }, changed: [2], note: 'add(5) goes into #2.' },
        { line: 4, main: [['Height', 'h', 1]], meth: 'ended', objs: { 1: H(4, 4), 2: H(1, 5) }, note: 'Frame gone; #2 is garbage.' },
        { line: 9, main: [['Height', 'h', 1]], meth: null, objs: { 1: H(4, 4), 2: H(1, 5) }, out: ['4 ft. 4 inc.'], note: 'Only the inch added before the new arrow reached h.' }
      ]
    },
    str: {
      name: 'shout',
      code: ['public static void shout(String s) {', '    s = s + "!";', '    System.out.println("In method: " + s);', '}', '', '// in main:', 'String word = "Hello";', 'shout(word);', 'System.out.println(word);'],
      steps: [
        { line: 6, main: [['String', 'word', 1]], meth: null, objs: { 1: S('Hello') }, moved: ['word'], note: 'A String is an object too: word holds an arrow to it.' },
        { line: 7, main: [['String', 'word', 1]], meth: [['String', 's', 1]], objs: { 1: S('Hello') }, moved: ['m:s'], note: 's gets a copy of the arrow.' },
        { line: 1, main: [['String', 'word', 1]], meth: [['String', 's', 2]], objs: { 1: S('Hello'), 2: S('Hello!') }, moved: ['m:s'], changed: [2], note: 's + "!" cannot change "Hello": Strings never change. It builds a new String, and only s is pointed at it.' },
        { line: 2, main: [['String', 'word', 1]], meth: [['String', 's', 2]], objs: { 1: S('Hello'), 2: S('Hello!') }, out: ['In method: Hello!'], note: "The method prints its own s." },
        { line: 3, main: [['String', 'word', 1]], meth: 'ended', objs: { 1: S('Hello'), 2: S('Hello!') }, note: 'Frame gone; "Hello!" is garbage.' },
        { line: 8, main: [['String', 'word', 1]], meth: null, objs: { 1: S('Hello'), 2: S('Hello!') }, out: ['Hello'], note: 'word still leads to "Hello".' }
      ]
    }
  };

  function card(id, o, cls){
    var c = el('div', 'obj' + (cls ? ' ' + cls : ''));
    var h = el('div', 'obj-h'); h.appendChild(el('b', null, '#' + id)); h.appendChild(el('span', null, o.type));
    c.appendChild(h);
    o.rows.forEach(function(r){
      var f = el('div', 'f' + (cls && cls.indexOf('chg') !== -1 ? ' new' : ''));
      f.appendChild(el('span', 'k', r[0])); f.appendChild(el('span', 'v', r[1]));
      c.appendChild(f);
    });
    return c;
  }

  var labs = document.querySelectorAll('.lab[data-mode="calls"]');
  for (var z = 0; z < labs.length; z++) (function(lab){
    var sel = lab.querySelector('[data-f="scen"]');
    var view = lab.querySelector('.lab-view');
    var code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out');
    var stepLbl = lab.querySelector('.lab-step');
    var why = lab.querySelector('.lab-why');
    var n = 0;

    function frame(title, vars, prefix, moved, cls){
      var f = el('div', 'frame' + (cls ? ' ' + cls : ''));
      f.appendChild(el('p', 'frame-h', title));
      var box = el('div', 'vars');
      vars.forEach(function(v){
        var prim = v[0] === 'int';
        var d = el('div', 'var' + (prim ? ' prim' : '') + (moved.indexOf(prefix + v[1]) !== -1 ? ' moved' : ''));
        d.appendChild(el('b', null, v[0] + ' ' + v[1]));
        d.appendChild(el('span', 'to', prim ? String(v[2]) : '→ #' + v[2]));
        box.appendChild(d);
      });
      f.appendChild(box);
      return f;
    }

    function render(){
      var sc = SCEN[sel.value];
      var st = n === 0 ? (sc.start || { main: [], objs: {}, note: 'Press Next to run the first line.' }) : sc.steps[n - 1];
      var meth = n === 0 ? null : st.meth;
      var moved = st.moved || [], changed = st.changed || [];
      view.textContent = '';
      var mem = el('div', 'mem calls');
      var left = el('div');
      left.appendChild(el('p', 'mem-lbl', 'frames'));
      if (st.main.length) left.appendChild(frame('frame of main', st.main, '', moved, 'main'));
      else left.appendChild(el('div', 'lab-step', '(nothing yet)'));
      if (meth === 'ended'){
        var g = el('div', 'frame ended'); g.appendChild(el('p', 'frame-h', 'frame of ' + sc.name + ' · thrown away')); left.appendChild(g);
      } else if (meth){
        left.appendChild(frame('frame of ' + sc.name, meth, 'm:', moved));
      }
      var right = el('div'); right.appendChild(el('p', 'mem-lbl', 'objects'));
      var heap = el('div', 'heap');
      var ids = Object.keys(st.objs);
      if (!ids.length) heap.appendChild(el('div', 'lab-step', sel.value === 'int' ? '(no objects: ints live inside the variables)' : '(no objects yet)'));
      ids.forEach(function(id){
        var from = [];
        st.main.forEach(function(v){ if (v[0] !== 'int' && v[2] === +id) from.push(v[1]); });
        if (meth && meth !== 'ended') meth.forEach(function(v){ if (v[0] !== 'int' && v[2] === +id) from.push(v[1] + ' (in ' + sc.name + ')'); });
        var cls = (from.length ? '' : 'gone') + (changed.indexOf(+id) !== -1 ? ' chg' : '');
        var c = card(id, st.objs[id], cls.trim());
        c.appendChild(el('div', 'who', from.length ? 'arrows from: ' + from.join(', ') : 'no arrows · garbage'));
        heap.appendChild(c);
      });
      right.appendChild(heap);
      mem.appendChild(left); mem.appendChild(right);
      view.appendChild(mem);
      var cur = n === 0 ? -1 : st.line;
      code.textContent = sc.code.map(function(line, i){ return (i === cur ? '→ ' : '  ') + line; }).join('\n');
      var o = [];
      for (var k = 0; k < n; k++) if (sc.steps[k].out) o = o.concat(sc.steps[k].out);
      out.textContent = o.join('\n');
      stepLbl.textContent = 'step ' + n + ' of ' + sc.steps.length;
      why.textContent = st.note;
    }
    sel.addEventListener('change', function(){ n = 0; render(); });
    lab.querySelector('[data-act="next"]').addEventListener('click', function(){ if (n < SCEN[sel.value].steps.length){ n++; render(); } });
    lab.querySelector('[data-act="prev"]').addEventListener('click', function(){ if (n > 0){ n--; render(); } });
    lab.querySelector('[data-act="reset"]').addEventListener('click', function(){ n = 0; render(); });
    render();
  })(labs[z]);
})();

/* ---------- Lesson 12: the array lab (int[] arr, get / set / length / traversals) ---------- */
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  var labs = document.querySelectorAll('.lab[data-mode="array"]');
  for (var z = 0; z < labs.length; z++) (function(lab){
    function f(id){ return lab.querySelector('[data-f="' + id + '"]'); }
    var view = lab.querySelector('.lab-view'), code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out'), why = lab.querySelector('.lab-why');
    var arr = null, src = '';

    function parse(){
      var raw = f('vals').value.trim();
      if (raw === src && arr) return true;
      var parts = raw === '' ? [] : raw.split(',');
      var a = [];
      for (var i = 0; i < parts.length; i++){
        var p = parts[i].trim();
        if (!/^-?\d+$/.test(p)) { why.textContent = '"' + p + '" is not an int. An int[] holds only whole numbers.'; return false; }
        a.push(parseInt(p, 10));
      }
      if (a.length > 16){ why.textContent = 'Keep it to 16 values or fewer for the picture.'; return false; }
      arr = a; src = raw; return true;
    }
    function decl(){ return 'int[] arr = {' + arr.join(', ') + '};'; }
    function draw(hits, ghostAt){
      view.textContent = '';
      var w = el('div', 'strip-wrap'), s = el('div', 'strip arr');
      arr.forEach(function(v, i){
        var c = el('div', 'cell' + (hits.indexOf(i) !== -1 ? ' hit' : ''), String(v));
        var ix = el('span', 'ix' + (hits.indexOf(i) !== -1 ? ' on' : ''), String(i));
        c.appendChild(ix); s.appendChild(c);
      });
      if (ghostAt !== undefined){
        var g = el('div', 'cell ghost diff', '?'); g.appendChild(el('span', 'ix on', String(ghostAt))); s.appendChild(g);
      }
      if (!arr.length) s.appendChild(el('div', 'cell ghost', ' '));
      w.appendChild(s); view.appendChild(w);
    }
    function oob(i){
      return 'Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index ' + i + ' out of bounds for length ' + arr.length;
    }
    function show(lines, text, note, hits, bad, ghostAt){
      code.textContent = decl() + '\n' + lines.join('\n');
      out.textContent = '';
      if (text) out.appendChild(document.createTextNode(text));
      if (bad){ var b = el('span', 'bad', bad); if (text) out.appendChild(document.createTextNode(text.slice(-1) === '\n' || text.slice(-1) === ' ' ? '' : '\n')); out.appendChild(b); }
      why.textContent = note;
      draw(hits || [], ghostAt);
    }
    function run(act){
      if (!parse()) return;
      var i = parseInt(f('idx').value, 10); if (isNaN(i)) i = 0;
      var nv = parseInt(f('nv').value, 10); if (isNaN(nv)) nv = 0;
      var n = arr.length, k, o = '', hits = [];
      var bad = i < 0 || i >= n;
      var ghost = (i === n) ? n : undefined;
      if (act === 'get'){
        if (bad) show(['System.out.println(arr[' + i + ']);'], '', 'Index ' + i + ' is ' + (i < 0 ? 'below 0' : 'not below the length ' + n) + '. Valid indexes: 0 to ' + (n - 1) + '. It compiles, then crashes.', [], oob(i), ghost);
        else show(['System.out.println(arr[' + i + ']);'], String(arr[i]), 'Box ' + i + ' holds ' + arr[i] + '. (Box ' + i + ' is element number ' + (i + 1) + ' if you count like a person.)', [i]);
      } else if (act === 'set'){
        if (bad) show(['arr[' + i + '] = ' + nv + ';'], '', 'There is no box ' + i + ' to write into. An array cannot grow.', [], oob(i), ghost);
        else { arr[i] = nv; src = arr.join(', '); f('vals').value = src; show(['arr[' + i + '] = ' + nv + ';'], '', 'Only box ' + i + ' changed. The values box above shows the array now.', [i]); }
      } else if (act === 'len'){
        show(['System.out.println(arr.length);'], String(n), 'length: no parentheses. The last index is length - 1 = ' + (n - 1) + '.', []);
      } else if (act === 'fwd'){
        for (k = 0; k < n; k++){ o += arr[k] + ' '; hits.push(k); }
        show(['for (int i = 0; i < arr.length; i++) {', '    System.out.print(arr[i] + " ");', '}'], o, 'i went 0, 1, … ' + (n - 1) + ', and stopped when i reached ' + n + ', the length.', hits);
      } else if (act === 'back'){
        for (k = n - 1; k >= 0; k--){ o += arr[k] + ' '; hits.push(k); }
        show(['for (int i = arr.length - 1; i >= 0; i--) {', '    System.out.print(arr[i] + " ");', '}'], o, 'Started at index ' + (n - 1) + ' and went down to 0. The array itself did not change.', hits);
      } else if (act === 'sum'){
        var t = 0; for (k = 0; k < n; k++){ t += arr[k]; hits.push(k); }
        show(['int total = 0;', 'for (int i = 0; i < arr.length; i++) {', '    total += arr[i];', '}', 'System.out.println(total);'], String(t), 'Every element added once. (Adding i instead of arr[i] would give ' + (n * (n - 1) / 2) + ', the sum of the indexes.)', hits);
      } else if (act === 'even'){
        var et = 0, ec = 0; for (k = 0; k < n; k++){ if (arr[k] % 2 === 0){ et += arr[k]; ec++; hits.push(k); } }
        show(['int total = 0;', 'int count = 0;', 'for (int i = 0; i < arr.length; i++) {', '    if (arr[i] % 2 == 0) {', '        total += arr[i];', '        count++;', '    }', '}', 'System.out.println(total);', 'System.out.println(count);'], et + '\n' + ec, 'Green: the elements that passed the test arr[i] % 2 == 0.', hits);
      } else if (act === 'pairs'){
        var lines = [];
        for (k = n - 1; k > 0; k--){ lines.push(arr[k - 1] + ' ' + arr[k]); }
        for (k = 0; k < n; k++) hits.push(k);
        show(['for (int i = arr.length - 1; i > 0; i--) {', '    System.out.println(arr[i-1] + " " + arr[i]);', '}'], lines.join('\n'), n + ' elements give ' + Math.max(n - 1, 0) + ' pairs. The loop stops at i = 1, so arr[i-1] is never arr[-1].', hits);
      }
    }
    lab.querySelectorAll('[data-act]').forEach(function(b){ b.addEventListener('click', function(){ run(b.dataset.act); }); });
    f('vals').addEventListener('change', function(){ src = ''; if (parse()) { code.textContent = decl(); out.textContent = ''; why.textContent = 'New array, length ' + arr.length + '.'; draw([]); } });
    if (parse()){ code.textContent = decl(); why.textContent = 'Pick an operation. Try index -1, or an index equal to the length.'; draw([]); }
  })(labs[z]);
})();

/* ---------- Lesson 13: the algorithm lab (printArr, reverse, max/min, isIncreasing, for-each) ---------- */
/* Lesson 14 adds: jump, streak, mode, rotl, rotr, rotbad, merge (second input data-f="vals2"), and data-start. */
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  var labs = document.querySelectorAll('.lab[data-mode="algo"]');
  for (var z = 0; z < labs.length; z++) (function(lab){
    var inp = lab.querySelector('[data-f="vals"]');
    var view = lab.querySelector('.lab-view'), code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out'), why = lab.querySelector('.lab-why');

    function parse(){
      var raw = inp.value.trim(), parts = raw === '' ? [] : raw.split(','), a = [];
      for (var i = 0; i < parts.length; i++){
        var p = parts[i].trim();
        if (!/^-?\d+$/.test(p)) { why.textContent = '"' + p + '" is not an int. An int[] holds only whole numbers.'; return null; }
        a.push(parseInt(p, 10));
      }
      if (a.length > 12){ why.textContent = 'Keep it to 12 values or fewer for the pictures.'; return null; }
      return a;
    }
    var inp2 = lab.querySelector('[data-f="vals2"]');
    function parse2(){
      if (!inp2) return [];
      var raw = inp2.value.trim(), parts = raw === '' ? [] : raw.split(','), b = [];
      for (var i = 0; i < parts.length; i++){
        var p = parts[i].trim();
        if (!/^-?\d+$/.test(p)) { why.textContent = 'b: "' + p + '" is not an int.'; return null; }
        b.push(parseInt(p, 10));
      }
      if (b.length > 8){ why.textContent = 'Keep b to 8 values or fewer for the pictures.'; return null; }
      return b;
    }
    function fmt(a){ return '{' + a.join(', ') + '}'; }
    function row(label, a, hits, diffs, note){
      var r = el('div', 'row');
      r.appendChild(el('span', 'who', label));
      var s = el('div', 'strip arr');
      a.forEach(function(v, i){
        var cls = 'cell' + (hits.indexOf(i) !== -1 ? ' hit' : '') + (diffs.indexOf(i) !== -1 ? ' diff' : '');
        var c = el('div', cls, String(v));
        c.appendChild(el('span', 'ix' + (hits.indexOf(i) !== -1 || diffs.indexOf(i) !== -1 ? ' on' : ''), String(i)));
        s.appendChild(c);
      });
      if (!a.length) s.appendChild(el('div', 'cell ghost', ' '));
      r.appendChild(s);
      if (note) r.appendChild(el('span', 'got', note));
      return r;
    }
    function show(lines, text, note, rows){
      code.textContent = lines.join('\n');
      out.textContent = text;
      why.textContent = note;
      view.textContent = '';
      var w = el('div', 'steps ixs');
      rows.forEach(function(r){ w.appendChild(r); });
      view.appendChild(w);
    }
    function swapLoop(a, cond){
      var rows = [row('start', a.slice(), [], [], 'length ' + a.length + (cond === 'half' ? ', length/2 = ' + Math.floor(a.length / 2) : ''))];
      var n = a.length, stop = cond === 'half' ? Math.floor(n / 2) : n;
      for (var i = 0; i < stop; i++){
        var j = n - 1 - i, t = a[i]; a[i] = a[j]; a[j] = t;
        rows.push(row('i = ' + i, a.slice(), [i, j], [], i === j ? 'swap ' + i + ' with itself' : 'swap ' + i + ' and ' + j));
      }
      return rows;
    }
    function decl(a){ return 'int[] arr = {' + a.join(', ') + '};'; }

    function run(act){
      var a = parse(); if (!a) return;
      var n = a.length, i, rows = [];
      if (act === 'print'){
        var marks = [];
        for (i = 0; i < n - 1; i++) marks.push(i);
        show([decl(a), 'printArr(arr);'], fmt(a), n ? n + ' values, ' + Math.max(n - 1, 0) + ' commas. Green: i < arr.length-1 gets ", ". Amber: the last, printed alone.' : 'Empty array: the loop never runs, only the braces.', [row('commas', a, marks, n ? [n - 1] : [], '')]);
      } else if (act === 'rev' || act === 'revfull'){
        var half = act === 'rev';
        rows = swapLoop(a, half ? 'half' : 'full');
        show([decl(a.slice()), 'for (int i = 0; i < arr.length' + (half ? '/2' : '') + '; i++) {', '    int temp = arr[i];', '    arr[i] = arr[arr.length-1-i];', '    arr[arr.length-1-i] = temp;', '}', 'printArr(arr);'].map(function(l, k){ return k === 0 ? decl(parse()) : l; }),
          fmt(a), half ? Math.floor(n / 2) + ' swaps. ' + (n % 2 ? 'The middle box, index ' + Math.floor(n / 2) + ', has no partner and stays.' : 'Even length: no middle box.') : 'After the middle, every pair is swapped back. Each pair was swapped twice: the array is as it started.', rows);
      } else if (act === 'max'){
        if (!n){ show([decl(a)], '', 'max/min need at least one element.', []); return; }
        var max = -2147483648, min = 2147483647, mi = 0, ni = 0;
        for (i = 0; i < n; i++){
          var note = [];
          if (a[i] > max){ max = a[i]; mi = i; note.push('new max'); }
          if (a[i] < min){ min = a[i]; ni = i; note.push('new min'); }
          rows.push(row('i = ' + i, a, [i], [], 'max ' + max + ' · min ' + min + (note.length ? ' · ' + note.join(', ') : '')));
        }
        rows.push(row('answer', a, [mi], [ni], 'maxIndex ' + mi + ' (green) · min at ' + ni + ' (amber)'));
        show([decl(a), 'int maxIndex = 0;', 'int max = Integer.MIN_VALUE;', 'int min = Integer.MAX_VALUE;', 'for (int i = 0; i < arr.length; i++) {', '    if (arr[i] > max) {', '        max = arr[i];', '        maxIndex = i;', '    }', '    if (arr[i] < min) {', '        min = arr[i];', '    }', '}', 'System.out.println(max + " " + min);', 'System.out.println(maxIndex);'],
          max + ' ' + min + '\n' + mi, 'Two separate ifs: one element can change both. With ties, > keeps the first.', rows);
      } else if (act === 'inc'){
        var res = true;
        for (i = 0; i < n - 1; i++){
          if (a[i] >= a[i + 1]){ rows.push(row('i = ' + i, a, [], [i, i + 1], a[i] + ' >= ' + a[i + 1] + '? yes · return false')); res = false; break; }
          rows.push(row('i = ' + i, a, [i, i + 1], [], a[i] + ' >= ' + a[i + 1] + '? no'));
        }
        if (res) rows.push(row('after', a, [], [], n < 2 ? 'loop ran 0 times · return true' : 'no problem found · return true'));
        show([decl(a), 'System.out.println(isIncreasing(arr));'], String(res), res ? 'Every pair checked, so true is only decided after the loop.' : 'Stopped at the first problem. The pairs after it were never checked.', rows);
      } else if (act === 'each'){
        var fixed = a.map(function(){ return 99; });
        rows.push(row('for-each', a, [], [], 'item = 99 changes only the copy'));
        rows.push(row('index loop', fixed, fixed.map(function(v, k){ return k; }), [], 'arr[i] = 99 writes the boxes'));
        show([decl(a), 'for (int item : arr) {', '    item = 99;', '}', 'printArr(arr);', '', 'for (int i = 0; i < arr.length; i++) {', '    arr[i] = 99;', '}', 'printArr(arr);'], fmt(a) + '\n' + fmt(fixed), 'for-each is read only: its variable is a copy of each element.', rows);
      }
      else if (act === 'jump'){
        if (n < 2){ show([decl(a)], '', 'Neighbours need at least two values: n values have n - 1 gaps.', []); return; }
        var rises = 0, big = a[1] - a[0], day = 0;
        for (i = 0; i < n - 1; i++){
          var d = a[i + 1] - a[i], nt = [];
          if (d > 0){ rises++; nt.push('rise'); }
          if (d > big){ big = d; day = i; nt.push('new biggest'); }
          rows.push(row('i = ' + i, a, [i + 1], [i], (d >= 0 ? '+' : '') + d + (nt.length ? ' · ' + nt.join(', ') : '') + ' · rises ' + rises));
        }
        rows.push(row('answer', a, [day + 1], [day], 'biggest jump ' + big + ', from index ' + day));
        show([decl(a), 'int rises = 0;', 'int bigJump = arr[1] - arr[0];', 'int jumpDay = 0;', 'for (int i = 0; i < arr.length - 1; i++) {', '    int diff = arr[i + 1] - arr[i];', '    if (diff > 0) {', '        rises++;', '    }', '    if (diff > bigJump) {', '        bigJump = diff;', '        jumpDay = i;', '    }', '}', 'System.out.println(rises + " " + bigJump + " " + jumpDay);'],
          rises + ' ' + big + ' ' + day, n + ' values, ' + (n - 1) + ' gaps. Amber: arr[i], green: arr[i+1].', rows);
      } else if (act === 'streak'){
        if (!n){ show([decl(a)], '', 'The streak code needs at least one element (it reads arr[0]).', []); return; }
        var bl = 1, bs = 0, cl = 1;
        rows.push(row('start', a, [0], [], 'curLen 1 · bestLen 1 · bestStart 0'));
        for (i = 1; i < n; i++){
          var same = a[i] === a[i - 1];
          cl = same ? cl + 1 : 1;
          var got = false;
          if (cl > bl){ bl = cl; bs = i - cl + 1; got = true; }
          var run = []; for (var r = i - cl + 1; r <= i; r++) run.push(r);
          rows.push(row('i = ' + i, a, run, same ? [] : [i - 1], (same ? 'same' : 'different') + ' · curLen ' + cl + (got ? ' · new best, starts at ' + bs : ' · best ' + bl)));
        }
        var win = []; for (i = bs; i < bs + bl; i++) win.push(i);
        rows.push(row('answer', a, win, [], 'value ' + a[bs] + ', length ' + bl + ', starts at ' + bs));
        show([decl(a), 'int bestLen = 1;', 'int bestStart = 0;', 'int curLen = 1;', 'for (int i = 1; i < arr.length; i++) {', '    if (arr[i] == arr[i - 1]) {', '        curLen++;', '    } else {', '        curLen = 1;', '    }', '    if (curLen > bestLen) {', '        bestLen = curLen;', '        bestStart = i - curLen + 1;', '    }', '}', 'System.out.println("value " + arr[bestStart] + ", length " + bestLen + ", starts at " + bestStart);'],
          'value ' + a[bs] + ', length ' + bl + ', starts at ' + bs, 'Green: the streak the loop is in. The best is checked every round, so a streak at the very end is not missed.', rows);
      } else if (act === 'mode'){
        if (!n){ show([decl(a)], '', 'The mode needs at least one element.', []); return; }
        var bc = 0, mx = 0;
        for (i = 0; i < n; i++){
          var c = 0, where = [];
          for (var j = 0; j < n; j++) if (a[j] === a[i]){ c++; where.push(j); }
          var nb = c > bc; if (nb){ bc = c; mx = i; }
          rows.push(row('i = ' + i, a, where, [i], 'arr[i] = ' + a[i] + ' · count ' + c + (nb ? ' · new best' : '')));
        }
        var all = []; for (i = 0; i < n; i++) if (a[i] === a[mx]) all.push(i);
        rows.push(row('answer', a, all, [], a[mx] + ' appears ' + bc + ' times'));
        show([decl(a), 'int bestCount = 0;', 'int modeIndex = 0;', 'for (int i = 0; i < arr.length; i++) {', '    int count = 0;', '    for (int j = 0; j < arr.length; j++) {', '        if (arr[j] == arr[i]) {', '            count++;', '        }', '    }', '    if (count > bestCount) {', '        bestCount = count;', '        modeIndex = i;', '    }', '}', 'System.out.println(arr[modeIndex] + " appears " + bestCount + " times");'],
          a[mx] + ' appears ' + bc + ' times', 'Amber: the element being counted. Green: every place its value appears. The inner loop runs ' + (n * n) + ' times in all.', rows);
      } else if (act === 'rotl' || act === 'rotr' || act === 'rotbad'){
        if (!n){ show([decl(a)], '{}', 'Nothing to rotate.', []); return; }
        var b = a.slice(), lines;
        if (act === 'rotl'){
          var f = b[0];
          rows.push(row('first = ' + f, b.slice(), [], [0], 'save the one that falls off'));
          for (i = 0; i < n - 1; i++){ b[i] = b[i + 1]; rows.push(row('i = ' + i, b.slice(), [i], [i + 1], 'q[' + i + '] = q[' + (i + 1) + ']')); }
          b[n - 1] = f; rows.push(row('last = first', b.slice(), [n - 1], [], 'put it at the end'));
          lines = [decl(a), 'int first = arr[0];', 'for (int i = 0; i < arr.length - 1; i++) {', '    arr[i] = arr[i + 1];', '}', 'arr[arr.length - 1] = first;', 'printArr(arr);'];
          show(lines, fmt(b), 'Rotate left reads ahead (i + 1), so it copies forwards.', rows);
        } else {
          var l = b[n - 1], back = act === 'rotr';
          rows.push(row('last = ' + l, b.slice(), [], [n - 1], 'save the one that falls off'));
          if (back){ for (i = n - 1; i > 0; i--){ b[i] = b[i - 1]; rows.push(row('i = ' + i, b.slice(), [i], [i - 1], 'q[' + i + '] = q[' + (i - 1) + ']')); } }
          else { for (i = 1; i < n; i++){ b[i] = b[i - 1]; rows.push(row('i = ' + i, b.slice(), [i], [i - 1], 'q[' + i + '] = q[' + (i - 1) + ']')); } }
          b[0] = l; rows.push(row('q[0] = last', b.slice(), [0], [], back ? 'put it at the start' : 'the first value was smeared everywhere'));
          lines = [decl(a), 'int last = arr[arr.length - 1];', back ? 'for (int i = arr.length - 1; i > 0; i--) {' : 'for (int i = 1; i < arr.length; i++) {', '    arr[i] = arr[i - 1];', '}', 'arr[0] = last;', 'printArr(arr);'];
          show(lines, fmt(b), back ? 'Rotate right reads behind (i - 1), so it copies backwards: each box is read before it is overwritten.' : 'Forwards, each box copies the box before it after that box was already overwritten.', rows);
        }
      } else if (act === 'merge'){
        var bb = parse2(); if (!bb) return;
        var sortedA = true, sortedB = true;
        for (i = 0; i < n - 1; i++) if (a[i] > a[i + 1]) sortedA = false;
        for (i = 0; i < bb.length - 1; i++) if (bb[i] > bb[i + 1]) sortedB = false;
        if (!sortedA || !sortedB){ show([decl(a), 'int[] b = ' + fmt(bb) + ';'], '', 'merge needs two arrays that are already sorted from small to big. ' + (!sortedA ? 'arr' : 'b') + ' is not.', []); return; }
        var res = [], x = 0, y = 0, both = a.concat(['|']).concat(bb);
        function mrow(lbl, tookA, tookB, cmpA, cmpB, note){
          var hits = [], diffs = [];
          if (tookA !== null) hits.push(tookA); if (tookB !== null) hits.push(n + 1 + tookB);
          if (cmpA !== null) diffs.push(cmpA); if (cmpB !== null) diffs.push(n + 1 + cmpB);
          var r = row(lbl, both, hits, diffs, note);
          var cells = r.querySelectorAll('.cell');
          for (var q = 0; q < cells.length; q++){
            var ixs = cells[q].querySelector('.ix'); if (ixs) ixs.remove();
            if (q === n) cells[q].className = 'cell sp';
            else if (hits.indexOf(q) === -1 && diffs.indexOf(q) === -1 && ((q < n && q < x) || (q > n && q - n - 1 < y))) cells[q].className = 'cell ghost';
          }
          return r;
        }
        while (x < n && y < bb.length){
          if (a[x] <= bb[y]){ res.push(a[x]); rows.push(mrow('k = ' + (res.length - 1), x, null, null, y, a[x] + ' <= ' + bb[y] + ' → take ' + a[x])); x++; }
          else { res.push(bb[y]); rows.push(mrow('k = ' + (res.length - 1), null, y, x, null, a[x] + ' > ' + bb[y] + ' → take ' + bb[y])); y++; }
        }
        while (x < n){ res.push(a[x]); rows.push(mrow('rest of a', x, null, null, null, 'copy ' + a[x])); x++; }
        while (y < bb.length){ res.push(bb[y]); rows.push(mrow('rest of b', null, y, null, null, 'copy ' + bb[y])); y++; }
        show(['int[] a = ' + fmt(a) + ';', 'int[] b = ' + fmt(bb) + ';', 'printArr(merge(a, b));'], fmt(res), 'Left of the bar: arr; right: b. Green: the value taken. Amber: the one it was compared with. Striped: already used.', rows);
      }
    }
    lab.querySelectorAll('[data-act]').forEach(function(b){ b.addEventListener('click', function(){ run(b.dataset.act); }); });
    inp.addEventListener('change', function(){ var a = parse(); if (a){ code.textContent = decl(a); out.textContent = ''; why.textContent = 'New array, length ' + a.length + '. Pick an algorithm.'; view.textContent = ''; } });
    run(lab.dataset.start || 'rev');
  })(labs[z]);
})();

/* ---------- Lesson 15: the ArrayList lab (add / add(i) / get / set / remove / size) and the remove-while-looping lab ---------- */
(function(){
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function fmt(a){ return '[' + a.join(', ') + ']'; }
  function q(s){ return '"' + s + '"'; }
  // hits: green, diffs: amber, gone: index drawn as a ghost
  function row(label, a, hits, diffs, note, wide){
    var r = el('div', 'row');
    r.appendChild(el('span', 'who', label));
    var s = el('div', 'strip arr' + (wide ? ' wide' : ''));
    a.forEach(function(v, i){
      var on = hits.indexOf(i) !== -1, df = diffs.indexOf(i) !== -1;
      var c = el('div', 'cell' + (on ? ' hit' : '') + (df ? ' diff' : ''), String(v));
      c.appendChild(el('span', 'ix' + (on || df ? ' on' : ''), String(i)));
      s.appendChild(c);
    });
    if (!a.length) s.appendChild(el('div', 'cell ghost', ' '));
    r.appendChild(s);
    if (note) r.appendChild(el('span', 'got', note));
    return r;
  }
  function range(from, to){ var r = []; for (var i = from; i < to; i++) r.push(i); return r; }

  /* the ArrayList<String> lab */
  var labs = document.querySelectorAll('.lab[data-mode="alist"]');
  for (var z = 0; z < labs.length; z++) (function(lab){
    function f(id){ return lab.querySelector('[data-f="' + id + '"]'); }
    var view = lab.querySelector('.lab-view'), code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out'), why = lab.querySelector('.lab-why');
    var list = null, src = null;

    function parse(){
      var raw = f('vals').value.trim();
      if (raw === src && list) return true;
      var parts = raw === '' ? [] : raw.split(','), a = [];
      for (var i = 0; i < parts.length; i++){
        var p = parts[i].trim();
        if (p === '') { why.textContent = 'Two commas in a row: every element needs a word.'; return false; }
        a.push(p);
      }
      if (a.length > 9){ why.textContent = 'Keep it to 9 words or fewer for the picture.'; return false; }
      list = a; src = raw; return true;
    }
    function sync(){ src = list.join(', '); f('vals').value = src; }
    function show(lines, text, bad, note, rows){
      code.textContent = lines.join('\n');
      out.textContent = '';
      if (text) out.appendChild(document.createTextNode(text));
      if (bad){ if (text) out.appendChild(document.createTextNode('\n')); out.appendChild(el('span', 'bad', bad)); }
      why.textContent = note;
      view.textContent = '';
      var w = el('div', 'steps ixs');
      rows.forEach(function(r){ w.appendChild(r); });
      view.appendChild(w);
    }
    function oob(i, n){ return 'Exception in thread "main" java.lang.IndexOutOfBoundsException: Index ' + i + ' out of bounds for length ' + n; }
    function oobAdd(i, n){ return 'Exception in thread "main" java.lang.IndexOutOfBoundsException: Index: ' + i + ', Size: ' + n; }

    function run(act){
      if (!parse()) return;
      var raw = f('idx').value.trim();
      var i = /^-?\d+$/.test(raw) ? parseInt(raw, 10) : 0;
      var item = f('item').value.trim() || 'Rize';
      var n = list.length, before = list.slice(), old;
      var badIx = i < 0 || i >= n;
      if (act === 'add'){
        list.push(item); sync();
        show(['cities.add(' + q(item) + ');', 'System.out.println(cities);'], fmt(list), '',
          'Added at the end, at index ' + n + '. Nothing moved. size() went from ' + n + ' to ' + list.length + '.',
          [row('before', before, [], [], 'size ' + n, true), row('after', list.slice(), [n], [], 'size ' + list.length, true)]);
      } else if (act === 'ins'){
        if (i < 0 || i > n){
          show(['cities.add(' + i + ', ' + q(item) + ');'], '', oobAdd(i, n),
            'add(index, item) accepts 0 to size() = ' + n + '. Index ' + n + ' would mean "at the end"; ' + i + ' leaves a hole, so Java refuses.',
            [row('cities', before, [], [], 'size ' + n, true)]);
          return;
        }
        list.splice(i, 0, item); sync();
        show(['cities.add(' + i + ', ' + q(item) + ');', 'System.out.println(cities);'], fmt(list), '',
          i === n ? 'Index ' + i + ' = size(), so this is the same as add(' + q(item) + '): nothing had to move.'
                  : q(item) + ' went into box ' + i + '. Amber: the ' + (n - i) + ' element' + (n - i === 1 ? '' : 's') + ' that moved one box to the right; each index grew by 1.',
          [row('before', before, [], range(i, n), 'size ' + n, true), row('after', list.slice(), [i], range(i + 1, n + 1), 'size ' + list.length, true)]);
      } else if (act === 'get'){
        if (badIx){
          show(['System.out.println(cities.get(' + i + '));'], '', oob(i, n), 'Valid indexes for get: 0 to size() - 1 = ' + (n - 1) + '.', [row('cities', before, [], [], 'size ' + n, true)]);
          return;
        }
        show(['System.out.println(cities.get(' + i + '));'], list[i], '', 'get only reads. The list did not change.', [row('cities', before, [i], [], '', true)]);
      } else if (act === 'set'){
        if (badIx){
          show(['String old = cities.set(' + i + ', ' + q(item) + ');'], '', oob(i, n), 'set replaces a box that exists: 0 to size() - 1 = ' + (n - 1) + '. It never makes a new box.', [row('cities', before, [], [], 'size ' + n, true)]);
          return;
        }
        old = list[i]; list[i] = item; sync();
        show(['String old = cities.set(' + i + ', ' + q(item) + ');', 'System.out.println(old);', 'System.out.println(cities);'], old + '\n' + fmt(list), '',
          'Box ' + i + ' now holds ' + q(item) + '. set handed back the word it replaced, ' + q(old) + '. Nothing moved; size() is still ' + n + '.',
          [row('before', before, [], [i], '', true), row('after', list.slice(), [i], [], 'old = ' + q(old), true)]);
      } else if (act === 'rem'){
        if (badIx){
          show(['String gone = cities.remove(' + i + ');'], '', oob(i, n), 'Valid indexes for remove: 0 to size() - 1 = ' + (n - 1) + '.', [row('cities', before, [], [], 'size ' + n, true)]);
          return;
        }
        old = list.splice(i, 1)[0]; sync();
        show(['String gone = cities.remove(' + i + ');', 'System.out.println(gone);', 'System.out.println(cities);'], old + '\n' + fmt(list), '',
          q(old) + ' came out, and remove handed it back. ' + (i === n - 1 ? 'It was the last one, so nothing moved.' : 'Amber: the ' + (n - 1 - i) + ' element' + (n - 1 - i === 1 ? '' : 's') + ' after it moved one box to the left; each index shrank by 1.'),
          [row('before', before, [], [i], 'size ' + n, true), row('after', list.slice(), [], range(i, n - 1), 'size ' + list.length, true)]);
      } else if (act === 'size'){
        show(['System.out.println(cities.size());'], String(n), '', 'size() with parentheses: it is a method. The last index is size() - 1 = ' + (n - 1) + '.', [row('cities', before, [], [], '', true)]);
      }
    }
    lab.querySelectorAll('[data-act]').forEach(function(b){ b.addEventListener('click', function(){ run(b.dataset.act); }); });
    f('vals').addEventListener('change', function(){ src = null; if (parse()){ show(['System.out.println(cities);'], fmt(list), '', 'New list, size ' + list.length + '.', [row('cities', list.slice(), [], [], '', true)]); } });
    if (parse()) show(['System.out.println(cities);'], fmt(list), '', 'Pick a method. Then try index -1, or an index equal to size().', [row('cities', list.slice(), [], [], 'size ' + list.length, true)]);
  })(labs[z]);

  /* removing the even numbers: four loops */
  var rl = document.querySelectorAll('.lab[data-mode="rmloop"]');
  for (var y = 0; y < rl.length; y++) (function(lab){
    var inp = lab.querySelector('[data-f="vals"]');
    var view = lab.querySelector('.lab-view'), code = lab.querySelector('.lab-code');
    var out = lab.querySelector('.lab-out'), why = lab.querySelector('.lab-why');
    var CODE = {
      fwd: ['for (int i = 0; i < numbers.size(); i++) {', '    if (numbers.get(i) % 2 == 0) {', '        numbers.remove(i);', '    }', '}'],
      fix: ['for (int i = 0; i < numbers.size(); i++) {', '    if (numbers.get(i) % 2 == 0) {', '        numbers.remove(i);', '        i--;', '    }', '}'],
      back: ['for (int i = numbers.size() - 1; i >= 0; i--) {', '    if (numbers.get(i) % 2 == 0) {', '        numbers.remove(i);', '    }', '}'],
      whl: ['int i = 0;', 'while (i < numbers.size()) {', '    if (numbers.get(i) % 2 == 0) {', '        numbers.remove(i);', '    }', '    else {', '        i++;', '    }', '}']
    };
    function parse(){
      var raw = inp.value.trim(), parts = raw === '' ? [] : raw.split(','), a = [];
      for (var i = 0; i < parts.length; i++){
        var p = parts[i].trim();
        if (!/^-?\d+$/.test(p)) { why.textContent = '"' + p + '" is not a whole number. This is an ArrayList<Integer>.'; return null; }
        a.push(parseInt(p, 10));
      }
      if (a.length > 10){ why.textContent = 'Keep it to 10 numbers or fewer for the picture.'; return null; }
      return a;
    }
    function even(v){ return v % 2 === 0; }
    function run(act){
      var a = parse(); if (!a) return;
      var rows = [row('start', a.slice(), [], [], 'size ' + a.length)], i, missed = [], checked = 0, v;
      if (act === 'fwd' || act === 'fix' || act === 'whl'){
        i = 0;
        while (i < a.length){
          v = a[i]; checked++;
          if (even(v)){
            var snap = a.slice();
            a.splice(i, 1);
            var note = v + ' even: remove(' + i + ')';
            if (act === 'fwd' && i < a.length){ note += '; ' + a[i] + ' slides into box ' + i + ' and i moves past it'; if (even(a[i])) missed.push(a[i]); }
            if (act === 'fix') note += '; i-- so box ' + i + ' is checked again';
            if (act === 'whl') note += '; i stays ' + i;
            rows.push(row('i = ' + i, snap, [], [i], note));
            if (act === 'fwd') i++;
          } else {
            rows.push(row('i = ' + i, a.slice(), [i], [], v + ' odd: keep'));
            i++;
          }
        }
      } else {
        for (i = a.length - 1; i >= 0; i--){
          v = a[i]; checked++;
          if (even(v)){ rows.push(row('i = ' + i, a.slice(), [], [i], v + ' even: remove(' + i + '); only boxes already checked move')); a.splice(i, 1); }
          else rows.push(row('i = ' + i, a.slice(), [i], [], v + ' odd: keep'));
        }
      }
      var left = a.filter(even);
      rows.push(row('end', a.slice(), [], [], left.length ? 'still even: ' + left.join(', ') : 'no even numbers left'));
      code.textContent = CODE[act].concat(['System.out.println(numbers);']).join('\n');
      out.textContent = fmt(a);
      why.textContent = act === 'fwd'
        ? (left.length ? 'Wrong answer: ' + left.join(', ') + ' survived. After each remove the next number slides back into box i, and i++ jumps over it.' : 'Right answer this time, but only by luck: no even number came straight after another even number. Try 2, 4, 4, 7.')
        : (act === 'fix' ? 'i-- undoes the i++ that is coming, so the box that just received a new number is checked again. ' : act === 'back' ? 'Going backwards, a remove only moves numbers that were already checked. ' : 'i grows only when nothing was removed. ') + 'The list was checked ' + checked + ' times.';
      view.textContent = '';
      var w = el('div', 'steps ixs'); rows.forEach(function(r){ w.appendChild(r); }); view.appendChild(w);
    }
    lab.querySelectorAll('[data-act]').forEach(function(b){ b.addEventListener('click', function(){ run(b.dataset.act); }); });
    run(lab.dataset.start || 'fwd');
  })(rl[y]);
})();
