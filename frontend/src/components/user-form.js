import { LitElement, html, css } from 'lit';
import { API_BASE } from '../api.js';

class UserForm extends LitElement {
  createRenderRoot() { return this; }
  static properties = {
    user: { type: Object },
    estadoValue: { type: String },
    fechaError: { type: String },
    computedAge: { type: Number }
  };

  static styles = css``;

  constructor() {
    super();
    this.estadoValue = 'activo';
    this.fechaError = '';
    this.computedAge = null;
    this.cedulaError = '';
    this.correoError = '';
    this.correoLocal = '';
    this.correoDomain = '@gmail.com';
    this.correoDomainCustom = '';
  }

  updated(changed) {
    if (changed.has('user')) {
      this.estadoValue = this.user?.estado || 'activo';
      // validar fecha inicial cuando se carga el usuario a editar
      this.validateFecha(this.user?.fecha_nacimiento || '');
      // validar cédula inicial
      const ced = this.user?.cedula || '';
      if (ced) {
        this.cedulaError = this.validarCedula(ced) ? '' : 'Cédula inválida';
      } else {
        this.cedulaError = '';
      }
      // prefilling correo en dos partes: local + domain
      const correo = this.user?.correo || '';
      if (correo) {
        const parts = correo.split('@');
        this.correoLocal = parts[0] || '';
        const domain = parts[1] || '';
        const known = ['gmail.com','outlook.com','yahoo.com','hotmail.com'];
        if (known.includes(domain)) {
          this.correoDomain = '@' + domain;
          this.correoDomainCustom = '';
        } else if (domain) {
          this.correoDomain = 'other';
          this.correoDomainCustom = domain;
        } else {
          this.correoDomain = '@gmail.com';
          this.correoDomainCustom = '';
        }
      } else {
        this.correoLocal = '';
        this.correoDomain = '@gmail.com';
        this.correoDomainCustom = '';
      }
    }
  }

  async submit(e) {
    e.preventDefault();
    const f = e.target;
    if (this.fechaError || this.cedulaError) return;
    // limpiar errores previos
    this.cedulaError = '';
    this.correoError = '';

    // validar correo local antes de enviar
    const localPart = f.correoLocal?.value || this.correoLocal;
    const domainSelect = f.correoDomain?.value || this.correoDomain;
    const domainCustom = f.correoDomainCustom?.value || this.correoDomainCustom;
    if (!localPart || !/^[a-zA-Z0-9._-]+$/.test(localPart)) {
      this.correoError = 'Parte local del correo inválida';
      return;
    }
    // si eligió otro dominio, validar que el dominio personalizado sea correcto
    if (domainSelect === 'other') {
      if (!domainCustom || !/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domainCustom)) {
        this.correoError = 'Dominio personalizado inválido';
        return;
      }
    }

    const data = {
      cedula: f.cedula.value,
      nombres: f.nombres.value,
      fecha_nacimiento: f.fecha.value,
      sexo: f.sexo?.value || '',
      nacionalidad: f.nacionalidad?.value || '',
      correo: localPart + '@' + (domainSelect === 'other' ? domainCustom : (domainSelect.replace(/^@/, '') ) ),
      rol: f.rol.value,
      estado: f.estado.value
    };

    const url = this.user
      ? `${API_BASE}/users/${this.user.id_usuario}`
      : `${API_BASE}/users`;

