/**
 * Reglas para el optimizador R8 de la compilación release de Android (D-38).
 * La librería de anuncios de Google trae WorkManager, que crea su base de datos (Room) buscando por nombre
 * la clase generada `WorkDatabase_Impl`. Sin estas reglas, R8 la renombra o la saca y la app se cierra al
 * abrir ("Failed to create an instance of androidx.work.impl.WorkDatabase").
 */
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const MARCA = '# Brotivo: reglas de R8 (plugins/reglas-proguard.js)';
const REGLAS = `
${MARCA}
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.impl.** { *; }
`;

module.exports = function conReglasProguard(config) {
  return withDangerousMod(config, [
    'android',
    async (c) => {
      const archivo = path.join(c.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const actual = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8') : '';
      if (!actual.includes(MARCA)) fs.writeFileSync(archivo, actual + REGLAS);
      return c;
    },
  ]);
};
