// Reveals a contextual help line once its tool has a result.
for (const box of document.querySelectorAll('[data-after]')) {
  const target = document.querySelector(box.dataset.after);
  if (!target) continue;
  const sync = () => { box.hidden = !target.querySelector(':scope > :not(.muted)'); };
  new MutationObserver(sync).observe(target, { childList: true });
  sync();
}

// Optional conversion tracking hook. Nothing is collected or sent by this project.
// A site owner who adds analytics (with a privacy notice) can listen for this event.
document.addEventListener('click', (e) => {
  const link = e.target.closest?.('[data-cta], [data-format]');
  if (link) document.dispatchEvent(new CustomEvent('toolkit:cta', { detail: link.dataset.cta ?? `report-${link.dataset.format}` }));
});
