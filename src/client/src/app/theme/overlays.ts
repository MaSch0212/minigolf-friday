import { createThemePart, css } from '@awdlab/jig-themes/api';
import { backdropTemplate, colorsTemplate, sizesTemplate } from '@awdlab/jig-themes/nova/base';
import { dialogStyles } from '@awdlab/jig-themes/nova/dialog';
import { toastStyles } from '@awdlab/jig-themes/nova/toast';
import { dialogControlTemplate } from '@awdlab/jig-themes/templates/dialog';
import { toastControlTemplate } from '@awdlab/jig-themes/templates/toast';

/** A clearly darkened page behind modal dialogs, without blur. */
export const appBackdrop = createThemePart({
  scope: 'backdrop',
  variables: [backdropTemplate],
  root: { values: { blur: { sm: 'none', md: 'none', lg: 'none' }, scrim: 'rgb(0 0 0 / 40%)' } },
  dark: { values: { scrim: 'rgb(0 0 0 / 55%)' } },
});

export const appDialog = createThemePart({
  controlTemplate: dialogControlTemplate,
  base: dialogStyles,
  dependencies: [colorsTemplate],
  root: {
    css: ({ c }) => css`
      ${c('close-button')}${c('close-button')}:not(:hover, :active) {
        background: transparent;
      }
    `,
  },
});

/** Toasts carry their severity as a tinted surface, so success and failure differ at a glance. */
export const appToast = createThemePart({
  controlTemplate: toastControlTemplate,
  base: toastStyles,
  dependencies: [colorsTemplate, sizesTemplate],
  root: {
    css: ({ v, c }) => css`
      /* The host is a popover; without a CSS reset the browser draws a frame around it. */
      ${c('host')} {
        border: 0;
        padding: 0;
        /* The host is above the page, so the page's padding for notches does not reach it. */
        top: calc(${v('size.padding.lg')} + env(safe-area-inset-top));
        inset-inline-end: calc(${v('size.padding.lg')} + env(safe-area-inset-right));
        margin-inline-start: calc(${v('size.padding.lg')} + env(safe-area-inset-left));
      }

      ${c('root')} {
        background: color-mix(in srgb, var(--theme-color-500) 12%, ${v('color.background')});
        border-color: var(--theme-color-500);
        border-inline-start-width: 6px;
      }

      /* The close button: a plain cross, apart from the text. */
      ${c('root')} button {
        margin-inline-start: ${v('size.padding.lg')};
      }
      ${c('root')} button:not(:hover, :active) {
        background: transparent;
        box-shadow: none;
      }
    `,
  },
});
