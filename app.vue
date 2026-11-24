<template>
  <NuxtPage />
</template>

<style>
/*
 * Word's UI font is Segoe UI, which only ships with Windows. Use the real one
 * when installed, otherwise Microsoft's metric-compatible Selawik (OFL, see
 * public/fonts/Selawik-OFL.txt) so the chrome matches Word on every OS.
 */
@font-face {
  font-family: 'Segoe UI';
  font-weight: 300;
  font-display: swap;
  src: local('Segoe UI Light'), local('SegoeUI-Light'), url('/fonts/selawkl.woff2') format('woff2');
}

@font-face {
  font-family: 'Segoe UI';
  font-weight: 350;
  font-display: swap;
  src: local('Segoe UI Semilight'), local('SegoeUI-Semilight'), url('/fonts/selawksl.woff2') format('woff2');
}

@font-face {
  font-family: 'Segoe UI';
  font-weight: 400;
  font-display: swap;
  src: local('Segoe UI'), local('SegoeUI'), url('/fonts/selawk.woff2') format('woff2');
}

@font-face {
  font-family: 'Segoe UI';
  font-weight: 600;
  font-display: swap;
  src: local('Segoe UI Semibold'), local('SegoeUI-Semibold'), url('/fonts/selawksb.woff2') format('woff2');
}

@font-face {
  font-family: 'Segoe UI';
  font-weight: 700;
  font-display: swap;
  src: local('Segoe UI Bold'), local('SegoeUI-Bold'), url('/fonts/selawkb.woff2') format('woff2');
}

html,
body,
#__nuxt {
  width: 100%;
  max-width: 100%;
  height: 100%;
  margin: 0;
}

#__nuxt > div {
  width: 100%;
  height: 100%;
}

* {
  box-sizing: border-box;
}

button,
input,
textarea {
  font-family: inherit;
}

body {
  overflow: hidden;
  direction: ltr;
  text-align: left;
}

@media print {
  body {
    overflow: visible;
  }
}
</style>
