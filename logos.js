/*!
 * Humanity Sets the Pace — logo exploration generator
 * Seven candidate marks (A–G), generated as SVG from one source so the brand
 * lab, the homepage header and the exported files in assets/logos/ always match.
 * No candidate has been selected; the site reads its logo from configuration.
 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;

  var SCHEMES = {
    dark: { colours: ['#67E8F9', '#A5B4FC', '#C084FC', '#FB7185', '#FCD34D', '#5EEAD4'], fg: '#F7F5EE', bg: '#080E1C' },
    // Deepened palette for light backgrounds: every colour ≥ 3:1 against #F7F5EE (WCAG non-text contrast).
    light: { colours: ['#0E7490', '#4F46E5', '#9333EA', '#E11D48', '#B45309', '#0F766E'], fg: '#080E1C', bg: '#F7F5EE' },
    'mono-dark': { mono: '#F7F5EE', fg: '#F7F5EE', bg: '#080E1C' },
    'mono-light': { mono: '#080E1C', fg: '#080E1C', bg: '#F7F5EE' }
  };

  function f(n) { return Math.round(n * 100) / 100; }
  function col(s, i) { return s.mono || s.colours[((i % 6) + 6) % 6]; }
  function hash(i, salt) { var x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); }

  /* Each mark draws into a 100×100 box. `small` = simplified for ≤32px use. */
  var MARKS = {
    A: {
      name: 'The Global Honeycomb',
      symbolism: 'Seven interlocking cells form one rounded whole. Each cell is distinct and none is complete alone. The shape draws on the honeycomb used by citizens’ assemblies, here read as a globe of many communities.',
      draw: function (s, small) {
        var r = small ? 16 : 14.5, gap = small ? 4 : 3, d = Math.sqrt(3) * r + gap, out = '';
        var cells = [[50, 50, -1]];
        for (var k = 0; k < 6; k++) cells.push([50 + Math.cos(k * TAU / 6) * d, 50 + Math.sin(k * TAU / 6) * d, k]);
        cells.forEach(function (c) {
          var pts = [];
          for (var v = 0; v < 6; v++) { var a = TAU * v / 6 + Math.PI / 6; pts.push(f(c[0] + Math.cos(a) * r) + ',' + f(c[1] + Math.sin(a) * r)); }
          out += '<polygon points="' + pts.join(' ') + '" fill="' + (c[2] < 0 ? s.fg : col(s, c[2])) + '"' + (c[2] < 0 && s.mono ? ' fill-opacity=".55"' : '') + '/>';
        });
        return out;
      }
    },
    B: {
      name: 'One Thousand Voices',
      symbolism: 'A sunflower spiral of individual points, each placed by the same simple rule. Together they form a coherent field with no centre of authority. It stands for many separate voices adding up to one public.',
      draw: function (s, small) {
        var n = small ? 21 : 89, out = '', g = Math.PI * (3 - Math.sqrt(5)), c = small ? 9.4 : 4.6;
        for (var i = 0; i < n; i++) {
          var rr = c * Math.sqrt(i + 0.6), a = i * g;
          var size = small ? 4.3 : 1.6 + 1.5 * (i / n) + hash(i, 3) * 0.6;
          out += '<circle cx="' + f(50 + Math.cos(a) * rr) + '" cy="' + f(50 + Math.sin(a) * rr) + '" r="' + f(size) + '" fill="' + col(s, Math.floor(hash(i, 1) * 6)) + '"/>';
        }
        return out;
      }
    },
    C: {
      name: 'The People’s Chamber',
      symbolism: 'The seating plan of a deliberative chamber, filled seat by seat with a mix of colours rather than blocs. It points to a proposed institution where ordinary people, chosen by lot, sit together.',
      draw: function (s, small) {
        var rows = small ? [5, 7, 9] : [7, 10, 13, 16, 19], out = '', r0 = small ? 16 : 14, r1 = 44, cy = 70;
        rows.forEach(function (count, ri) {
          var rad = r0 + (r1 - r0) * ri / (rows.length - 1);
          for (var k = 0; k < count; k++) {
            var a = Math.PI - Math.PI * (k + 0.5) / count;
            out += '<circle cx="' + f(50 + Math.cos(a) * rad) + '" cy="' + f(cy - Math.sin(a) * rad) + '" r="' + (small ? 4.6 : 2.9) + '" fill="' + col(s, Math.floor(hash(ri * 31 + k, 2) * 6)) + '"/>';
          }
        });
        out += '<rect x="20" y="' + (cy + 8) + '" width="60" height="' + (small ? 5 : 3.5) + '" rx="1.75" fill="' + s.fg + '"/>';
        return out;
      }
    },
    D: {
      name: 'The Human Network',
      symbolism: 'Three overlapping orbits, each with its own path, share a common centre. Nodes mark where the paths meet. It stands for separate communities and institutions finding points of connection.',
      draw: function (s, small) {
        var R = small ? 22 : 24, o = small ? 12 : 13, sw = small ? 6 : 4, cs = [], out = '';
        for (var k = 0; k < 3; k++) { var a = -Math.PI / 2 + k * TAU / 3; cs.push([50 + Math.cos(a) * o, 52 + Math.sin(a) * o]); }
        cs.forEach(function (c, k) { out += '<circle cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="' + R + '" fill="none" stroke="' + col(s, [0, 2, 3][k]) + '" stroke-width="' + sw + '"/>'; });
        if (!small) {
          for (var i = 0; i < 3; i++) for (var j = i + 1; j < 3; j++) {
            var A = cs[i], B = cs[j], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy), h = Math.sqrt(R * R - d * d / 4);
            var mx = A[0] + dx / 2, my = A[1] + dy / 2;
            [1, -1].forEach(function (sg) {
              out += '<circle cx="' + f(mx - dy / d * h * sg) + '" cy="' + f(my + dx / d * h * sg) + '" r="4.2" fill="' + s.fg + '"/>';
            });
          }
        }
        out += '<circle cx="50" cy="52" r="' + (small ? 7 : 5.5) + '" fill="' + col(s, 4) + '"/>';
        return out;
      }
    },
    E: {
      name: 'The Human Constellation',
      symbolism: 'A planet made of individual points of light. It is the still form of the site’s 1,000-particle system, so the logo and the animation share one origin. It stands for humanity seen as many people at once.',
      draw: function (s, small) {
        var n = small ? 60 : 260, g = Math.PI * (3 - Math.sqrt(5)), pts = [], out = '', rot = 0.6, tilt = 0.4;
        for (var i = 0; i < n; i++) {
          var y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i;
          var x = Math.cos(th) * r, z = Math.sin(th) * r;
          var x1 = x * Math.cos(rot) + z * Math.sin(rot), z1 = -x * Math.sin(rot) + z * Math.cos(rot);
          var y2 = y * Math.cos(tilt) - z1 * Math.sin(tilt), z2 = y * Math.sin(tilt) + z1 * Math.cos(tilt);
          if (z2 > -0.15) pts.push([x1, y2, z2, i]);
        }
        pts.sort(function (a, b) { return a[2] - b[2]; });
        pts.forEach(function (p) {
          var sz = small ? 2.6 + 2.2 * p[2] : 0.9 + 1.9 * Math.max(0, p[2]) + hash(p[3], 2) * 0.5;
          out += '<circle cx="' + f(50 + p[0] * 42) + '" cy="' + f(50 + p[1] * 42) + '" r="' + f(sz) + '" fill="' + col(s, Math.floor(hash(p[3], 1) * 6)) + '"' + (p[2] < 0.2 ? ' fill-opacity=".6"' : '') + '/>';
        });
        return out;
      }
    },
    F: {
      name: 'The Shared Pulse',
      symbolism: 'Separate lines, each starting at its own rhythm, fall into step without merging into one. It stands for a shared, chosen pace: coordination that leaves room for difference.',
      draw: function (s, small) {
        var L = small ? 3 : 5, out = '', sw = small ? 7 : 4.2, span = small ? 54 : 56;
        for (var l = 0; l < L; l++) {
          var y0 = 50 - span / 2 + span * l / (L - 1), d = '', ph = hash(l, 7) * TAU, fr = 0.6 + hash(l, 8) * 0.9, am = 3 + hash(l, 9) * 6;
          for (var x = 10; x <= 90; x += 2) {
            var t = Math.min(1, Math.max(0, (x - 22) / 46)), sync = t * t * (3 - 2 * t);
            var a = (x / 100) * TAU * (fr + (1.6 - fr) * sync) + ph * (1 - sync), amp = am + ((small ? 6 : 5.5) - am) * sync;
            d += (x === 10 ? 'M' : 'L') + x + ' ' + f(y0 + Math.sin(a) * amp);
          }
          out += '<path d="' + d + '" fill="none" stroke="' + col(s, l * (small ? 2 : 1)) + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
        }
        return out;
      }
    },
    G: {
      name: 'The Human Protocol',
      symbolism: 'An “H” built from simple, interchangeable modules: circles, squares and arcs. It stands for an institution designed openly from clear rules that others can inspect, reuse and improve.',
      draw: function (s, small) {
        var c = 28, gp = small ? 3 : 4, o = 50 - (3 * c + 2 * gp) / 2, out = '';
        function X(i) { return o + i * (c + gp); }
        function cell(i, j, kind, k) {
          var x = X(i), y = X(j), fill = col(s, k);
          if (kind === 'circle') return '<circle cx="' + f(x + c / 2) + '" cy="' + f(y + c / 2) + '" r="' + c / 2 + '" fill="' + fill + '"/>';
          if (kind === 'square') return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + c + '" height="' + c + '" rx="' + (small ? 3 : 4) + '" fill="' + fill + '"/>';
          if (kind === 'bl') return '<path d="M' + f(x) + ' ' + f(y) + 'h' + c + 'v' + c + 'h-' + c / 2 + 'a' + c / 2 + ' ' + c / 2 + ' 0 0 1 -' + c / 2 + ' -' + c / 2 + 'z" fill="' + fill + '"/>';
          if (kind === 'br') return '<path d="M' + f(x) + ' ' + f(y) + 'h' + c + 'v' + c / 2 + 'a' + c / 2 + ' ' + c / 2 + ' 0 0 1 -' + c / 2 + ' ' + c / 2 + 'h-' + c / 2 + 'z" fill="' + fill + '"/>';
          if (kind === 'dot') return '<circle cx="' + f(x + c / 2) + '" cy="' + f(y + c / 2) + '" r="' + c / 3 + '" fill="' + fill + '"/>';
          return '';
        }
        out += cell(0, 0, 'circle', 0) + cell(2, 0, 'circle', 3) + cell(0, 1, 'square', 1) + cell(1, 1, 'dot', 4) + cell(2, 1, 'square', 2) + cell(0, 2, 'bl', 5) + cell(2, 2, 'br', 0);
        return out;
      }
    }
  };

  var DEFAULT_FONT = "'Space Grotesk', 'Inter', system-ui, sans-serif";
  var NAME = 'Humanity Sets the Pace';

  function wrap(vb, body, title, bg) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" role="img"><title>' + title + '</title>' +
      (bg ? '<rect width="100%" height="100%" fill="' + bg + '"/>' : '') + body + '</svg>';
  }

  /**
   * render(id, layout, scheme, opts)
   *   layout: 'mark' | 'horizontal' | 'stacked' | 'favicon'
   *   scheme: 'dark' | 'light' | 'mono-dark' | 'mono-light'
   *   opts:   { background: bool, font: string, small: bool }
   */
  function render(id, layout, scheme, opts) {
    opts = opts || {};
    var m = MARKS[id], s = SCHEMES[scheme] || SCHEMES.dark, bg = opts.background ? s.bg : null, font = opts.font || DEFAULT_FONT;
    var title = NAME + ' — concept ' + id + ': ' + m.name + ' (' + layout + ', ' + scheme + ')';
    if (layout === 'mark') return wrap('0 0 100 100', m.draw(s, !!opts.small), title, bg);
    if (layout === 'tab') {
      // Browser-tab icon: the mark itself, no tile. Light-coloured parts switch to ink on light tab bars.
      var body = m.draw(s, true).replace(new RegExp('fill="' + s.fg + '"', 'g'), 'class="fg"');
      return wrap('0 0 100 100', '<style>.fg{fill:' + SCHEMES.light.fg + '}@media (prefers-color-scheme:dark){.fg{fill:' + s.fg + '}}</style>' + body, title, null);
    }
    if (layout === 'favicon') {
      return wrap('0 0 100 100', (bg === null && opts.tile !== false ? '<rect width="100" height="100" rx="22" fill="' + s.bg + '"/>' : '') +
        '<g transform="translate(6 6) scale(.88)">' + m.draw(s, true) + '</g>', title, bg);
    }
    var t = 'font-family="' + font.replace(/"/g, "'") + '" fill="' + s.fg + '" font-weight="600" letter-spacing="-0.4"';
    if (layout === 'horizontal') {
      return wrap('0 0 330 100', '<g transform="translate(4 10) scale(.8)">' + m.draw(s, false) + '</g>' +
        '<text x="102" y="47" font-size="31" ' + t + '>Humanity</text><text x="102" y="80" font-size="31" ' + t + '>Sets the Pace</text>', title, bg);
    }
    return wrap('0 0 300 210', '<g transform="translate(100 6) scale(1)">' + m.draw(s, false) + '</g>' +
      '<text x="150" y="152" font-size="30" text-anchor="middle" ' + t + '>Humanity</text><text x="150" y="190" font-size="30" text-anchor="middle" ' + t + '>Sets the Pace</text>', title, bg);
  }

  var api = { MARKS: MARKS, SCHEMES: SCHEMES, IDS: Object.keys(MARKS), render: render, NAME: NAME };
  root.HSTPLogos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
