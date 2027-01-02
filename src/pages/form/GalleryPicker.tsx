import { useRef } from 'react';
import { MAX_GALLERY_IMAGES as MAX_GALLERY_PHOTOS, validateExperienceImage } from './formValidation';

/**
 * A memory photo: one picked now (`file`, with an object URL for its thumbnail, revoked when it is
 * removed) or one already saved on the experience being edited (`storedPath`, with a view link).
 */
export type GalleryPhoto =
  | { id: string; file: File; storedPath?: undefined; previewUrl: string }
  | { id: string; storedPath: string; file?: undefined; previewUrl: string };

/** Frees a picked photo's thumbnail; a saved photo's view link has nothing to free. */
export function releaseGalleryPhoto(photo: GalleryPhoto) {
  if (photo.file) URL.revokeObjectURL(photo.previewUrl);
}

interface GalleryPickerProps {
  photos: GalleryPhoto[];
  error?: string;
  onChange: (photos: GalleryPhoto[]) => void;
  onError: (message: string | undefined) => void;
}

let nextPhotoId = 0;

/** Pick up to 6 "Our moments" photos, with thumbnails and remove buttons. */
export default function GalleryPicker({ photos, error, onChange, onError }: GalleryPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const remaining = MAX_GALLERY_PHOTOS - photos.length;

  const addFiles = (files: File[]) => {
    const accepted: GalleryPhoto[] = [];
    let problem: string | undefined;
    for (const file of files) {
      const fileError = validateExperienceImage(file);
      if (fileError) {
        problem = `${file.name}: ${fileError}`;
        continue;
      }
      if (accepted.length >= remaining) {
        problem = `You can add up to ${MAX_GALLERY_PHOTOS} photos, so some weren't added.`;
        break;
      }
      nextPhotoId += 1;
      accepted.push({ id: `photo-${nextPhotoId}`, file, previewUrl: URL.createObjectURL(file) });
    }
    onError(problem);
    if (accepted.length) onChange([...photos, ...accepted]);
  };

  const removePhoto = (id: string) => {
    const photo = photos.find((item) => item.id === id);
    if (photo) releaseGalleryPhoto(photo);
    onChange(photos.filter((item) => item.id !== id));
    onError(undefined);
  };

  return (
    <fieldset className="experience-image-upload gallery-picker">
      <legend className="color-palette-label">Our moments (optional)</legend>
      <p id="gallery-help" className="experience-image-help">
        Add up to {MAX_GALLERY_PHOTOS} more photos for a memories collage. JPEG, PNG, or WebP, up to 5 MB each.
      </p>
      {remaining > 0 && (
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          aria-label={`Add up to ${remaining} memory photo${remaining === 1 ? '' : 's'}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'gallery-error' : 'gallery-help'}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
      )}
      {error && <p id="gallery-error" className="form-field-error" role="alert">{error}</p>}
      {photos.length > 0 && (
        <ul className="gallery-picker-grid" aria-label="Selected memory photos">
          {photos.map((photo, index) => (
            <li key={photo.id} className="gallery-picker-item">
              <img src={photo.previewUrl} alt={`Memory ${index + 1}`} />
              <button
                type="button"
                className="gallery-picker-remove"
                onClick={() => removePhoto(photo.id)}
                aria-label={`Remove memory ${index + 1}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="gallery-picker-count">{photos.length} of {MAX_GALLERY_PHOTOS} added</p>
    </fieldset>
  );
}
