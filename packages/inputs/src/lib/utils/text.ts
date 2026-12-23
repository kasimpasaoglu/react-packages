/**
 * Folds letters for searching: ignores case and accents, so `info` finds `INFO`, `cafe` finds `Café` and `yatirimci` finds
 * `Yatırımcı`. All four Turkish forms of the letter i (`İ I ı i`) become `i`, which `toLowerCase` alone does not do.
 */
export const foldSearchText = (text: string) =>
   text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i')
      .toLowerCase();
