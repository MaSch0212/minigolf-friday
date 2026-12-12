import { createThemePart } from '@awdlab/jig-themes/api';
import { sizesTemplate } from '@awdlab/jig-themes/nova/base';

/** Relative to the app's 14px root font size. */
export const appSizes = createThemePart({
  scope: 'size',
  variables: [sizesTemplate],
  root: {
    values: {
      rounded: {
        sm: '4px',
        md: '6px',
        lg: '6px',
        xl: '8px',
        full: '9999px',
      },
      padding: {
        sm: '0.25rem',
        md: '0.5rem',
        lg: '1rem',
        xl: '1.25rem',
      },
      height: {
        control: '3rem',
      },
    },
  },
});
