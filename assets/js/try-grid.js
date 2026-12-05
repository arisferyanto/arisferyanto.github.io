// "Try it right here" demo on the Grid 2 home page.
// Mirrors Grid's title-bar gestures (Grid/GestureController.swift):
// the first swipe picks left/right half, full screen (up) or bottom half (down);
// further swipes in the gesture set the other axis, which reaches the corners.
(function () {
  var win = document.getElementById('try-win');
  var bar = document.getElementById('try-bar');
  var label = document.getElementById('try-label');
  var screen = win && win.parentElement;
  if (!win || !bar || !label || !screen) return;

  var RECTS = {
    left: { l: 0, t: 0, w: 50, h: 100, name: 'Left half' },
    right: { l: 50, t: 0, w: 50, h: 100, name: 'Right half' },
    max: { l: 0, t: 0, w: 100, h: 100, name: 'Full screen' },
    bottom: { l: 0, t: 50, w: 100, h: 50, name: 'Bottom half' },
    top: { l: 0, t: 0, w: 100, h: 50, name: 'Top half' },
    tl: { l: 0, t: 0, w: 50, h: 50, name: 'Top-left corner' },
    tr: { l: 50, t: 0, w: 50, h: 50, name: 'Top-right corner' },
    bl: { l: 0, t: 50, w: 50, h: 50, name: 'Bottom-left corner' },
    br: { l: 50, t: 50, w: 50, h: 50, name: 'Bottom-right corner' },
    third: { l: 0, t: 0, w: 100 / 3, h: 100, name: 'Left third' }
  };
  var current = { l: 25, t: 15, w: 50, h: 65 };

  function show(rect) {
    current = rect;
    win.style.left = rect.l + '%';
    win.style.top = rect.t + '%';
    win.style.width = rect.w + '%';
    win.style.height = rect.h + '%';
    var match = null;
    Object.keys(RECTS).forEach(function (k) {
      var r = RECTS[k];
      if (r.l === rect.l && r.t === rect.t && r.w === rect.w && r.h === rect.h) match = r;
    });
    label.textContent = match ? match.name : 'Snapped';
  }

  document.querySelectorAll('.chip[data-rect]').forEach(function (button) {
    button.addEventListener('click', function () { show(RECTS[button.dataset.rect]); });
  });

  // Trackpad and Magic Mouse swipes arrive as wheel events.
  var acc = { x: 0, y: 0 };
  var active = false;
  var lastFire = 0;
  var idle = null;

  // A gesture starts on the title bar. The window moves at once here (Grid shows a preview
  // and moves it when your fingers lift), so the rest of the gesture is read anywhere on the screen.
  screen.addEventListener('wheel', function (event) {
    if (!active && !bar.contains(event.target)) return;
    event.preventDefault();
    acc.x += event.deltaX;
    acc.y += event.deltaY;
    clearTimeout(idle);
    idle = setTimeout(function () { active = false; acc = { x: 0, y: 0 }; }, 450);

    var now = Date.now();
    if (Math.max(Math.abs(acc.x), Math.abs(acc.y)) < 24 || now - lastFire < 300) return;

    // With macOS natural scrolling (the default), moving fingers left scrolls content right: deltaX > 0.
    var horizontal = Math.abs(acc.x) > Math.abs(acc.y);
    var dir = horizontal ? (acc.x > 0 ? 'left' : 'right') : (acc.y > 0 ? 'up' : 'down');
    acc = { x: 0, y: 0 };
    lastFire = now;

    if (!active) {
      active = true;
      show({ left: RECTS.left, right: RECTS.right, up: RECTS.max, down: RECTS.bottom }[dir]);
    } else if (dir === 'left' || dir === 'right') {
      show({ l: dir === 'left' ? 0 : 50, t: current.t, w: 50, h: current.h });
    } else {
      show({ l: current.l, t: dir === 'up' ? 0 : 50, w: current.w, h: 50 });
    }
  }, { passive: false });
})();
