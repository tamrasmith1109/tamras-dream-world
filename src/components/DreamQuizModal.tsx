import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  RotateCcw,
  Share2,
  ShoppingCart,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { categoryLabel, formatProductPrice } from '../data/defaults';
import { getProductSlug } from '../utils/productSlug';
import { copyTextSafely, resolveSiteOrigin } from '../utils/shareLinks';
import type {
  AnalyticsProductAction,
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

export interface QuizAnswers {
  recipient: string;
  vibe: string;
  palette: string;
}

interface QuizOption {
  id: string;
  label: string;
  sublabel: string;
}

const RECIPIENT_OPTIONS: QuizOption[] = [
  { id: 'self', label: 'A Treat for Myself', sublabel: 'Brighten my own room or window' },
  { id: 'bestie', label: 'Best Friend or Sister', sublabel: 'Thoughtful handmade birthday or thank-you gift' },
  { id: 'housewarming', label: 'New Home / Housewarming', sublabel: 'A sunny keepsake for a fresh space' },
  { id: 'nursery', label: 'Kids Room or Nursery Decor', sublabel: 'Decorative wall/window piece (hung out of reach)' },
];

const VIBE_OPTIONS: QuizOption[] = [
  { id: 'sunlight', label: 'Rainbow Window Sparkle', sublabel: 'Crystal sun catchers & prism rainbows' },
  { id: 'boho', label: 'Soft Boho Sanctuary', sublabel: 'Woven dream catchers & gentle macrame textures' },
  { id: 'celestial', label: 'Celestial & Cosmic Glow', sublabel: 'Moons, stars, galaxy palettes & crystals' },
  { id: 'nature', label: 'Earthy & Garden Calm', sublabel: 'Botanical leaves, butterflies & soothing greens' },
];

const PALETTE_OPTIONS: QuizOption[] = [
  { id: 'pink_purple', label: 'Pink, Rose & Amethyst', sublabel: 'Dreamy blush, lilac, lavender & magenta' },
  { id: 'blue_green', label: 'Ocean Blue & Forest Green', sublabel: 'Aqua, turquoise, mint, sage & emerald' },
  { id: 'rainbow', label: 'Bright Rainbow & Chakra', sublabel: 'Joyful full-spectrum colour pops' },
  { id: 'neutral_dark', label: 'White, Neutral or Moody', sublabel: 'Crisp cream, ivory, black or crimson tones' },
];

export function parseQuizCode(code: string | null | undefined): QuizAnswers | null {
  if (!code) return null;
  const parts = code.trim().toLowerCase().split(':');
  if (parts.length !== 3) return null;
  const [recipient, vibe, palette] = parts;
  const validRecipient = RECIPIENT_OPTIONS.some((o) => o.id === recipient);
  const validVibe = VIBE_OPTIONS.some((o) => o.id === vibe);
  const validPalette = PALETTE_OPTIONS.some((o) => o.id === palette);
  if (!validRecipient || !validVibe || !validPalette) return null;
  return { recipient, vibe, palette };
}

function scoreProductForQuiz(product: Product, answers: QuizAnswers): number {
  let score = 0;
  const hay = [
    product.name,
    product.colours,
    product.materials,
    product.details,
    ...(product.colorTags || []),
    ...(product.colourTags || []),
  ]
    .join(' ')
    .toLowerCase();

  // Only prioritize in-stock items strongly
  if (product.inStock === false || product.stockCount === 0) {
    score -= 40;
  } else {
    score += 5;
  }

  // Question 2: Room Vibe (strongest category & motif signal)
  if (answers.vibe === 'sunlight') {
    if (product.category === 'sun_catcher') score += 16;
    if (hay.includes('crystal') || hay.includes('k9') || hay.includes('prism') || hay.includes('quartz')) {
      score += 8;
    }
  } else if (answers.vibe === 'boho') {
    if (product.category === 'dream_catcher') score += 16;
    if (hay.includes('macrame') || hay.includes('feather') || hay.includes('cotton') || hay.includes('hoop')) {
      score += 7;
    }
  } else if (answers.vibe === 'celestial') {
    if (
      hay.includes('moon') ||
      hay.includes('star') ||
      hay.includes('galaxy') ||
      hay.includes('cosmic') ||
      hay.includes('aurora') ||
      hay.includes('crescent') ||
      hay.includes('amethyst')
    ) {
      score += 18;
    }
    if (product.isCrystalGem) score += 6;
  } else if (answers.vibe === 'nature') {
    if (
      hay.includes('leaf') ||
      hay.includes('forest') ||
      hay.includes('butterfly') ||
      hay.includes('dragonfly') ||
      hay.includes('flower') ||
      hay.includes('tree') ||
      hay.includes('earth') ||
      hay.includes('desert') ||
      hay.includes('green')
    ) {
      score += 18;
    }
  }

  // Question 3: Favourite Colour Palette
  if (answers.palette === 'pink_purple') {
    if (
      hay.includes('pink') ||
      hay.includes('rose') ||
      hay.includes('purple') ||
      hay.includes('lavender') ||
      hay.includes('amethyst') ||
      hay.includes('violet') ||
      hay.includes('lilac')
    ) {
      score += 15;
    }
  } else if (answers.palette === 'blue_green') {
    if (
      hay.includes('blue') ||
      hay.includes('aqua') ||
      hay.includes('teal') ||
      hay.includes('turquoise') ||
      hay.includes('green') ||
      hay.includes('mint') ||
      hay.includes('emerald') ||
      hay.includes('sage')
    ) {
      score += 15;
    }
  } else if (answers.palette === 'rainbow') {
    if (
      hay.includes('rainbow') ||
      hay.includes('chakra') ||
      hay.includes('multi') ||
      hay.includes('prism') ||
      hay.includes('bright')
    ) {
      score += 16;
    }
  } else if (answers.palette === 'neutral_dark') {
    if (
      hay.includes('white') ||
      hay.includes('cream') ||
      hay.includes('ivory') ||
      hay.includes('neutral') ||
      hay.includes('beige') ||
      hay.includes('black') ||
      hay.includes('obsidian') ||
      hay.includes('red') ||
      hay.includes('crimson')
    ) {
      score += 15;
    }
  }

  // Question 1: Recipient nuance
  if (answers.recipient === 'housewarming') {
    if (product.category === 'sun_catcher' || hay.includes('triple') || hay.includes('tree') || hay.includes('heart')) {
      score += 6;
    }
  } else if (answers.recipient === 'nursery') {
    if (hay.includes('heart') || hay.includes('star') || hay.includes('moon') || hay.includes('rainbow') || hay.includes('pastel')) {
      score += 7;
    }
  } else if (answers.recipient === 'bestie') {
    if (product.isCrystalGem || hay.includes('quartz') || hay.includes('amethyst') || hay.includes('butterfly')) {
      score += 6;
    }
  } else if (answers.recipient === 'self') {
    if (product.isCrystalGem || hay.includes('crystal')) {
      score += 4;
    }
  }

  return score;
}

interface DreamQuizModalProps {
  isOpen: boolean;
  initialQuizCode?: string | null;
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

export const DreamQuizModal: React.FC<DreamQuizModalProps> = ({
  isOpen,
  initialQuizCode,
  products,
  settings,
  onClose,
  onNavigate,
  onAddToCart,
  onTrackProductClick,
}) => {
  const parsedInitial = useMemo(
    () => parseQuizCode(initialQuizCode),
    [initialQuizCode],
  );
  const [step, setStep] = useState<number>(parsedInitial ? 3 : 0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>(
    parsedInitial || {},
  );
  const [shareFeedback, setShareFeedback] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    if (parsedInitial) {
      setAnswers(parsedInitial);
      setStep(3);
    }
  }, [isOpen, parsedInitial]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const recommendations = useMemo(() => {
    if (!answers.recipient || !answers.vibe || !answers.palette) return [];
    const complete: QuizAnswers = {
      recipient: answers.recipient,
      vibe: answers.vibe,
      palette: answers.palette,
    };
    return [...products]
      .map((product) => ({
        product,
        score: scoreProductForQuiz(product, complete),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => entry.product);
  }, [products, answers]);

  if (!isOpen) return null;

  const quizCode =
    answers.recipient && answers.vibe && answers.palette
      ? `${answers.recipient}:${answers.vibe}:${answers.palette}`
      : '';

  const handleShareResults = async () => {
    if (!quizCode) return;
    const shareUrl = `${resolveSiteOrigin(settings)}/?quiz=${encodeURIComponent(quizCode)}`;
    const shareText = `My handmade dream piece matches from Tam's Dream World (Perth, WA): ${recommendations
      .map((r) => r.name)
      .join(', ')}`;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: "My Dream Piece Quiz Results — Tam's Dream World",
          text: shareText,
          url: shareUrl,
        });
        setShareFeedback('Shared!');
        window.setTimeout(() => setShareFeedback(''), 2500);
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }

    const copied = await copyTextSafely(shareUrl);
    setShareFeedback(copied ? 'Quiz Link Copied!' : 'Copy link from address bar');
    window.setTimeout(() => setShareFeedback(''), 2500);
  };

  const handleReset = () => {
    setAnswers({});
    setStep(0);
    setShareFeedback('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dream-quiz-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cosmic-panel w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[28px] border-[#00FF9D]/50 shadow-[0_0_50px_rgba(0,255,157,0.22)]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-[#0B0520]/96 border-b border-white/10">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
              <Sparkles className="w-3.5 h-3.5" />
              {step < 3 ? `Step ${step + 1} of 3` : 'Your 3 Handmade Matches'}
            </p>
            <h2
              id="dream-quiz-title"
              className="font-display font-black uppercase text-lg sm:text-xl heading-cosmic truncate"
            >
              Find Your Dream Piece
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz"
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#FF2E9A]/25 border border-white/15 flex items-center justify-center text-[#E9D5FF] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] transition-all duration-300"
            style={{ width: `${Math.min(100, ((step + 1) / 4) * 100)}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-white">
                  1. Who is this handmade piece for?
                </h3>
                <p className="text-xs sm:text-sm text-[#E9D5FF]/80 mt-1">
                  Pick the closest fit — every piece is made by Tamra in Perth, WA.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RECIPIENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, recipient: opt.id }));
                      setStep(1);
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      answers.recipient === opt.id
                        ? 'bg-[#FF2E9A]/20 border-[#FF2E9A] text-white'
                        : 'bg-white/5 border-white/15 hover:border-[#00D4FF] text-white'
                    }`}
                  >
                    <p className="font-display font-extrabold text-sm">{opt.label}</p>
                    <p className="text-xs text-[#E9D5FF]/80 mt-1">{opt.sublabel}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-white">
                  2. What room vibe are you creating?
                </h3>
                <p className="text-xs sm:text-sm text-[#E9D5FF]/80 mt-1">
                  Choose the look that suits the window, bedroom, or gift recipient.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VIBE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, vibe: opt.id }));
                      setStep(2);
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      answers.vibe === opt.id
                        ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                        : 'bg-white/5 border-white/15 hover:border-[#00FF9D] text-white'
                    }`}
                  >
                    <p className="font-display font-extrabold text-sm">{opt.label}</p>
                    <p className="text-xs text-[#E9D5FF]/80 mt-1">{opt.sublabel}</p>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep(0)}
                className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-white">
                  3. Pick your favourite colour palette
                </h3>
                <p className="text-xs sm:text-sm text-[#E9D5FF]/80 mt-1">
                  We will match you with 3 real ready-to-ship pieces from our catalog.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PALETTE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, palette: opt.id }));
                      setStep(3);
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      answers.palette === opt.id
                        ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                        : 'bg-white/5 border-white/15 hover:border-[#FF6FB5] text-white'
                    }`}
                  >
                    <p className="font-display font-extrabold text-sm">{opt.label}</p>
                    <p className="text-xs text-[#E9D5FF]/80 mt-1">{opt.sublabel}</p>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm text-[#E9D5FF]">
                  Hand-picked from our Perth studio stock to match your vibe and colours:
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleShareResults()}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#00D4FF]/15 hover:bg-[#00D4FF]/25 border border-[#00D4FF]/60 text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {shareFeedback ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5 text-[#00D4FF]" />
                    )}
                    {shareFeedback || 'Share My Quiz Results'}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[38px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retake
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {recommendations.map((product) => {
                  const priceInfo = formatProductPrice(product.price, settings);
                  const slug = getProductSlug(product);
                  const outOfStock =
                    product.inStock === false || product.stockCount === 0;
                  return (
                    <div
                      key={product.id}
                      className="cosmic-card rounded-2xl overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onTrackProductClick?.(product, 'view');
                          onClose();
                          onNavigate('product', { productSlug: slug });
                        }}
                        className="aspect-[3/4] w-full bg-[#0A041A] overflow-hidden border-b border-white/10 cursor-pointer"
                      >
                        <img
                          src={product.imageUrl}
                          alt={product.imageAltText || product.name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </button>

                      <div className="p-3 flex flex-col flex-1 justify-between gap-2.5">
                        <div className="space-y-1">
                          <p className="text-[10px] font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                            {categoryLabel(product.category)}
                          </p>
                          <h4 className="font-display font-extrabold text-xs sm:text-sm text-white line-clamp-2">
                            {product.name}
                          </h4>
                          <p className="font-display font-black text-sm text-[#FFD166] tabular-nums">
                            {priceInfo.label}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onAddToCart(product, 1)}
                            className="btn-neon-primary w-full !min-h-[38px] !py-1.5 !px-3 text-[11px]"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                            {outOfStock ? 'Sold Out' : 'Add to Cart'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onTrackProductClick?.(product, 'view');
                              onClose();
                              onNavigate('product', { productSlug: slug });
                            }}
                            className="w-full py-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-white inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Piece
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {answers.recipient === 'nursery' && (
                <p className="text-[11px] text-[#FFD166]/90 bg-[#FFD166]/10 border border-[#FFD166]/30 rounded-xl px-3.5 py-2.5">
                  Safety reminder: All dream catchers and crystal sun catchers are decorative wall
                  or window hangings — not toys — and should always be hung securely out of reach of
                  babies and young children.
                </p>
              )}

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#E9D5FF]/80">
                  Want a custom mix of these colours?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('custom');
                  }}
                  className="inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-[#00FF9D] hover:text-white cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Request Custom Order (From AU$45)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
