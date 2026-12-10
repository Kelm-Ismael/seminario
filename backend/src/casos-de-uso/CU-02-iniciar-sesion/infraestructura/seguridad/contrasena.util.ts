import bcrypt from "bcryptjs";

// Compara la contraseña ingresada contra el hash guardado en la base
export const verificarPassword = async (password: string, passwordHash: string): Promise<boolean> => {
  return bcrypt.compare(password, passwordHash);
};

// Hash de relleno para cuando el email no existe: se compara igual, así la
// respuesta tarda lo mismo y no se puede adivinar qué emails están registrados.
const HASH_FICTICIO = bcrypt.hashSync("contrasena-ficticia-para-tiempo-constante", 10);

export const compararContraHashFicticio = async (password: string): Promise<void> => {
  await bcrypt.compare(password, HASH_FICTICIO);
};
