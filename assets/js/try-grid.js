// "Try it right here" demo on the Grid 2 home page.
// Mirrors Grid's title-bar gestures (Grid/GestureController.swift), on a landscape screen:
// - The first swipe picks the left/right half, full screen (up) or the bottom half (down).
// - Further swipes in the same gesture set the other axis, which reaches the corners.
// - With Shift, a left/right swipe starts at the first/last third, and further swipes
//   (in any direction) step through the thirds and two-thirds, as Grid does.
(function () {
  var win = document.getElementById('try-win');
  var bar = document.getElementById('try-bar');
  var label = document.getElementById('try-label');
  var screen = win && win.parentElement;
  if (!win || !bar || !label || !screen) return;

  var T = 100 / 3;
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
    third: { l: 0, t: 0, w: T, h: 100, name: 'Left third' },
    firstTwo: { l: 0, t: 0, w: 2 * T, h: 100, name: 'Left two thirds' },
    center: { l: T, t: 0, w: T, h: 100, name: 'Center third' },
    lastTwo: { l: T, t: 0, w: 2 * T, h: 100, name: 'Right two thirds' },
    lastThird: { l: 2 * T, t: 0, w: T, h: 100, name: 'Right third' }
  };
  // Pages in other languages can rename the positions: window.tryGridNames = { left: '…', snapped: '…' }.
  var NAMES = window.tryGridNames || {};
  Object.keys(RECTS).forEach(function (k) { if (NAMES[k]) RECTS[k].name = NAMES[k]; });

  // Grid's Shift order, moving toward the left (or up). Toward the right (or down) is the reverse.
  var THIRDS_TOWARD_LEFT = ['lastThird', 'lastTwo', 'center', 'firstTwo', 'third'];

  var current = { l: 25, t: 15, w: 50, h: 65 };

  function same(a, b) {
    return Math.abs(a.l - b.l) < 0.5 && Math.abs(a.t - b.t) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
  }

  function keyOf(rect) {
    var found = null;
    Object.keys(RECTS).forEach(function (k) { if (!found && same(RECTS[k], rect)) found = k; });
    return found;
  }

  function show(rect) {
    current = rect;
    win.style.left = rect.l + '%';
    win.style.top = rect.t + '%';
    win.style.width = rect.w + '%';
    win.style.height = rect.h + '%';
    var key = keyOf(rect);
    label.textContent = key ? RECTS[key].name : (NAMES.snapped || 'Snapped');
  }

  document.querySelectorAll('.chip[data-rect]').forEach(function (button) {
    button.addEventListener('click', function () { show(RECTS[button.dataset.rect]); });
  });

  function stepThirds(towardLeft) {
    var order = towardLeft ? THIRDS_TOWARD_LEFT : THIRDS_TOWARD_LEFT.slice().reverse();
    var i = order.indexOf(keyOf(current));
    if (i >= 0 && i < order.length - 1) show(RECTS[order[i + 1]]);
  }

  // Trackpad and Magic Mouse swipes arrive as wheel events.
  var acc = { x: 0, y: 0 };
  var active = false;
  var lastDir = null;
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
    // A gesture ends after a short pause. The browser has no "fingers lifted" signal, and the
    // momentum scrolling that follows a flick keeps arriving here as more of the same gesture.
    idle = setTimeout(function () { active = false; lastDir = null; acc = { x: 0, y: 0 }; }, 450);

    var now = Date.now();
    var ax = Math.abs(acc.x), ay = Math.abs(acc.y);
    // The first move needs a short swipe; a change of direction mid-gesture needs a clearer one.
    if (Math.max(ax, ay) < (active ? 60 : 24) || now - lastFire < 300) return;
    // Ignore diagonal drift: one axis has to clearly win.
    if (Math.max(ax, ay) < 1.6 * Math.min(ax, ay)) { acc = { x: 0, y: 0 }; return; }

    // With macOS natural scrolling (the default), moving fingers left scrolls content right: deltaX > 0.
    var dir = ax > ay ? (acc.x > 0 ? 'left' : 'right') : (acc.y > 0 ? 'up' : 'down');
    acc = { x: 0, y: 0 };
    // Carrying on in the same direction (a long swipe, or its momentum) changes nothing.
    if (active && dir === lastDir) return;
    lastDir = dir;
    lastFire = now;
    var shift = event.shiftKey;

    if (!active) {
      active = true;
      if (shift && (dir === 'left' || dir === 'right')) {
        show(dir === 'left' ? RECTS.third : RECTS.lastThird);
      } else {
        show({ left: RECTS.left, right: RECTS.right, up: RECTS.max, down: RECTS.bottom }[dir]);
      }
    } else if (shift) {
      stepThirds(dir === 'left' || dir === 'up');
    } else if (dir === 'left' || dir === 'right') {
      show({ l: dir === 'left' ? 0 : 50, t: current.t, w: 50, h: current.h });
    } else {
      show({ l: current.l, t: dir === 'up' ? 0 : 50, w: current.w, h: 50 });
    }
  }, { passive: false });
})();
