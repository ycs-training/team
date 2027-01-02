/* The student's photo for the ID card: cut to the shape of the photo on the card and made small, on the phone itself. Used by the registration page and the app. */
window.YCSPhoto = function (file) {
  'use strict';
  return new Promise(function (ok, no) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onerror = no;
    img.onload = function () {
      URL.revokeObjectURL(url);
      var w = 535, h = 665, k = Math.max(w / img.width, h / img.height), c = document.createElement('canvas'), q = 0.86, out = '';
      c.width = w; c.height = h;
      var x = c.getContext('2d');
      x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
      /* A tall picture is cut more from below than from above, so the face stays in. */
      x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) * 0.3, img.width * k, img.height * k);
      do { out = c.toDataURL('image/jpeg', q); q -= 0.12; } while (out.length > 175000 && q > 0.2);
      ok(out);
    };
    img.src = url;
  });
};
