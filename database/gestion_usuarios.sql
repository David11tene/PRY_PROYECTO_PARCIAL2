CREATE DATABASE gestion_usuarios;
USE gestion_usuarios;

CREATE TABLE personas (
  id_persona INT AUTO_INCREMENT PRIMARY KEY,
  cedula VARCHAR(20) NOT NULL UNIQUE,
  nombres VARCHAR(100) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  sexo ENUM('M','F','Otro') NOT NULL,
  nacionalidad VARCHAR(50) NOT NULL
);

CREATE TABLE usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  id_persona INT NOT NULL,
  correo VARCHAR(100) NOT NULL UNIQUE,
  rol ENUM('administrador','vendedor','cliente') NOT NULL,
  estado VARCHAR(20) NOT NULL,
  FOREIGN KEY (id_persona) REFERENCES personas(id_persona)
);
