<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/assets/branding/wcos-logo-white.svg">
    <img src="src/assets/branding/wcos-logo-black.svg" alt="Windows Core OS - The Reborn" width="440">
  </picture>
</p>

# Windows Core OS - The Reborn: Refresh

**[Abrir la simulación](https://rayden-berzerk409.github.io/Windows-Core-OS-The-Reborn-Refresh/)**

Simulador web interactivo de un concepto creado por **Rayden_Berzerk409**: qué habría sido de Windows Core OS y Windows 10X si hubieran llegado al público. Nació en 2023 como una presentación de PowerPoint de 92 diapositivas y se reconstruyó para la web en 2026.

> [!IMPORTANT]
> **Este concepto NO es un sistema real.** No es un producto de Microsoft, ni está afiliado, patrocinado o respaldado por la empresa ni por ninguno de sus subsidiarios. No instala nada ni modifica tu equipo: todo ocurre dentro del navegador.

*English: an interactive, fan-made web simulation of a Windows Core OS concept. It is not a real operating system and it is not affiliated with Microsoft. The interface is available in Spanish, English and Brazilian Portuguese.*

## Qué incluye

- **La experiencia completa:** encendido, firmware, instalación de Windows, primer arranque, OOBE, pantalla de bloqueo y escritorio.
- **Cinco experiencias de Windows** que se pueden cambiar en caliente:

  | Shell | Inspirado en |
  |---|---|
  | Windows 10X (nombre en clave Santorini) | Windows 10X, con herencia de Windows 11 |
  | Aruba | Windows 10 Team, para salas de reuniones |
  | Scarlett | El panel de Xbox Series X\|S, con siete juegos propios |
  | Oasis | Windows Holographic, en 360° y compatible con gafas VR |
  | Kiosk | Windows 10 IoT Core, con su portal del dispositivo |

- **Core Recovery**, un entorno de rescate basado en WinPE.
- **Dos ritmos:** Auténtica, con tiempos cercanos a los reales, y Exprés, con los mismos pasos en menos tiempo.
- **Tres idiomas:** español, inglés y portugués de Brasil.

## Teclas de arranque

En la pantalla no se anuncian, salvo en las marcas cuyos equipos reales lo hacen. Funcionan mientras se ve el logo del fabricante:

| Marca | Menú de arranque | Configuración UEFI | Otras |
|---|---|---|---|
| dynabook, Dell, Acer y genérica | F12 | F2 | |
| HP | F9 | F10 | Esc: menú de inicio · F11: recuperación |
| Lenovo | F12 | F1 | Entrar: interrumpe el inicio |
| ASUS | Esc | F2 o Supr | |
| MSI | F11 | Supr | |
| Surface | Bajar volumen o F12 | Subir volumen o F2 | |

### Cómo entrar en Core Recovery

- Presiona **F8** durante el arranque.
- Mantén **Mayús** al elegir **Reiniciar**.
- Entra desde **Configuración > Recuperación**.
- Interrumpe el arranque tres veces, manteniendo presionada la tecla **P** unos cuatro segundos cada vez.
- Durante la instalación, elige **Reparar el equipo**.

### Durante el OOBE

**Mayús + F10** abre el símbolo del sistema. Con `OOBE\BypassNRO` se puede continuar sin conexión y crear una cuenta local.

## Tus datos

Todo se guarda solo en tu navegador; el proyecto no tiene servidor ni recopila nada. **No escribas contraseñas reales:** la contraseña y el PIN de la simulación se guardan disimulados, pero no cifrados.

Al recargar la página, el equipo virtual se reinicia. Para borrarlo todo y empezar de cero, usa **Configuración > Finalizar la experiencia**; en Windows 10X está dentro de **Sistema**.

## Desarrollo

Requiere Node.js y npm.

```sh
npm install
npm run dev      # servidor de desarrollo
npm run build    # comprueba los tipos y compila en dist/
npm run preview  # abre la versión compilada
```

Hecho con React, TypeScript, Vite, Zustand, Tailwind CSS, i18next, Motion, Lottie y Fluent UI System Icons, con la ayuda de Claude Code y ChatGPT. Los créditos completos están al final de la simulación.

## Derechos

Microsoft, Windows, Xbox, HoloLens, Surface y los demás nombres, logotipos, iconos, sonidos y animaciones de sus productos son propiedad de Microsoft Corporation. Las marcas de los fabricantes de equipos, los fondos de pantalla y el resto del material de terceros pertenecen a sus respectivos dueños. Las animaciones del OOBE son las de la configuración de Windows 11. Se usan únicamente para ilustrar un concepto sin ánimo de lucro.
