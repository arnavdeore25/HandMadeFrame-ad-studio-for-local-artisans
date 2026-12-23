import { ACCEPT } from "@/lib/media";

interface Props {
  label: string;
  className: string;
  onFile: (file: File) => void;
}

/** A button that opens the phone's gallery, camera or file list. */
export function AddFile({ label, className, onFile }: Props) {
  return (
    <label className={`file-button ${className}`}>
      {label}
      <input
        type="file"
        accept={ACCEPT}
        className="hidden-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = ""; // so the same file can be picked again
        }}
      />
    </label>
  );
}
