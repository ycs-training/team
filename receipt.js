/* Writes the values on the approved blank designs (receipt, certificate, student card) and makes the PDF on the phone. */
(function () {
  'use strict';
  var NAVY = '#0A1F44', GOLD = '#D8C08A';
  var font;

  function loadFont() {
    if (!font) {
      /* Cairo is for Arabic letters only; English and numbers stay Arial. */
      font = new FontFace('CairoAr', "url('Cairo-Variable.ttf')", { weight: '200 1000', unicodeRange: 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F' });
      document.fonts.add(font);
    }
    return font.load();
  }
  function picture(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  function group(v) {
    var p = String(v).split('.');
    return p[0].replace(/\B(?=(\d{3})+$)/g, ',') + (p[1] ? '.' + p[1] : '');
  }

  function draw(r, assets) {
    return Promise.all([picture(assets.blank), picture(assets.stamp), loadFont()]).then(function (got) {
      var c = document.createElement('canvas');
      c.width = 2236; c.height = 3172;
      var x = c.getContext('2d');
      x.drawImage(got[0], 0, 0, 2236, 3172);
      x.scale(2, 2);

      function text(s, px, py, size, weight, color, align, dir, max) {
        x.fillStyle = color; x.textAlign = align; x.direction = dir;
        do { x.font = weight + ' ' + size + 'px CairoAr, Arial, sans-serif'; } while (max && x.measureText(s).width > max && --size > 20);
        x.fillText(s, px, py);
      }
      text(r.number, 742, 335, 34, 700, '#FFFFFF', 'left', 'ltr');
      text(r.date, 86, 335, 34, 700, '#FFFFFF', 'left', 'ltr');
      text(r.name, 559, 481, 52, 700, NAVY, 'center', 'ltr', 940);

      var amount = group(r.amount);
      x.font = '700 108px Arial, sans-serif'; var w1 = x.measureText(amount).width;
      x.font = '700 42px Arial, sans-serif'; var w2 = x.measureText(r.currency).width;
      var start = 559 - (w1 + 18 + w2) / 2;
      text(amount, start, 697, 108, 700, '#FFFFFF', 'left', 'ltr');
      text(r.currency, start + w1 + 18, 697, 42, 700, GOLD, 'left', 'ltr');

      [r.course, r.typeText, r.kindText, r.methodText].forEach(function (s, i) {
        text(s, 86, 807 + i * 70, 32, 700, NAVY, 'left', 'rtl', 600);
      });
      text(group(r.price), 874, 1165, 46, 700, NAVY, 'center', 'ltr');
      text(group(r.totalPaid), 559, 1165, 46, 700, NAVY, 'center', 'ltr');
      text(group(r.remaining), 244, 1173, 52, 700, '#7A5F24', 'center', 'ltr');
      x.fillStyle = NAVY; x.beginPath();
      x.roundRect(110, 1198, 898 * Number(r.totalPaid) / Number(r.price), 14, 7); x.fill();

      var y = 1271;
      var wrap = function (s, size, color, dir, step) {
        x.font = '600 ' + size + 'px CairoAr, Arial, sans-serif';
        var line = '';
        s.split(' ').forEach(function (word) {
          var next = line ? line + ' ' + word : word;
          if (x.measureText(next).width > 946) { text(line, 559, y, size, 600, color, 'center', dir); y += step; line = word; } else line = next;
        });
        text(line, 559, y, size, 600, color, 'center', dir); y += step;
      };
      r.notes.forEach(function (n) {
        wrap(n[0], 24, '#27324D', 'rtl', 34);
        wrap(n[1], 22, '#46526E', 'ltr', 32);
        y += 6;
      });

      x.save();
      x.translate(899, 1377); x.rotate(-10 * Math.PI / 180);
      x.globalCompositeOperation = 'multiply';
      x.drawImage(got[1], -115, -115, 230, 230);
      x.restore();

      if (r.trial) {
        x.save(); x.translate(559, 830); x.rotate(-28 * Math.PI / 180); x.globalAlpha = 0.22;
        text('SAMPLE', 0, 0, 200, 700, '#BE2828', 'center', 'ltr');
        text('إيصال تجريبي', 0, 90, 70, 700, '#BE2828', 'center', 'rtl');
        x.restore();
      }
      return c;
    });
  }

  /* Certificate design A1, A4 landscape. The print copy has no stamp: the real stamp goes on the paper (owner 2026-12-23). */
  function drawCertificate(r, assets, print) {
    return Promise.all([picture(assets.blank), picture(assets.stamp)]).then(function (got) {
      var c = document.createElement('canvas');
      c.width = 3508; c.height = 2480;
      var x = c.getContext('2d');
      x.drawImage(got[0], 0, 0, 3508, 2480);
      x.scale(3508 / 2105, 3508 / 2105);
      x.textAlign = 'center';
      var line = function (parts, y, size) {
        var set = function (p) { x.font = (p[1] ? 'bold ' : '') + size + 'px Arial, sans-serif'; };
        var width = parts.reduce(function (w, p) { set(p); return w + x.measureText(p[0]).width; }, 0), at = 1052 - width / 2;
        x.textAlign = 'left';
        parts.forEach(function (p) { set(p); x.fillStyle = p[2]; x.fillText(p[0], at, y); at += x.measureText(p[0]).width; });
      };
      var fit = function (s, size, max) { do { x.font = 'bold ' + size + 'px Arial, sans-serif'; } while (x.measureText(s).width > max && --size > 40); return size; };
      line([[r.name, 1, '#000000']], 655, fit(r.name, 128, 1700));
      line([[r.course, 1, NAVY]], 902, fit(r.course, 86, 1700));
      line([['(' + r.topics + ')', 0, '#4A5568']], 968, 30);
      line([['including the Graduation Project, ', 0, '#2D3A55'], [r.hours + ' training hours', 1, NAVY]], 1066, 36);
      line([['From ', 0, '#2D3A55'], [r.from, 1, NAVY], [' to ', 0, '#2D3A55'], [r.to, 1, NAVY]], 1124, 36);
      x.font = 'bold 34px Arial, sans-serif'; x.fillStyle = NAVY; x.textAlign = 'right'; x.fillText(r.number, 1982, 202);
      if (!print) x.drawImage(got[1], 1655, 1114, 260, 260);
      if (r.trial) {
        x.save(); x.translate(1052, 850); x.rotate(-24 * Math.PI / 180); x.globalAlpha = 0.22; x.fillStyle = '#BE2828'; x.textAlign = 'center';
        x.font = 'bold 330px Arial, sans-serif'; x.fillText('SAMPLE', 0, 0); x.restore();
      }
      return c;
    });
  }

  /* Student ID card, approved 2026-12-25: 1011 x 638 units, drawn at twice that. Front and back. */
  function drawCard(r, assets) {
    return Promise.all([picture(assets.front), picture(assets.back), r.photo ? picture(r.photo) : null]).then(function (got) {
      return [0, 1].map(function (side) {
        var c = document.createElement('canvas'), x = c.getContext('2d');
        c.width = 2022; c.height = 1276;
        x.drawImage(got[side], 0, 0, 2022, 1276);
        x.scale(2, 2);
        /* One line of Arial in a box of the approved design: it gets smaller until it fits, never below 18. */
        var line = function (s, left, top, size, high, max, bold, color, space, shade) {
          var wide = function () { x.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif'; return x.measureText(s).width + space * s.length; };
          while (wide() > max && size > 18) size--;
          var y = top + (high * size - 1.117 * size) / 2 + 0.905 * size, put = function (dy, ink) { x.fillStyle = ink; var at = left; s.split('').forEach(function (ch) { x.fillText(ch, at, y + dy); at += x.measureText(ch).width + space; }); };
          if (shade) { put(3, '#6e5a2c'); put(-1, '#fff6dc'); }
          if (space) put(0, color); else { x.fillStyle = color; x.fillText(s, left, y); }
        };
        if (side) line(r.number, 58, 568, 30, 1.15, 560, false, '#D8C08A', 0);
        else {
          if (got[2]) {
            var w = 214, h = 266, k = Math.max(w / got[2].width, h / got[2].height);
            x.save(); x.beginPath(); x.roundRect(737, 59, w, h, 11); x.clip();
            x.drawImage(got[2], 737 + (w - got[2].width * k) / 2, 59 + (h - got[2].height * k) / 2, got[2].width * k, got[2].height * k); x.restore();
          }
          line(r.name, 56, 312, 76, 1.2, 660, true, '#FFFFFF', 0);
          line(r.course, 58, 408, 34, 1.15, 640, false, '#F4EBD6', 0);
          line(r.number, 56, 470, 46, 1.25, 660, true, '#D8C08A', 6, true);
          line(r.issued, 252, 553, 28, 1.15, 400, false, '#F4EBD6', 0);
        }
        if (r.trial) {
          x.save(); x.translate(430, 330); x.rotate(-20 * Math.PI / 180); x.globalAlpha = 0.3; x.fillStyle = '#FFFFFF'; x.textAlign = 'center';
          x.font = 'bold 150px Arial, sans-serif'; x.fillText('SAMPLE', 0, 0); x.restore();
        }
        return c;
      });
    });
  }

  /* One page for every canvas. w and h in points. */
  function pdf(list, w, h) {
    list = [].concat(list);
    var page = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /I Do Q';
    var parts = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[' + list.map(function (_, i) { return 3 + i * 3 + ' 0 R'; }).join(' ') + ']/Count ' + list.length + '>>'];
    list.forEach(function (canvas, i) {
      var jpg = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), no = 3 + i * 3;
      parts.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + w + ' ' + h + ']/Resources<</XObject<</I ' + (no + 1) + ' 0 R>>>>/Contents ' + (no + 2) + ' 0 R>>',
        '<</Type/XObject/Subtype/Image/Width ' + canvas.width + '/Height ' + canvas.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>\nstream\n' + jpg + '\nendstream',
        '<</Length ' + page.length + '>>\nstream\n' + page + '\nendstream');
    });
    var out = '%PDF-1.4\n', at = [];
    parts.forEach(function (p, i) { at.push(out.length); out += (i + 1) + ' 0 obj\n' + p + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (parts.length + 1) + '\n0000000000 65535 f \n' + at.map(function (n) { return ('000000000' + n).slice(-10) + ' 00000 n \n'; }).join('')
      + 'trailer\n<</Size ' + (parts.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    var bytes = new Uint8Array(out.length);
    for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
    return bytes;
  }

  /* File -> base64 text, for the server. */
  function encode(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = no;
      r.readAsDataURL(file);
    });
  }

  window.YCSReceipt = {
    encode: encode,
    make: function (r, assets) {
      return draw(r, assets).then(function (c) {
        return { preview: c.toDataURL('image/jpeg', 0.7), file: new File([pdf(c, 419.53, 595.28)], r.number + '.pdf', { type: 'application/pdf' }) };
      });
    },
    /* One PDF with both sides at the real size of a card, and both sides as pictures for WhatsApp. */
    card: function (r, assets) {
      return drawCard(r, assets).then(function (c) {
        return Promise.all(c.map(function (x, i) { return new Promise(function (ok) { x.toBlob(function (b) { ok(new File([b], r.number + (i ? ' back' : ' front') + '.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.92); }); })).then(function (pics) {
          return { preview: c[0].toDataURL('image/jpeg', 0.85), back: c[1].toDataURL('image/jpeg', 0.85), pictures: pics, file: new File([pdf(c, 242.65, 153.07)], r.number + '.pdf', { type: 'application/pdf' }) };
        });
      });
    },
    certificate: function (r, assets, print) {
      return drawCertificate(r, assets, print).then(function (c) {
        return { preview: c.toDataURL('image/jpeg', 0.7), file: new File([pdf(c, 841.89, 595.28)], r.number + (print ? ' PRINT' : '') + '.pdf', { type: 'application/pdf' }) };
      });
    }
  };
})();
