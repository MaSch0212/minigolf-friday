import { ThemePart, createTheme } from '@awdlab/jig-themes/api';
import { nova } from '@awdlab/jig-themes/nova';

import { appColors } from './colors';
import { appInputField } from './input-field';
import { appBackdrop, appDialog, appToast } from './overlays';
import { appSizes } from './sizes';
import { appSwitch } from './switch';

const overrides = [
  appColors,
  appInputField,
  appSizes,
  appBackdrop,
  appDialog,
  appToast,
  appSwitch,
] as ThemePart[];

/** jig's Nova preset with this app's colors, sizes and fields. */
export const appTheme = createTheme(
  nova.name,
  (nova.parts as ThemePart[]).map(part => overrides.find(x => x.scope === part.scope) ?? part),
  nova.meta
);
