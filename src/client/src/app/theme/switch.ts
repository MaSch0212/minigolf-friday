import { createThemePart, css } from '@awdlab/jig-themes/api';
import { colorsTemplate } from '@awdlab/jig-themes/nova/base';
import { switchStyles } from '@awdlab/jig-themes/nova/switch';
import { switchControlTemplate } from '@awdlab/jig-themes/templates/switch';

/** The track of a switch that is off has to stand out against cards in both schemes. */
export const appSwitch = createThemePart({
  controlTemplate: switchControlTemplate,
  base: switchStyles,
  dependencies: [colorsTemplate],
  root: {
    css: ({ v, c }) => css`
      ${c('track')}:not(${c('track-checked')}) {
        background-color: ${v('color.surface.300')};
      }
      ${c('root')}:has(${c('input')}[disabled]) ${c('track')}:not(${c('track-checked')}) {
        background-color: ${v('color.surface.200')};
      }
    `,
  },
});
