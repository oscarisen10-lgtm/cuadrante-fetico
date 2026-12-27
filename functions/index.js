/**
 * Punto de entrada del backend (Cloud Functions). Este fichero SOLO reexporta.
 *
 * ⚠️ Los NOMBRES exportados aquí son los nombres desplegados en Firebase. Cambiar
 * uno equivale a BORRAR esa función y crear otra nueva (con su URL/trigger). No
 * renombrar sin querer hacer exactamente eso.
 *
 * Mapa:
 *   lib/firebase.js     región global, Admin SDK y el flag de App Check
 *   lib/auth.js         admin por custom-claim
 *   lib/validStores.js  catálogo de tiendas
 *   admin.js            lista de usuarios del modo admin
 *   cuentas.js          cambio de tienda, activación y borrado de cuentas
 *
 * Los delegados, las noticias y sus avisos push se ELIMINARON el 27-dic-2026
 * (decisión de Óscar). Ver historial git.
 *
 * ⚠️ `firebase deploy --only functions` NO borra sin preguntar una función que ya no
 * se exporta: se retira con `firebase functions:delete <nombre> --region europe-west1`.
 */
const administracion = require("./admin");
const cuentas = require("./cuentas");

exports.adminListUsers = administracion.adminListUsers;

exports.deleteMyAccount = cuentas.deleteMyAccount;
exports.adminDeleteUser = cuentas.adminDeleteUser;
exports.cleanupOnAuthDelete = cuentas.cleanupOnAuthDelete;
exports.cambiarMiTienda = cuentas.cambiarMiTienda;
exports.activarCuenta = cuentas.activarCuenta;
