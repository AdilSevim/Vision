import { tr, type Strings } from './tr';

// Single active locale for now. To add a language, create e.g. en.ts with the
// same `Strings` shape and select it here from device settings.
export const t: Strings = tr;
