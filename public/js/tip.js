// Tooltips for elements with a `data-tip` text (or, if the element has a `tipNodes` function,
// the nodes it returns, with `data-tip` as their plain-text version): shown on mouse hover, keyboard focus and tap
// (touch screens have no hover), hidden when the pointer leaves, focus moves on, Escape is
// pressed or anything else is tapped. One shared element, placed inside the viewport.
export function setupTips(root, tip) {
  const target = (e) => e.target.closest?.('[data-tip]');
  const hide = () => { tip.hidden = true; };
  const show = (el) => {
    tip.replaceChildren(...(el.tipNodes?.() ?? [el.dataset.tip]));
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const below = r.bottom + 6 + height <= innerHeight || r.top - 6 - height < 0;
    tip.style.left = `${Math.max(8, Math.min(r.left, innerWidth - width - 8))}px`;
    tip.style.top = `${below ? r.bottom + 6 : r.top - 6 - height}px`;
  };
  root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && target(e)) show(target(e)); });
  root.addEventListener('pointerout', (e) => { if (e.pointerType === 'mouse' && target(e)) hide(); });
  root.addEventListener('focusin', (e) => { if (target(e)) show(target(e)); });
  root.addEventListener('focusout', hide);
  root.addEventListener('click', (e) => { if (target(e)) show(target(e)); });
  document.addEventListener('click', (e) => { if (!target(e)) hide(); });
  addEventListener('scroll', hide, { capture: true, passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
}
