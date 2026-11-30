/** The hidden zip picker behind "Import new version": a click on it asks for a zip, handed to `onFile`. */
import type { ReactElement, RefObject } from 'react';

export function SkillZipInput({
  inputRef,
  onFile,
}: {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly onFile: (file: File) => void;
}): ReactElement {
  return (
    <input
      ref={inputRef}
      type='file'
      accept='.zip,application/zip'
      hidden
      data-testid='skill-import'
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) onFile(file);
      }}
    />
  );
}
