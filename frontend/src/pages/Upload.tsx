import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { ShoppingCart, TrendingUp, CheckCircle, Upload as UploadIcon, KeyRound, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import FileDropzone from '../components/FileDropzone';
import ReceiptForm from '../components/ReceiptForm';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  uploadReceipt,
  createReceipt,
  getUploadUrl,
  getStoredGeminiKey,
  setStoredGeminiKey,
  getStoredGeminiModel,
  setStoredGeminiModel,
  checkGeminiAccess,
  formatGeminiError,
  GEMINI_MODELS,
} from '../api/client';
import type { Receipt, PANValidation } from '../types';

type UploadState = 'idle' | 'processing' | 'review' | 'success';

type UploadResult = {
  receipt: Receipt;
  panValidation: PANValidation | null;
  previewUrl: string;
  saved: boolean;
};

export default function Upload() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [state, setState] = useState<UploadState>('idle');
  const [receiptType, setReceiptType] = useState<'sale' | 'purchase'>('purchase');
  const [results, setResults] = useState<UploadResult[]>([]);
  const [processingProgress, setProcessingProgress] = useState({ current: 0, total: 0 });
  const [geminiKeyInput, setGeminiKeyInput] = useState(() => getStoredGeminiKey());
  const [hasSavedKey, setHasSavedKey] = useState(() => Boolean(getStoredGeminiKey()));
  const [selectedModel, setSelectedModel] = useState(() => getStoredGeminiModel());
  const [showKey, setShowKey] = useState(false);
  const [checkingKey, setCheckingKey] = useState(false);
  const [accessStatus, setAccessStatus] = useState<{ proAccess: boolean; proReason: string } | null>(null);
  const [uploadError, setUploadError] = useState<{ title: string; message: string } | null>(null);

  const handleSaveGeminiKey = () => {
    setStoredGeminiKey(geminiKeyInput);
    const saved = Boolean(geminiKeyInput.trim());
    setHasSavedKey(saved);
    setAccessStatus(null);
    toast.success(saved ? 'Gemini API key saved to browser storage' : 'Gemini API key cleared');
  };

  const handleClearGeminiKey = () => {
    setGeminiKeyInput('');
    setStoredGeminiKey('');
    setHasSavedKey(false);
    setAccessStatus(null);
    toast.success('Gemini API key cleared');
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    setStoredGeminiModel(modelId);
    setUploadError(null);
  };

  const handleCheckKeyAccess = async () => {
    if (geminiKeyInput.trim() && geminiKeyInput.trim() !== getStoredGeminiKey()) {
      setStoredGeminiKey(geminiKeyInput);
      setHasSavedKey(true);
    }
    setCheckingKey(true);
    setAccessStatus(null);
    try {
      const res = await checkGeminiAccess();
      setAccessStatus({ proAccess: res.proAccess, proReason: res.proReason });
      toast.success(res.proAccess ? 'Valid key — Pro models accessible' : 'Valid key — Free Tier');
    } catch (err: any) {
      const formatted = formatGeminiError(err);
      toast.error(`${formatted.title}: ${formatted.message}`);
    } finally {
      setCheckingKey(false);
    }
  };

  const uploadMutation = useMutation({
    mutationFn: ({ file, type }: { file: File; type: 'sale' | 'purchase' }) =>
      uploadReceipt(file, type),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Receipt>) => createReceipt(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
      queryClient.invalidateQueries({ queryKey: ['vatSummary'] });
    },
  });

  const handleFilesSelect = useCallback(
    async (files: File[]) => {
      setState('processing');
      setUploadError(null);
      setProcessingProgress({ current: 0, total: files.length });

      const newResults: UploadResult[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProcessingProgress({ current: i + 1, total: files.length });

        try {
          const result = await uploadMutation.mutateAsync({ file, type: receiptType });
          newResults.push({
            receipt: result.receipt,
            panValidation: result.panValidation,
            previewUrl: URL.createObjectURL(file),
            saved: false
          });
        } catch (err: any) {
          const formatted = formatGeminiError(err);
          setUploadError({ title: formatted.title, message: formatted.message });
          toast.error(`${formatted.title} (${file.name}): ${formatted.message}`);
        }
      }

      if (newResults.length > 0) {
        setResults(newResults);
        setState('review');
        toast.success(`Successfully extracted ${newResults.length} receipt(s)!`);
      } else {
        setState('idle');
      }
    },
    [receiptType, uploadMutation]
  );

  const handleSave = useCallback(
    async (index: number, data: Partial<Receipt>) => {
      const resultData = results[index];
      if (!resultData) return;

      try {
        const payload = { ...resultData.receipt, ...data };
        const created = await createMutation.mutateAsync(payload);

        setResults(prev => {
          const newArr = [...prev];
          newArr[index] = {
            ...newArr[index],
            receipt: created.receipt,
            panValidation: created.panValidation,
            saved: true
          };
          return newArr;
        });
      } catch (err: any) {
        toast.error(err.response?.data?.error || 'Failed to save receipt');
      }
    },
    [results, createMutation]
  );

  // Check if all receipts are saved
  useEffect(() => {
    if (state === 'review' && results.length > 0) {
      if (results.every(r => r.saved)) {
        setState('success');
      }
    }
  }, [results, state]);

  const handleUploadAnother = useCallback(() => {
    setState('idle');
    setResults([]);
    setProcessingProgress({ current: 0, total: 0 });
  }, []);

  return (
    <div className="upload-page">
      <div className="upload-page__header">
        <h1 className="upload-page__title">Upload Receipt</h1>
        <p className="upload-page__subtitle">
          Upload a receipt or invoice image and let Kaji's AI extract the data for you
        </p>
      </div>

      {/* BYOK Gemini API Key Bar (stored only in browser localStorage) */}
      <div
        style={{
          marginBottom: 'var(--space-6)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color, rgba(255,255,255,0.12))',
          background: 'var(--bg-secondary)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }}>
            <KeyRound size={16} />
            <span>Gemini API Key (BYOK — stored in your browser)</span>
          </div>
          <span style={{ fontSize: '0.85rem', color: hasSavedKey ? 'var(--color-success, #22c55e)' : 'var(--text-secondary)' }}>
            {hasSavedKey ? 'Using your browser key' : 'No browser key saved'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <input
              type={showKey ? 'text' : 'password'}
              value={geminiKeyInput}
              onChange={(e) => setGeminiKeyInput(e.target.value)}
              placeholder="Paste your AIza... Gemini API key"
              aria-label="Gemini API Key"
              style={{
                width: '100%',
                padding: '0.5rem 2.25rem 0.5rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color, rgba(255,255,255,0.15))',
                background: 'var(--bg-primary)',
                color: 'inherit',
              }}
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? 'Hide key' : 'Show key'}
              style={{
                position: 'absolute',
                right: '0.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <button type="button" className="btn btn--primary" onClick={handleSaveGeminiKey}>
            Save Key
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleCheckKeyAccess} disabled={checkingKey}>
            {checkingKey ? 'Checking...' : 'Check Access'}
          </button>
          {hasSavedKey && (
            <button type="button" className="btn btn--secondary" onClick={handleClearGeminiKey}>
              Clear
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          <label htmlFor="gemini-model-select" style={{ fontSize: '0.85rem', fontWeight: 500 }}>
            Model:
          </label>
          <select
            id="gemini-model-select"
            value={selectedModel}
            onChange={(e) => handleModelChange(e.target.value)}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color, rgba(255,255,255,0.15))',
              background: 'var(--bg-primary)',
              color: 'inherit',
            }}
          >
            <optgroup label="Free Tier Models">
              {GEMINI_MODELS.free.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Paid / Pro Tier Models">
              {GEMINI_MODELS.pro.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </optgroup>
          </select>
          {accessStatus && (
            <span
              style={{
                fontSize: '0.8rem',
                color: accessStatus.proAccess ? 'var(--color-success, #22c55e)' : 'var(--color-warning, #f59e0b)',
              }}
            >
              {accessStatus.proReason}
            </span>
          )}
        </div>
        {uploadError && (
          <div
            role="alert"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              background: 'rgba(239, 68, 68, 0.1)',
              fontSize: '0.85rem',
            }}
          >
            <strong>{uploadError.title}:</strong> {uploadError.message}
          </div>
        )}
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
          Sent via request header only for OCR and never stored on the server. Get a free key from{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
            Google AI Studio
          </a>
          .
        </p>
      </div>

      {/* Step 1: Idle — type selector + dropzone */}
      {state === 'idle' && (
        <>
          <div className="upload-page__type-selector">
            <button
              className={`type-btn ${receiptType === 'purchase' ? 'type-btn--active' : ''}`}
              onClick={() => setReceiptType('purchase')}
            >
              <ShoppingCart size={20} />
              Purchase Receipt
            </button>
            <button
              className={`type-btn ${receiptType === 'sale' ? 'type-btn--active' : ''}`}
              onClick={() => setReceiptType('sale')}
            >
              <TrendingUp size={20} />
              Sales Invoice
            </button>
          </div>
          <FileDropzone onFilesSelect={handleFilesSelect} isUploading={false} multiple={true} />
        </>
      )}

      {/* Step 2: Processing */}
      {state === 'processing' && (
        <div className="upload-page__review">
          <div className="upload-page__image-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)' }}>
            <LoadingSpinner size="lg" />
            <h3 style={{ marginTop: 'var(--space-4)' }}>Processing Receipt {processingProgress.current} of {processingProgress.total}</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Please wait while Kaji extracts the data...</p>
          </div>
          <div>
            <FileDropzone onFilesSelect={() => { }} isUploading={true} />
          </div>
        </div>
      )}

      {/* Step 3: Review extracted data */}
      {state === 'review' && results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
          {results.map((result, idx) => {
            if (result.saved) return null; // Hide saved ones
            return (
              <div key={result.receipt._id} className="upload-page__review">
                <div className="upload-page__image-panel">
                  <img
                    className="upload-page__image"
                    src={getUploadUrl(`/uploads/${result.receipt.imagePath}`)}
                    alt="Receipt"
                    onError={(e) => {
                      if (result.previewUrl) {
                        (e.target as HTMLImageElement).src = result.previewUrl;
                      }
                    }}
                  />
                </div>
                <ReceiptForm
                  receipt={result.receipt}
                  onSave={(data) => handleSave(idx, data)}
                  panValidation={result.panValidation}
                  isNew={true}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Step 4: Success */}
      {state === 'success' && (
        <div className="card">
          <div className="upload-page__success">
            <CheckCircle className="upload-page__success-icon" />
            <h2 className="upload-page__success-title">Receipt Saved!</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Your receipt has been processed and saved successfully.
            </p>
            <div className="upload-page__success-actions">
              <button className="btn btn--primary btn--lg" onClick={handleUploadAnother}>
                <UploadIcon size={18} />
                Upload Another
              </button>
              <button className="btn btn--secondary btn--lg" onClick={() => navigate('/')}>
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