    try {
      const res = await fetch(url, {
        method: this.user ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Error del servidor' }));
        const msg = err.message || 'No se pudo guardar';
        // asignar error inline según mensaje
        if (/cedula|cédula/i.test(msg)) {
          this.cedulaError = msg;
        } else if (/correo|email|e-mail/i.test(msg)) {
          this.correoError = msg;
        } else {
          // fallback: mostrar en consola
          console.warn('Guardar error:', msg);
        }
        return;
      }

      this.dispatchEvent(new CustomEvent('saved', { bubbles: true, composed: true }));
      this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }));
    } catch (error) {
      console.error('Error de conexión:', error);
      this.correoError = 'Error de conexión';
    }
  }

  // filtrar input de cédula para permitir solo dígitos
  onCedulaInput(e) {
    const el = e.target;
    const filtered = (el.value || '').replace(/\D+/g, '');
    if (el.value !== filtered) el.value = filtered;
    // validación en tiempo real: mostrar mensajes según longitud/validez
    if (!filtered) {
      this.cedulaError = '';
      return;
    }
    if (filtered.length < 10) {
      this.cedulaError = 'Cédula debe tener 10 dígitos';
      return;
    }
    if (filtered.length === 10) {
      this.cedulaError = this.validarCedula(filtered) ? '' : 'Cédula inválida';
    }
  }

  validarCedula(cedula) {
    if (!cedula || cedula.length !== 10 || !/^\d{10}$/.test(cedula)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      const digit = parseInt(cedula.charAt(i), 10);
      if (i % 2 === 0) {
        const multiplied = digit * 2;
        sum += (multiplied > 9) ? multiplied - 9 : multiplied;
      } else {
        sum += digit;
      }
    }
    const lastDigit = parseInt(cedula.charAt(9), 10);
    const modulo = sum % 10;
    return (modulo === 0 && lastDigit === 0) || (10 - modulo === lastDigit);
  }

  // Bloquear caracteres no alfabéticos en nombres
  onNameKeyDown(e) {
    // permitir teclas de control y navegación
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const allowed = ['Backspace','Tab','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Home','End',' '];
    if (allowed.includes(e.key)) return;
    // permitir letras (incluye acentos y ñ)
    if (/^[a-zA-ZÀ-ÿ\u00f1\u00d1]$/.test(e.key)) return;
    e.preventDefault();
  }

  onNameInput(e) {
    const el = e.target;
    // solo letras, espacios y caracteres latinos con acentos
    const cleaned = (el.value || '').replace(/[^a-zA-ZÀ-ÿ\u00f1\u00d1\s]/g, '');
    if (el.value !== cleaned) el.value = cleaned;
  }

  // Bloquear caracteres no alfabéticos en nacionalidad
  onNacionalidadKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const allowed = ['Backspace','Tab','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Home','End',' '];
    if (allowed.includes(e.key)) return;
    if (/^[a-zA-ZÀ-ÿ\u00f1\u00d1]$/.test(e.key)) return;
    e.preventDefault();
  }

  onNacionalidadInput(e) {
    const el = e.target;
    const cleaned = (el.value || '').replace(/[^a-zA-ZÀ-ÿ\u00f1\u00d1\s]/g, '');
    if (el.value !== cleaned) el.value = cleaned;
  }

  validateFecha(value) {
    this.fechaError = '';
    if (!value) {
      this.computedAge = null;
      return;
    }
    const hoy = new Date();
    const nacimiento = new Date(value);
    if (isNaN(nacimiento.getTime())) {
      this.fechaError = 'Fecha inválida';
      this.computedAge = null;
      return;
    }
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
    if (edad < 18) this.fechaError = 'El usuario debe ser mayor o igual a 18 años';
    this.computedAge = edad;
  }

  render() {
    return html`
      <div class="modal d-block" tabindex="-1" style="background: rgba(0,0,0,.5);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">${this.user ? 'Editar' : 'Nuevo'} Usuario</h5>
              <button type="button" class="btn-close" aria-label="Close" @click=${() => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }))}></button>
            </div>
            <div class="modal-body">
              <form @submit=${this.submit}>
                <div class="mb-3">
                  <label class="form-label">Cédula</label>
                  <input name="cedula" class="form-control" .value=${this.user?.cedula || ''} @input=${this.onCedulaInput}>
                  ${this.cedulaError ? html`<div class="form-text text-danger">${this.cedulaError}</div>` : ''}
                </div>
                <div class="mb-3">
                  <label class="form-label">Nombres</label>
                  <input name="nombres" class="form-control" .value=${this.user?.nombres || ''} @keydown=${this.onNameKeyDown} @input=${this.onNameInput}>
                </div>
                <div class="mb-3">
                  <label class="form-label">Fecha de nacimiento</label>
                  <input type="date" name="fecha" class="form-control" .value=${this.user?.fecha_nacimiento || ''} @input=${e => this.validateFecha(e.target.value)}>
                  ${this.fechaError ? html`<div class="form-text text-danger">${this.fechaError}</div>` : ''}
                  ${this.computedAge != null ? html`<div class="form-text">Edad: <span class="badge bg-secondary">${this.computedAge} años</span></div>` : ''}
                </div>
                <div class="mb-3">
                  <label class="form-label">Sexo</label>
                  <select name="sexo" class="form-select">
                    <option value="M" ?selected=${this.user?.sexo === 'M'}>Masculino</option>
                    <option value="F" ?selected=${this.user?.sexo === 'F'}>Femenino</option>
                    <option value="O" ?selected=${this.user?.sexo === 'O'}>Otro</option>
                  </select>
                </div>
                <div class="mb-3">
                  <label class="form-label">Nacionalidad</label>
                  <input name="nacionalidad" class="form-control" .value=${this.user?.nacionalidad || ''} @keydown=${this.onNacionalidadKeyDown} @input=${this.onNacionalidadInput}>
                </div>
                <div class="mb-3">
                  <label class="form-label">Correo</label>
                  <div class="input-group">
                    <input name="correoLocal" class="form-control" s .value=${this.correoLocal || ''} @input=${this.onCorreoLocalInput}>
                    <select name="correoDomain" class="form-select" @change=${this.onCorreoDomainChange} .value=${this.correoDomain}>
                      <option value="@gmail.com">@gmail.com</option>
                      <option value="@outlook.com">@outlook.com</option>
                      <option value="@yahoo.com">@yahoo.com</option>
                      <option value="@hotmail.com">@hotmail.com</option>
                    </select>
                  </div>
                  ${this.correoError ? html`<div class="form-text text-danger">${this.correoError}</div>` : ''}
                  ${this.correoDomain === 'other' ? html`
                    <div class="form-text mt-2">
                      <input name="correoDomainCustom" class="form-control" placeholder="ejemplo.com" .value=${this.correoDomainCustom || ''} @input=${e => this.correoDomainCustom = e.target.value} />
                    </div>
                  ` : ''}
                </div>
                <div class="mb-3">
                  <label class="form-label">Rol</label>
                  <select name="rol" class="form-select">
                    <option value="cliente" ?selected=${this.user?.rol === 'cliente'}>Cliente</option>
                    <option value="vendedor" ?selected=${this.user?.rol === 'vendedor'}>Vendedor</option>
                    <option value="administrador" ?selected=${this.user?.rol === 'administrador'}>Administrador</option>
                  </select>
                </div>
                <div class="mb-3 d-flex align-items-center">
                  <label class="form-label mb-0">Estado</label>
                  <span class="${'status-dot ' + (this.estadoValue === 'activo' ? 'bg-success' : 'bg-danger')}" style="margin-left:8px;margin-right:10px;"></span>
                  <select name="estado" class="form-select" style="max-width:180px;" @change=${e => this.estadoValue = e.target.value} .value=${this.estadoValue}>
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
                <div class="modal-footer">
                  <button class="btn btn-primary" ?disabled=${this.fechaError !== ''}>Guardar</button>
                  <button type="button" class="btn btn-secondary" @click=${() => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }))}>Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('user-form', UserForm);
