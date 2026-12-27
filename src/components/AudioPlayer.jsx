import { useEffect, useState } from 'react';
import { Volume2, Loader2 } from 'lucide-react';
import api from '../services/api';

const SAFE_AUDIO_PATH = /^\/files\/audio\/[0-9a-fA-F-]+\.(webm|mp3|wav|m4a|ogg|aac|mp4)$/;

const AudioPlayer = ({ audioUrl }) => {
  const [objectUrl, setObjectUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  if (!audioUrl || !SAFE_AUDIO_PATH.test(audioUrl)) return null;

  const loadAndPlay = async () => {
    if (objectUrl) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get(audioUrl, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      setObjectUrl(blobUrl);
    } catch {
      setError('Unable to load audio clip.');
    } finally {
      setIsLoading(false);
    }
  };

  if (objectUrl) {
    return <audio controls autoPlay src={objectUrl} className="h-8 w-44 max-w-full" />;
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={loadAndPlay}
        disabled={isLoading}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#1d5335]/20 bg-[#1d5335]/5 px-2.5 py-1 text-[11px] font-medium text-[#1d5335] transition-colors hover:bg-[#1d5335]/10 disabled:opacity-50"
      >
        {isLoading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Volume2 className="h-3 w-3" />
        )}
        {isLoading ? 'Loading...' : 'Play Audio'}
      </button>
      {error && <span className="text-[10px] text-red-600">{error}</span>}
    </div>
  );
};

export default AudioPlayer;
