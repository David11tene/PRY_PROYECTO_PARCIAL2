import { LitElement, html, css } from 'lit';

class UserDetail extends LitElement {
  createRenderRoot() { return this; }
  static properties = {
    user: { type: Object }
  };

  static styles = css``;

  render() {
    if (!this.user) return html``;

    return html`
      <div class="modal d-block" tabindex="-1" style="background: rgba(0,0,0,.5);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Detalle del Usuario</h5>
              <button type="button" class="btn-close" aria-label="Close" @click=${() => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }))}></button>
            </div>
            <div class="modal-body">
              <p><strong>Nombre:</strong> ${this.user.nombres}</p>
              <p><strong>Cédula:</strong> ${this.user.cedula}</p>
              <p><strong>Edad:</strong> ${this.user.edad}</p>
              <p><strong>Sexo:</strong> ${this.user.sexo === 'M' ? '♂️ Masculino' : this.user.sexo === 'F' ? '♀️ Femenino' : '⚧️ Otro'}</p>
              <p><strong>Rol:</strong> ${this.user.rol === 'administrador' ? '🛡️ Administrador' : this.user.rol === 'vendedor' ? '💼 Vendedor' : '👤 Cliente'}</p>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click=${() => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }))}>Cerrar</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('user-detail', UserDetail);
