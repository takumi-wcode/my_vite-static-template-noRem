// 固定ヘッダーの高さを返す
const getHeaderHeight = () => {
  const header = document.querySelector("[data-fixed-header]");
  if (!header) return 0;
  const { position } = window.getComputedStyle(header);
  if (position !== "fixed" && position !== "sticky") return 0;
  const blockSize = window.getComputedStyle(header).blockSize;
  const height = parseInt(blockSize, 10);
  if (!Number.isNaN(height) && height > 0) return height;
  return header.getBoundingClientRect().height || 0;
};

// 純粋な vanilla スムーススクロール
const smoothScroll = (targetY, duration = 600) => {
  const startY = window.pageYOffset;
  const diff = targetY - startY;
  let start = null;

  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  const loop = timestamp => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = easeOutCubic(progress);
    window.scrollTo(0, startY + diff * eased);

    if (progress < 1) requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
};

// ハッシュ先へヘッダー高さを考慮してスムーススクロール（ドロワー閉じ後などに使用）
export const scrollToHash = (hash, duration = 600) => {
  if (!hash || hash === "#") return;
  if (hash === "#top") {
    smoothScroll(0, duration);
    return;
  }
  const target = document.querySelector(hash);
  if (!target) return;
  const headerHeight = getHeaderHeight();
  const targetY = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
  smoothScroll(targetY, duration);
};

// クリックされた時の処理
const handleSmoothScroll = event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  // ドロワー内リンクは _drawer.js で閉じた後にスクロールするためスキップ
  if (link.closest(".js-drawer")) return;

  const hash = link.hash;
  if (!hash) return;

  // ★ href="#" または href="#top" の場合は TOP にスクロール
  if (hash === "#" || hash === "#top") {
    event.preventDefault();
    smoothScroll(0, 600);
    return;
  }

  // ★ ターゲット要素取得（抜けていた部分）
  const target = document.querySelector(hash);
  if (!target) return;

  event.preventDefault();

  const headerHeight = getHeaderHeight();
  const targetY = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;

  smoothScroll(targetY);
};

// イベント設定
document.addEventListener("click", handleSmoothScroll, { capture: true });
