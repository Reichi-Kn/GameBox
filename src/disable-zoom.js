// GameBox 共通: タップやスクロールを維持し、ページ拡大ジェスチャーだけを抑える。
(() => {
  const style = document.createElement('style');
  style.textContent = 'html, body { touch-action: pan-x pan-y; }';
  document.head.append(style);

  // iOS Safari のネイティブなピンチジェスチャー対策。
  const preventZoom = event => {
    if (event.cancelable) event.preventDefault();
  };
  for (const type of ['gesturestart', 'gesturechange']) {
    document.addEventListener(type, preventZoom, { passive: false, capture: true });
  }
})();
