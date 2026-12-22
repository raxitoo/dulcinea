/* Identidad común de la caja, la carta y los accesos instalables. */
if (!customElements.get('firma-dn')) {
  customElements.define('firma-dn', class extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      const moneda = this.hasAttribute('moneda') ? ' · COP' : '';
      this.innerHTML = '<span>Developed by <b>dulcinea.dnd S.A.S</b> &amp; <span class="ceege">Ceege</span></span>' +
        '<small>© 2026 · v10.16.2026' + moneda + '</small>';
    }
  });
}
