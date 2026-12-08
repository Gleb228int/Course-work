import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useSettings } from '../context/SettingsContext.jsx';
import { uploadPoster } from '../services/mediaService.js';
import { getErrorCode } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';
import { getImageFileError } from '../utils/imageFile.js';
import { ALLOWED_IMAGE_TYPES } from '../constants/media.js';
import PosterImage from './PosterImage.jsx';
import Spinner from './Spinner.jsx';
import { ImageIcon, XIcon } from './Icons.jsx';

function PosterFilePicker({ onUploaded, isUploading, setIsUploading }) {
  const { t } = useSettings();
  const fileInputRef = useRef(null);

  async function handleFileChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;

    const fileError = getImageFileError(file);
    if (fileError) return toast.error(translateError(t, fileError));

    setIsUploading(true);
    try {
      onUploaded(await uploadPoster(file));
    } catch (uploadError) {
      toast.error(translateError(t, getErrorCode(uploadError)));
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <>
      <input ref={fileInputRef} type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} onChange={handleFileChange} className="hidden" data-testid="poster-file" />
      <button
        type="button"
        onClick={() => fileInputRef.current.click()}
        disabled={isUploading}
        className="flex w-fit items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-3 py-2 text-sm hover:border-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:hover:border-zinc-300"
      >
        {isUploading ? <Spinner className="h-4 w-4" /> : <ImageIcon />}
        {isUploading ? t('media.posterUploading') : t('media.posterChoose')}
      </button>
      <p className="text-xs text-zinc-500">{t('media.posterHint')}</p>
    </>
  );
}

function PosterLinkInput({ value, onChange, error }) {
  const { t } = useSettings();
  return (
    <input
      type="url"
      aria-label={t('media.posterLink')}
      value={value.startsWith('/uploads/') ? '' : value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={t('media.posterUrlPlaceholder')}
      className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none dark:bg-zinc-900 ${error ? 'border-red-500' : 'border-zinc-300 focus:border-zinc-900 dark:border-zinc-700'}`}
    />
  );
}

function PosterInput({ value, onChange, title, category, error, isUploading, setIsUploading }) {
  const { t } = useSettings();
  const [mode, setMode] = useState(value.startsWith('http') ? 'link' : 'file');
  const tabClass = (tab) =>
    `rounded-md px-3 py-1 text-xs font-medium ${mode === tab ? 'bg-white shadow-sm dark:bg-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'}`;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('media.poster')}</span>
      <div className="flex gap-4">
        <PosterImage url={value} title={title || '?'} category={category} size="sm" className="h-32 w-24 shrink-0 rounded-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="inline-flex w-fit rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
            <button type="button" className={tabClass('file')} onClick={() => setMode('file')}>{t('media.posterUpload')}</button>
            <button type="button" className={tabClass('link')} onClick={() => setMode('link')}>{t('media.posterLink')}</button>
          </div>

          {mode === 'file'
            ? <PosterFilePicker onUploaded={onChange} isUploading={isUploading} setIsUploading={setIsUploading} />
            : <PosterLinkInput value={value} onChange={onChange} error={error} />}

          {value && (
            <button type="button" onClick={() => onChange('')} className="flex w-fit items-center gap-1 text-xs text-zinc-500 hover:text-red-600">
              <XIcon className="h-3 w-3" /> {t('media.posterRemove')}
            </button>
          )}
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export default PosterInput;
