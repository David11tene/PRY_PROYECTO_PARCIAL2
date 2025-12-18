import express from 'express';
import cors from 'cors';
import { pool } from './db.js';
import { calcularEdad } from './utils.js';

const app = express();
app.use(cors());
app.use(express.json());

// Valida cédula Ecuador
function validarCedula(cedula) {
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

function formatDateForInput(d) {
  if (!d) return null;
  // d may be a Date object or a string; create Date and format YYYY-MM-DD
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}

// GET /users
app.get('/users', async (req, res) => {
  const [rows] = await pool.query(`
    SELECT u.id_usuario, p.cedula, p.nombres, p.fecha_nacimiento,
           p.sexo, p.nacionalidad, u.correo, u.rol, u.estado
    FROM personas p
    JOIN usuarios u ON p.id_persona = u.id_persona
  `);
  res.json(rows.map(u => ({
    ...u,
    fecha_nacimiento: formatDateForInput(u.fecha_nacimiento),
    edad: u.fecha_nacimiento ? calcularEdad(u.fecha_nacimiento) : null
  })));
});

// GET /users/:id
app.get('/users/:id', async (req, res) => {
  const [rows] = await pool.query(`
    SELECT 
      u.id_usuario,
      p.cedula,
      p.nombres,
      p.fecha_nacimiento,
      p.sexo,
      p.nacionalidad,
      u.correo,
      u.rol,
      u.estado
    FROM personas p
    JOIN usuarios u ON p.id_persona = u.id_persona
    WHERE u.id_usuario = ?
  `, [req.params.id]);

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Usuario no encontrado' });
  }
  const raw = rows[0];
  const user = {
    ...raw,
    fecha_nacimiento: formatDateForInput(raw.fecha_nacimiento),
    edad: raw.fecha_nacimiento ? calcularEdad(raw.fecha_nacimiento) : null
  };
  res.json(user);
});


// POST /users
app.post('/users', async (req, res) => {
  const {
    cedula, nombres, fecha_nacimiento,
    sexo, nacionalidad, correo, rol, estado
  } = req.body;
  try {
    if (!fecha_nacimiento) {
      return res.status(400).json({ message: 'fecha_nacimiento es requerido' });
    }

    if (!validarCedula(cedula)) {
      return res.status(400).json({ message: 'cedula inválida' });
    }

    const fecha = fecha_nacimiento;
    const [persona] = await pool.query(
      `INSERT INTO personas (cedula, nombres, fecha_nacimiento, sexo, nacionalidad)
       VALUES (?, ?, ?, ?, ?)`,
      [cedula, nombres, fecha, sexo, nacionalidad]
    );

    await pool.query(
      `INSERT INTO usuarios (id_persona, correo, rol, estado)
       VALUES (?, ?, ?, ?)`,
      [persona.insertId, correo, rol, estado]
    );

    res.status(201).json({ message: 'Usuario creado' });
  } catch (err) {
    console.error('Error POST /users:', err?.message || err);
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Cédula ya existe' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// PUT /users/:id
app.put('/users/:id', async (req, res) => {
  const {
    cedula, nombres, fecha_nacimiento,
    sexo, nacionalidad, correo, rol, estado
  } = req.body;

  const [[user]] = await pool.query(
    'SELECT id_persona FROM usuarios WHERE id_usuario = ?',
    [req.params.id]
  );

  if (!user) return res.status(404).json({ message: 'No encontrado' });
  try {
    if (!fecha_nacimiento) {
      return res.status(400).json({ message: 'fecha_nacimiento es requerido' });
    }

    if (!validarCedula(cedula)) {
      return res.status(400).json({ message: 'cedula inválida' });
    }
    await pool.query(
      `UPDATE personas SET cedula=?, nombres=?, fecha_nacimiento=?, sexo=?, nacionalidad=?
       WHERE id_persona=?`,
      [cedula, nombres, fecha_nacimiento, sexo, nacionalidad, user.id_persona]
    );

    await pool.query(
      `UPDATE usuarios SET correo=?, rol=?, estado=? WHERE id_usuario=?`,
      [correo, rol, estado, req.params.id]
    );

    res.json({ message: 'Usuario actualizado' });
  } catch (err) {
    console.error('Error PUT /users/:id:', err?.message || err);
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Cédula ya existe' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// DELETE /users/:id
app.delete('/users/:id', async (req, res) => {
  const [[user]] = await pool.query(
    'SELECT id_persona FROM usuarios WHERE id_usuario = ?',
    [req.params.id]
  );

  if (!user) return res.status(404).json({ message: 'No encontrado' });

  await pool.query('DELETE FROM usuarios WHERE id_usuario=?', [req.params.id]);
  await pool.query('DELETE FROM personas WHERE id_persona=?', [user.id_persona]);

  res.json({ message: 'Usuario eliminado' });
});

app.listen(3000, () => console.log('API en http://localhost:3000'));
