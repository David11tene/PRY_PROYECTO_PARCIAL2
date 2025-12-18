import { LitElement, html } from 'lit';
import { API_BASE } from '../api.js';

class UserList extends LitElement {
  createRenderRoot() { return this; }
  static properties = {
    users: { type: Array }
  };

  sexoIcon(sexo) {
    if (!sexo) return '';
    if (sexo === 'M') return html`<span title="Masculino">♂️</span>`;
    if (sexo === 'F') return html`<span title="Femenino">♀️</span>`;
    return html`<span title="Otro">⚧️</span>`;
  }

  rolIcon(rol) {
    if (!rol) return '';
    if (rol === 'administrador') return html`<span title="Administrador">🛡️</span>`;
    if (rol === 'vendedor') return html`<span title="Vendedor">💼</span>`;
    return html`<span title="Cliente">👤</span>`;
  }

  async deleteUser(id) {
    await fetch(`${API_BASE}/users/${id}`, {
      method: 'DELETE'
    });

    this.dispatchEvent(new CustomEvent('refresh', {
      bubbles: true,
      composed: true
    }));
  }

  render() {
    return html`
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Cédula</th>
              <th>Nombre</th>
              <th>Fecha Nac.</th>
              <th>Edad</th>
              <th>Sexo</th>
              <th>Nacionalidad</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${this.users.map(u => html`
              <tr>
                <td>${u.id_usuario}</td>
                <td>${u.cedula || ''}</td>
                <td>${u.nombres}</td>
                <td>${u.fecha_nacimiento ? new Date(u.fecha_nacimiento).toLocaleDateString() : ''}</td>
                <td>${u.edad != null ? u.edad + ' años' : ''}</td>
                <td>${this.sexoIcon(u.sexo)} ${u.sexo || ''}</td>
                <td>${u.nacionalidad || ''}</td>
                <td>${u.correo || ''}</td>
                <td>${this.rolIcon(u.rol)} ${u.rol}</td>
                <td>
                  <span class="${u.estado === 'activo' ? 'status-dot bg-success me-2' : 'status-dot bg-danger me-2'}"></span>
                  ${u.estado}
                </td>
                <td>
                  <button class="btn btn-sm btn-outline-primary me-1" @click=${() =>
                    this.dispatchEvent(new CustomEvent('detail', {
                      detail: { id: u.id_usuario },
                      bubbles: true,
                      composed: true
                    }))}>
                    Ver
                  </button>
                  <button class="btn btn-sm btn-outline-secondary me-1" @click=${() =>
                    this.dispatchEvent(new CustomEvent('edit', {
                      detail: { id: u.id_usuario },
                      bubbles: true,
                      composed: true
                    }))}>
                    Editar
                  </button>
                  <button class="btn btn-sm btn-outline-danger" @click=${() => this.deleteUser(u.id_usuario)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            `)}
          </tbody>
        </table>
      </div>
    `;
  }
}

customElements.define('user-list', UserList);
