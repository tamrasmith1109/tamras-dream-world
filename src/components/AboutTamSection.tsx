import React from 'react';
import { Sparkles, Camera, Wand2, Mail } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { StoreSettings } from '../types';

interface AboutTamSectionProps {
  settings: StoreSettings;
}

export const AboutTamSection: React.FC<AboutTamSectionProps> = ({ settings }) => {
  const hasCustomStory = Boolean(settings.aboutStory && settings.aboutStory.trim());
  const hasAboutPhoto = Boolean(settings.aboutPhotoUrl && settings.aboutPhotoUrl.trim());

  return (
    <section id="about" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="rounded-[30px] p-[2px] bg-gradient-to-br from-[#FF2E9A] via-[#7B2FFF] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_50px_rgba(123,47,255,0.3)]">
          <div className="rounded-[28px] bg-[#0B041E]/95 backdrop-blur-xl p-6 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left: Photo Placeholder or Uploaded Photo + Small Logo */}
              <div className="lg:col-span-5 flex flex-col items-center gap-6">
                <div className="relative w-full aspect-[4/5] max-w-sm rounded-[24px] overflow-hidden border-2 border-dashed border-[#00D4FF]/65 bg-gradient-to-br from-[#FF2E9A]/15 via-[#160836] to-[#00FF9D]/15 flex flex-col items-center justify-center p-6 text-center shadow-[0_0_32px_rgba(0,212,255,0.2)]">
                  {hasAboutPhoto ? (
                    <img
                      src={settings.aboutPhotoUrl}
                      alt="Tamra — Maker of Tamra's Dream World"
                      className="w-full h-full object-cover absolute inset-0"
                    />
                  ) : (
                    <div className="space-y-4">
                      <div className="mx-auto w-16 h-16 rounded-full bg-[#FF2E9A]/20 border border-[#FF6FB5] flex items-center justify-center shadow-[0_0_20px_rgba(255,46,154,0.45)]">
                        <Camera className="w-8 h-8 text-[#FF6FB5]" />
                      </div>
                      <p className="font-display font-extrabold uppercase tracking-wider text-base text-[#00D4FF]">
                        Tamra&apos;s Photo Placeholder
                      </p>
                      <p className="text-xs sm:text-sm text-[#E9D5FF]/80 max-w-xs">
                        Upload Tam&apos;s favourite studio photo anytime inside the Admin
                        Panel under Store Settings.
                      </p>
                    </div>
                  )}
                </div>

                {/* Required Small Logo on About Tam section */}
                <div className="flex items-center gap-4">
                  <BrandLogo logoUrl={settings.logoUrl} size="small" />
                  <div className="text-left">
                    <p className="font-display font-black uppercase text-sm tracking-wider text-[#FFD166]">
                      Tamra&apos;s Dream World
                    </p>
                    <p className="text-xs text-[#7CF2C0] uppercase tracking-widest font-semibold">
                      Handmade Original Studio
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Heading + Placeholder Story Box (NO INVENTED STORY) + CTA */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00D4FF]/15 border border-[#00D4FF]/60 text-[#00D4FF] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
                  Meet The Maker
                  <Sparkles className="w-3.5 h-3.5 text-[#00FF9D]" />
                </div>

                <h2 className="font-display font-black uppercase text-4xl sm:text-5xl heading-cosmic">
                  ABOUT TAMRA
                </h2>

                {hasCustomStory ? (
                  <div className="rounded-3xl bg-white/5 border border-[#FF6FB5]/40 p-6 sm:p-7 text-[#E9D5FF] text-base sm:text-lg leading-relaxed whitespace-pre-line shadow-[0_0_24px_rgba(255,46,154,0.16)]">
                    {settings.aboutStory}
                  </div>
                ) : (
                  <div className="rounded-3xl bg-[#13072E]/85 border-2 border-dashed border-[#00FF9D]/65 p-6 sm:p-8 space-y-3 text-left shadow-[0_0_28px_rgba(0,255,157,0.15)]">
                    <p className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00FF9D]">
                      ✦ Tamra&apos;s Story Box — Ready For Your Own Words ✦
                    </p>
                    <p className="text-[#E9D5FF] text-base leading-relaxed">
                      This space is intentionally left ready for Tamra to write her real
                      story—how she started crafting sun catchers and dream catchers,
                      what inspires her colours and crystals, and what makes each piece
                      special.
                    </p>
                    <p className="text-xs text-[#00D4FF] font-semibold">
                      Tip: Open the Admin Panel → Store Settings anytime to write or
                      update Tamra&apos;s story and upload her photo.
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-4 pt-2">
                  <a href="#custom-orders" className="btn-neon-primary text-sm">
                    <Wand2 className="w-4 h-4" />
                    Request A Custom Piece
                  </a>
                  <a href="#contact" className="btn-neon-outline text-sm">
                    <Mail className="w-4 h-4" />
                    Message Tamra
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
