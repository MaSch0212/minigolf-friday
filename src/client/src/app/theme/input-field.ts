import { createThemePart, css } from '@awdlab/jig-themes/api';
import { colorsTemplate } from '@awdlab/jig-themes/nova/base';
import { inputFieldStyles } from '@awdlab/jig-themes/nova/input-field';
import { inputFieldControlTemplate } from '@awdlab/jig-themes/templates/input-field';

/** Fields sit on the page background in light mode and are recessed in dark mode. */
export const appInputField = createThemePart({
  controlTemplate: inputFieldControlTemplate,
  base: inputFieldStyles,
  dependencies: [colorsTemplate],
  root: {
    css: ({ v, c }) => css`
      ${c('root')} {
        background: ${v('color.background')};
      }
      /* jig puts the clear button in front of anything that is not a native input. */
      ${c('clear-button')} {
        order: 1;
      }
    `,
  },
  dark: {
    css: ({ v, c }) => css`
      ${c('root')} {
        background: ${v('color.surface.50')};
      }
    `,
  },
});
