# Deutsch Flow

App sencilla inspirada en LingoPie para practicar alemán con videos de YouTube u otras
plataformas embebibles. Incluye subtítulos bilingües, tarjetas de vocabulario, quizzes y
un bloc de notas exportable.

## Cómo usar

1. Instala dependencias del sistema (no se requiere npm install, usamos solo Node nativo).
2. Arranca el servidor estático:

```bash
npm start
```

3. Abre `http://localhost:3000` y pega el enlace de tu video. El reproductor se ajustará
   automáticamente al nuevo link y mantendrá los módulos de práctica activos.

## Funcionalidades
- Conversión automática de enlaces de YouTube (watch/share/embed) al formato embebido.
- Subtítulos bilingües con pronunciación por síntesis de voz.
- Vocabulario editable con opción de copiar y escuchar pronunciación.
- Quiz rápido generado a partir del vocabulario visible.
- Notas locales con exportación a TXT.
