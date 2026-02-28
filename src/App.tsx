/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Nfc, 
  Sparkles, 
  Download, 
  Share2, 
  Edit3, 
  X, 
  Check, 
  Loader2, 
  MapPin, 
  Calendar,
  Image as ImageIcon
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// --- Types ---
interface Postcard {
  id: string;
  imageUrl: string;
  location: string;
  date: string;
  message: string;
}

type AppStatus = 'idle' | 'tapping' | 'collecting' | 'viewing' | 'editing';

// --- Constants ---
const INITIAL_POSTCARD: Postcard = {
  id: 'pc-001',
  imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1000',
  location: 'Yosemite National Park, CA',
  date: 'February 28, 2026',
  message: 'Yosemite National Park is in California’s Sierra Nevada mountains. It’s famed for its giant, ancient sequoia trees, and for Tunnel View, the iconic vista of towering Bridalveil Fall and the granite cliffs of El Capitan and Half Dome. In Yosemite Village are shops, restaurants, lodging, the Yosemite Museum and the Ansel Adams Gallery, with prints of the photographer’s renowned black-and-white landscapes of the area.'
};

export default function App() {
  const [status, setStatus] = useState<AppStatus>('viewing');
  const [postcard, setPostcard] = useState<Postcard>(INITIAL_POSTCARD);
  const [editPrompt, setEditPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);

  // Auto-flip once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFlipped(true);
      // Flip back after a few seconds to show the front again
      setTimeout(() => setIsFlipped(false), 3000);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  const handleEdit = async () => {
    if (!editPrompt.trim()) return;
    
    setIsProcessing(true);
    setError(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Fetch the current image and convert to base64
      const imageResponse = await fetch(postcard.imageUrl);
      const blob = await imageResponse.blob();
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.readAsDataURL(blob);
      });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: blob.type,
              },
            },
            {
              text: `Edit this image based on this prompt: ${editPrompt}. Return the edited image.`,
            },
          ],
        },
      });

      let editedImageUrl = '';
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          editedImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (editedImageUrl) {
        setPostcard(prev => ({ ...prev, imageUrl: editedImageUrl }));
        setStatus('viewing');
        setEditPrompt('');
      } else {
        throw new Error('No image returned from AI');
      }
    } catch (err) {
      console.error('Editing error:', err);
      setError('Failed to edit image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-emerald-500/30 overflow-hidden">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[120px]" />
      </div>

      <AnimatePresence mode="wait">
        {/* --- VIEWING STATE --- */}
        {status === 'viewing' && (
          <motion.div
            key="viewing"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center min-h-screen pt-12 pb-24 px-6"
          >
            {/* 3D Flipping Postcard */}
            <div className="perspective-1000 w-full max-w-md aspect-[3/4] cursor-pointer group" onClick={() => setIsFlipped(!isFlipped)}>
              <motion.div
                initial={false}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.8, type: "spring", stiffness: 260, damping: 20 }}
                className="relative w-full h-full preserve-3d shadow-2xl shadow-black/50 rounded-2xl"
              >
                {/* FRONT: Artistic Image + Time/Year */}
                <div className="absolute inset-0 backface-hidden bg-white rounded-2xl overflow-hidden flex flex-col">
                  <div className="relative flex-1 overflow-hidden">
                    <img 
                      src={postcard.imageUrl} 
                      alt="Postcard Front" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    {/* Artistic Overlays */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    
                    {/* Top Left: Location Label */}
                    <div className="absolute top-6 left-6">
                      <div className="flex items-center gap-2 text-white/80">
                        <div className="w-px h-4 bg-emerald-400" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em]">{postcard.location}</span>
                      </div>
                    </div>

                    {/* Center: Large Artistic Year/Time */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-center"
                      >
                        <h2 className="text-8xl font-serif italic leading-none opacity-90">20</h2>
                        <h2 className="text-8xl font-serif italic leading-none -mt-4 opacity-90">26</h2>
                        <div className="mt-4 h-px w-12 bg-white/40 mx-auto" />
                        <p className="mt-4 text-sm font-light tracking-[0.4em] uppercase opacity-60">11:24 AM</p>
                      </motion.div>
                    </div>

                    {/* Bottom: Subtle Texture/Label */}
                    <div className="absolute bottom-6 left-0 right-0 px-6 flex justify-between items-end">
                      <div className="text-[8px] text-white/40 uppercase tracking-widest font-mono">
                        Ref: {postcard.id}
                      </div>
                      <div className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full">
                        <span className="text-[9px] text-white font-medium uppercase tracking-wider">Original Capture</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BACK: Plain Text Explanation */}
                <div className="absolute inset-0 backface-hidden bg-[#151515] rounded-2xl p-10 text-white rotate-y-180 flex flex-col border border-white/10">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 text-emerald-400">
                      <MapPin className="w-5 h-5" />
                      <h3 className="text-lg font-light tracking-tight uppercase">About {postcard.location}</h3>
                    </div>
                    
                    <div className="h-px w-12 bg-emerald-500/50" />
                    
                    <p className="text-white/70 leading-relaxed font-light text-sm">
                      {postcard.message}
                    </p>

                    <div className="pt-8 space-y-4">
                      <div className="flex justify-between text-[10px] uppercase tracking-widest text-white/30">
                        <span>Captured Date</span>
                        <span>{postcard.date}</span>
                      </div>
                      <div className="flex justify-between text-[10px] uppercase tracking-widest text-white/30">
                        <span>Reference ID</span>
                        <span>{postcard.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex justify-center">
                    <p className="text-[10px] text-white/20 uppercase tracking-[0.3em]">Tap to view photo</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Hint */}
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="mt-6 text-white/30 text-[10px] uppercase tracking-[0.2em]"
            >
              Tap the card to read the message
            </motion.p>

            {/* Actions */}
            <div className="mt-12 grid grid-cols-3 gap-4 w-full max-w-md">
              <button 
                onClick={(e) => { e.stopPropagation(); setStatus('editing'); }}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <Edit3 className="w-5 h-5 text-emerald-400" />
                <span className="text-[10px] uppercase tracking-widest font-semibold">Edit</span>
              </button>
              <button className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <Download className="w-5 h-5 text-blue-400" />
                <span className="text-[10px] uppercase tracking-widest font-semibold">Save</span>
              </button>
              <button className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <Share2 className="w-5 h-5 text-purple-400" />
                <span className="text-[10px] uppercase tracking-widest font-semibold">Share</span>
              </button>
            </div>

            <button 
              onClick={(e) => {
                e.stopPropagation();
                setIsFlipped(false);
                setTimeout(() => setIsFlipped(true), 1000);
                setTimeout(() => setIsFlipped(false), 4000);
              }}
              className="mt-12 text-white/30 text-xs hover:text-white transition-colors"
            >
              Simulate auto-flip
            </button>
          </motion.div>
        )}

        {/* --- EDITING STATE --- */}
        {status === 'editing' && (
          <motion.div
            key="editing"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
          >
            <div className="w-full max-w-md bg-[#151515] rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <h3 className="text-lg font-light tracking-tight">AI Magic Edit</h3>
                <button 
                  onClick={() => setStatus('viewing')}
                  className="p-2 rounded-full hover:bg-white/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="aspect-video rounded-xl overflow-hidden border border-white/5">
                  <img 
                    src={postcard.imageUrl} 
                    alt="Preview" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                    What should we change?
                  </label>
                  <textarea
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="e.g., Make it look like a vintage 70s photo, or add a retro filter..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors min-h-[100px] resize-none"
                  />
                </div>

                {error && (
                  <p className="text-red-400 text-xs text-center">{error}</p>
                )}

                <button
                  onClick={handleEdit}
                  disabled={isProcessing || !editPrompt.trim()}
                  className="w-full py-4 rounded-xl bg-emerald-500 text-black font-bold text-sm flex items-center justify-center gap-2 hover:bg-emerald-400 disabled:opacity-50 disabled:hover:bg-emerald-500 transition-all"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Apply Magic</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation (Simulated) */}
      <div className="fixed bottom-0 left-0 right-0 p-6 flex justify-center pointer-events-none">
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-8 py-4 flex items-center gap-8 pointer-events-auto">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
          <div className="w-2 h-2 rounded-full bg-white/20" />
          <div className="w-2 h-2 rounded-full bg-white/20" />
        </div>
      </div>
    </div>
  );
}
