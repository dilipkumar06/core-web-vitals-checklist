// Loaded in the head so the saved theme applies before first paint.
try { const t = localStorage.getItem('cwv-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch { /* storage blocked */ }
