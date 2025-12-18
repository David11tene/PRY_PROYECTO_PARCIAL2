import { LitElement, html } from 'lit';
import './user-list.js';
import './user-form.js';
import './user-details.js';
import { API_BASE } from '../api.js';

class UserApp extends LitElement {
  createRenderRoot() { return this; }
  static properties = {
    users: { type: Array },
    selectedUser: { type: Object },
    showForm: { type: Boolean },
    showDetail: { type: Boolean }
  };

  constructor() {
    super();
    this.users = [];
    this.selectedUser = null;
    this.showForm = false;
    this.showDetail = false;
    this.loadUsers();
  }

  async loadUsers() {
    try {
      const res = await fetch(`${API_BASE}/users`);
      if (!res.ok) throw new Error('No se pudo obtener usuarios');
      this.users = await res.json();
      this.showForm = false;
      this.showDetail = false;
    } catch (err) {
      alert('Error al cargar usuarios: ' + err.message);
      this.users = [];
    }
  }

  async fetchUserById(id) {
    try {
      const res = await fetch(`${API_BASE}/users/${id}`);
      if (!res.ok) throw new Error('Usuario no encontrado');
      return await res.json();
    } catch (err) {
      alert('Error al buscar usuario: ' + err.message);
      return null;
    }
  }

  render() {
    return html`
      <div class="container py-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="mb-0">Gestión de Usuarios</h2>
          <button class="btn btn-primary" @click=${() => {
            this.selectedUser = null;
            this.showForm = true;
          }}>
            Nuevo Usuario
          </button>
        </div>

        <div class="mb-3 d-flex">
          <input id="searchId" class="form-control me-2" placeholder="Buscar por ID">
          <button class="btn btn-outline-secondary" @click=${async () => {
            const id = this.querySelector('#searchId').value;
            this.selectedUser = await this.fetchUserById(id);
            this.showDetail = true;
          }}>
            Buscar
          </button>
        </div>

        <user-list
          .users=${this.users}
          @edit=${async e => {
            this.selectedUser = await this.fetchUserById(e.detail.id);
            this.showForm = true;
          }}
          @detail=${async e => {
            this.selectedUser = await this.fetchUserById(e.detail.id);
            this.showDetail = true;
          }}
          @refresh=${() => this.loadUsers()}
        ></user-list>

        ${this.showForm ? html`
          <user-form
            .user=${this.selectedUser}
            @saved=${() => this.loadUsers()}
            @close=${() => this.showForm = false}
          ></user-form>
        ` : ''}

        ${this.showDetail ? html`
          <user-detail
            .user=${this.selectedUser}
            @close=${() => this.showDetail = false}
          ></user-detail>
        ` : ''}
      </div>
    `;
  }
}

customElements.define('user-app', UserApp);
