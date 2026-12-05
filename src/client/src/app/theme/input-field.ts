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
    css: ({ v, c, d }) => css`
      ${c('root')} {
        background: ${v('color.background')};
      }
      /*
       * A label on the border sits on a strip that hides the line. jig paints it in one color,
       * which shows as a box wherever the field and the dialog or card around it differ.
       */
      ${c('label-kind-on')}, ${c('label-kind-floatOn')} {
        --app-field-fill: ${v('color.background')};
        /* In front of fields that are positioned themselves, as the ones with a select are. */
        ${c('label')} {
          z-index: 1;
        }
        ${c('label')}::before {
          /* On the border, which jig's centered strip misses by a pixel and a half. */
          top: calc(55% + 0.5px);
          background: linear-gradient(${v('color.background')} 50%, var(--app-field-fill) 50%);
        }
      }
      ${c('label-kind-on')}:has(${c('disabled')}, input:disabled, ${d('mask', 'disabled')}),
      ${c('label-kind-floatOn')}:has(${c('disabled')}, input:disabled, ${d('mask', 'disabled')}) {
        --app-field-fill: ${v('color.disabled.background')};
      }
      /* jig puts the clear button in front of anything that is not a native input. */
      ${c('clear-button')} {
        order: 1;
      }
      /*
       * A select draws its chevron itself, so the button is placed over the room made before it.
       * Its list has fields of its own inside, hence the child selectors.
       */
      ${c('root')}:has(> jig-select) {
        position: relative;
        > ${c('clear-button')} {
          position: absolute;
          inset-block: 0;
          height: fit-content;
          margin-block: auto;
          inset-inline-end: calc(var(--fieldPadX) + 1em + 0.75rem);
        }
        &:has(> ${c('clear-button')}) > jig-select > div > jig-icon {
          margin-inline-start: 2.5rem;
        }
      }
      /* jig hides the button next to an empty input, which the opened list's filter is too. */
      ${c('root')}${c('root')}:has(> jig-select) > ${c('clear-button')}${c('clear-button')} {
        display: inline-flex;
      }
      /*
       * A label on the border sits on a strip that hides the line. jig paints it in one color,
       * which shows as a box wherever the field and the dialog or card around it differ.
       */
      ${c('label-kind-on')}, ${c('label-kind-floatOn')} {
        --app-field-fill: ${v('color.background')};
        /* In front of fields that are positioned themselves, as the ones with a select are. */
        ${c('label')} {
          z-index: 1;
        }
        ${c('label')}::before {
          /* On the border, which jig's centered strip misses by a pixel and a half. */
          top: calc(55% + 0.5px);
          background: linear-gradient(${v('color.background')} 50%, var(--app-field-fill) 50%);
        }
      }
      ${c('label-kind-on')}:has(${c('disabled')}, input:disabled, ${d('mask', 'disabled')}),
      ${c('label-kind-floatOn')}:has(${c('disabled')}, input:disabled, ${d('mask', 'disabled')}) {
        --app-field-fill: ${v('color.disabled.background')};
      }
      /* jig puts the clear button in front of anything that is not a native input. */
      ${c('clear-button')} {
        order: 1;
      }
      /* A select draws its chevron itself, so the button is placed over the room made before it. */
      ${c('root')}:has(jig-select) {
        position: relative;
        ${c('clear-button')} {
          position: absolute;
          inset-block: 0;
          height: fit-content;
          margin-block: auto;
          inset-inline-end: calc(var(--fieldPadX) + 1em + 0.75rem);
        }
        &:has(${c('clear-button')}) jig-select jig-icon {
          margin-inline-start: 2.5rem;
        }
      }
    `,
  },
  dark: {
    css: ({ v, c }) => css`
      ${c('root')} {
        background: ${v('color.surface.50')};
      }
      ${c('label-kind-on')}, ${c('label-kind-floatOn')} {
        --app-field-fill: ${v('color.surface.50')};
      }
    `,
  },
});
