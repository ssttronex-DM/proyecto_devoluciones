export const CAUSAS_DEVOLUCION = [
  "Pedido Incompleto",
  "Daño aparente del producto",
  "Empaque dañado",
  "Producto entregado diferente al solicitado",
  "Desistimiento de la compra",
  "Asesoría inadecuada"
];

// Mapeo para Agrupación Lógica en el Dashboard
// Agrupa los 6 valores nuevos y los valores históricos en categorías de gestión
export const GRUPOS_CAUSAS = {
  "Calidad": [
    "Daño aparente del producto", 
    "Empaque dañado"
  ],
  "Comercial": [
    "Desistimiento de la compra", 
    "Asesoría inadecuada"
  ],
  "Logística": [
    "Pedido Incompleto",
    "Producto entregado diferente al solicitado"
  ]
};

/**
 * Retorna el nombre del grupo (label amigable) para un valor dado de causa_devolucion.
 * Implementa el patrón de Agrupación Lógica solicitado.
 */
export const getNombreGrupo = (valor) => {
  if (!valor) return "N/A";
  for (const [grupo, valores] of Object.entries(GRUPOS_CAUSAS)) {
    if (valores.includes(valor)) return grupo;
  }
  return valor;
};
