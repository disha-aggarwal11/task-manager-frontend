import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Upload, Trash2, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/tasks';

const AudioRecorder = ({ value, onChange, disabled = false }) => {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const uploadBlob = async (blob, filename) => {
    setIsUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', blob, filename);
      const res = await api.post('/files/audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      onChange?.(res.data.audioUrl);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload audio clip.'));
    } finally {
      setIsUploading(false);
    }
  };

  const startRecording = async () => {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Voice recording is not supported in this browser. Use Upload instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          await uploadBlob(blob, `voice-note-${Date.now()}.webm`);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone permission denied. Please allow mic access or upload an audio file.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Audio file must be 15 MB or smaller.');
      return;
    }
    await uploadBlob(file, file.name);
  };

  const clearAudio = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    onChange?.('');
    setSeconds(0);
    setError('');
  };

  const formatDuration = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="rounded-[12px] border border-neutral-200 bg-neutral-50/70 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={disabled || isUploading}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1d5335] px-3 text-xs font-medium text-white transition-colors hover:bg-[#17462d] disabled:opacity-50"
          >
            <Mic className="h-3.5 w-3.5" />
            Record Audio
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-medium text-white transition-colors hover:bg-red-700"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Stop ({formatDuration(seconds)})
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isRecording || isUploading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Clip
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {isUploading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Uploading...
          </span>
        )}

        {value && !isUploading && (
          <div className="ml-auto flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1d5335]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Audio attached
            </span>
            <button
              type="button"
              onClick={clearAudio}
              disabled={disabled}
              className="rounded-md p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Remove audio clip"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {previewUrl && (
        <audio controls src={previewUrl} className="mt-2.5 h-8 w-full" />
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

export default AudioRecorder;
