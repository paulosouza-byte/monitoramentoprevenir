// tema-loader.js (Adaptado para Navegador)
(function() {
  const temaSalvo = localStorage.getItem('temaSidepanel') || 'dark';
  document.documentElement.setAttribute('data-theme', temaSalvo);

  window.addEventListener('DOMContentLoaded', function() {
    const btn = document.getElementById('btnTema');
    if (!btn) return;

    btn.addEventListener('click', function() {
      const atual = document.documentElement.getAttribute('data-theme');
      const novo = atual === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', novo);
      localStorage.setItem('temaSidepanel', novo);
    });
  });
})();