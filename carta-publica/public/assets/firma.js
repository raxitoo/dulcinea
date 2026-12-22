/* Crédito visible dentro de la caja y la carta. */
if (!customElements.get('firma-dn')) {
  customElements.define('firma-dn', class extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      const moneda = this.hasAttribute('moneda') ? ' · COP' : '';
      this.innerHTML = '<span>Developed by <b>Dulcinea DND</b> &amp; <span class="ceege">Ceege</span></span>' +
        '<small>© 2026' + moneda + '</small>';
    }
  });
}
